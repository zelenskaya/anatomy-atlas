// anatomy-mcp.js — MCP server with one tool, lookup_ta2_id.
// It looks up the TA2 ID of an anatomical structure on Wikidata.
//
// Transport: stdio. Claude Code starts this file as a local process and
// talks to it through stdin/stdout. stdout carries the MCP messages, so
// this file never writes to it: all logs go to console.error (stderr).

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

// ---- Wikidata settings ----
const TA2_PROPERTY = 'P7173';            // Wikidata property "TA2 ID"
const SPARQL_URL = 'https://query.wikidata.org/sparql';
const API_URL = 'https://www.wikidata.org/w/api.php';
const ITEM_URL = 'https://www.wikidata.org/wiki/';
const USER_AGENT = 'anatomy-atlas-mcp/0.1';
const TIMEOUT_MS = 20000;                // per request
const SEARCH_MAX_RESULTS = 10000;        // Wikidata's search returns nothing past this many results
const RETRY_STATUSES = new Set([429, 502]); // HTTP statuses that get one retry (timeouts do too)
const RETRY_WAIT_MS = 5000;              // wait before the retry, if Wikidata doesn't say how long
const RETRY_MAX_WAIT_MS = 30000;         // never wait longer than this, even if Wikidata asks to

// The two parts of a lookup. A failure names the part that failed.
const PART_SPARQL = 'SPARQL query';
const PART_SEARCH = 'Wikidata search';

class LookupError extends Error {
  constructor(part, reason) {
    super(`${part} (${reason})`);
    this.part = part;
    this.reason = reason;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// How long to wait before the retry: Wikidata's Retry-After header (in
// seconds) if the response has one, capped at RETRY_MAX_WAIT_MS.
function retryWaitMs(outcome) {
  const seconds = outcome instanceof LookupError ? NaN : Number(outcome.response.headers.get('Retry-After'));
  if (!Number.isFinite(seconds) || seconds <= 0) return RETRY_WAIT_MS;
  return Math.min(seconds * 1000, RETRY_MAX_WAIT_MS);
}

// One attempt: sends the request and, if the status is OK, reads the JSON
// body. The timeout covers both. Returns { response, data } (data only
// when the status is OK), or a LookupError for a network problem, a
// timeout or invalid JSON (returned, not thrown, so getJson can retry it).
async function attempt(url, part, options) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...options.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    return new LookupError(part, err.name === 'TimeoutError' ? 'timeout' : 'network error');
  }
  if (!response.ok) return { response };

  try {
    return { response, data: await response.json() };
  } catch (err) {
    if (err.name === 'TimeoutError') return new LookupError(part, 'timeout');
    return new LookupError(part, err instanceof SyntaxError ? 'response was not valid JSON' : 'network error');
  }
}

// Retry once on a timeout (while connecting or reading the body) or on
// HTTP 429 (too many requests) / 502 (bad gateway).
function shouldRetry(outcome) {
  if (outcome instanceof LookupError) return outcome.reason === 'timeout';
  return RETRY_STATUSES.has(outcome.response.status);
}

// Fetches a URL and returns its JSON, retrying once when shouldRetry says
// so. Any other problem becomes a LookupError that names the part, so no
// half-answer can slip through.
async function getJson(url, part, options = {}) {
  let outcome = await attempt(url, part, options);
  if (shouldRetry(outcome)) {
    const waitMs = retryWaitMs(outcome);
    const problem = outcome instanceof LookupError ? outcome.reason : `HTTP ${outcome.response.status}`;
    console.error(`anatomy-mcp: ${part} got ${problem}, retrying once in ${waitMs} ms`);
    await sleep(waitMs);
    outcome = await attempt(url, part, options);
  }
  if (outcome instanceof LookupError) throw outcome;
  if (!outcome.response.ok) throw new LookupError(part, `HTTP ${outcome.response.status}`);
  if (outcome.data.error) throw new LookupError(part, outcome.data.error.info ?? 'API error');
  return outcome.data;
}

// Runs a SPARQL query on Wikidata and returns its result rows.
async function runSparql(query, part) {
  const data = await getJson(SPARQL_URL, part, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/sparql-results+json',
    },
    body: new URLSearchParams({ query }),
  });
  return data.results.bindings;
}

// One Wikidata item, as the tool reports it.
function makeItem(qid) {
  return { qid, label: null, ta2Ids: new Set(), link: ITEM_URL + qid };
}

// Adds one SPARQL result row (?item ?ta2, optional ?label) to a map of items.
function addRow(items, row) {
  const qid = row.item.value.split('/').pop();
  const item = items.get(qid) ?? makeItem(qid);
  item.ta2Ids.add(row.ta2.value);
  if (row.label) item.label = row.label.value;
  items.set(qid, item);
  return qid;
}

// Part 1: SPARQL. Finds items with a TA2 ID whose English label or alias
// contains the name (case ignored). Returns { exact, similar }: exact holds
// items where a label or alias equals the name.
async function querySparql(name) {
  const needle = JSON.stringify(name.toLowerCase()); // quoted, escaped string literal
  const rows = await runSparql(`
    SELECT ?item ?ta2 ?text ?label WHERE {
      ?item wdt:${TA2_PROPERTY} ?ta2 .
      { ?item rdfs:label ?text } UNION { ?item skos:altLabel ?text }
      FILTER(LANG(?text) = "en")
      FILTER(CONTAINS(LCASE(STR(?text)), ${needle}))
      OPTIONAL { ?item rdfs:label ?label FILTER(LANG(?label) = "en") }
    }`, PART_SPARQL);

  const items = new Map(); // qid -> item
  const exactQids = new Set();
  for (const row of rows) {
    const qid = addRow(items, row);
    if (row.text.value.toLowerCase() === name.toLowerCase()) exactQids.add(qid);
  }

  const exact = [];
  const similar = [];
  for (const [qid, item] of items) (exactQids.has(qid) ? exact : similar).push(item);
  return { exact, similar };
}

// Part 2: Wikidata's own search, limited to items that have a TA2 ID.
// Reads every page of results. Returns { items, total, complete }:
// complete is false when Wikidata stopped before giving all results.
async function searchWikidata(name) {
  const qids = [];
  let total = 0;
  let offset = 0;
  while (offset !== null && offset < SEARCH_MAX_RESULTS) {
    const url = `${API_URL}?${new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: `haswbstatement:${TA2_PROPERTY} ${name}`,
      srlimit: 'max',
      sroffset: String(offset),
      srinfo: 'totalhits',
      srprop: '',
      format: 'json',
    })}`;
    const page = await getJson(url, PART_SEARCH);
    total = page.query.searchinfo.totalhits;
    for (const hit of page.query.search) qids.push(hit.title);
    offset = page.continue?.sroffset ?? null; // null: no more pages
  }

  // Search returns only item IDs: one SPARQL request fetches their
  // English labels and TA2 IDs.
  const items = new Map();
  if (qids.length > 0) {
    const rows = await runSparql(`
      SELECT ?item ?ta2 ?label WHERE {
        VALUES ?item { ${qids.map((qid) => `wd:${qid}`).join(' ')} }
        ?item wdt:${TA2_PROPERTY} ?ta2 .
        OPTIONAL { ?item rdfs:label ?label FILTER(LANG(?label) = "en") }
      }`, PART_SEARCH);
    for (const row of rows) addRow(items, row);
  }

  // A hit with no TA2 row in SPARQL is dropped: the search index can lag
  // behind the data, and such an item no longer has a TA2 ID.
  return {
    items: qids.filter((qid) => items.has(qid)).map((qid) => items.get(qid)), // search's order
    total,
    returned: qids.length,
    complete: qids.length >= total,
  };
}

// Waits for one part. Returns { value } on success, or { error } with a
// message that names the part. Errors from getJson already carry their
// part; any other error (e.g. a response with an unexpected shape) gets
// its part named here.
async function settle(part, promise) {
  try {
    return { value: await promise };
  } catch (err) {
    console.error('anatomy-mcp:', err);
    return { error: err instanceof LookupError ? err.message : `${part} (unexpected response: ${err.message})` };
  }
}

// Runs the parts one after the other:
//   part 1 finds an exact match          -> return it; part 2 never runs
//   part 1 failed, part 2 failed/empty   -> throw (the tool says "failed to connect")
//   part 1 failed, part 2 found items    -> part 2's items, with exactError set
//   part 1 ok, part 2 failed             -> part 1's similar items, with searchError set
//   both ok                              -> both parts' similar items, merged
// In the merged list an item appears once.
async function lookup(name) {
  const sparql = await settle(PART_SPARQL, querySparql(name));
  if (sparql.value && sparql.value.exact.length > 0) return { exact: sparql.value.exact, similar: [] };

  const search = await settle(PART_SEARCH, searchWikidata(name));
  if (sparql.error && (search.error || search.value.items.length === 0)) {
    throw new Error([sparql.error, search.error].filter(Boolean).join('; '));
  }

  const similar = new Map();
  for (const item of [...(sparql.value?.similar ?? []), ...(search.value?.items ?? [])]) {
    if (!similar.has(item.qid)) similar.set(item.qid, item);
  }
  return {
    exact: [],
    similar: [...similar.values()],
    exactError: sparql.error ?? null,
    searchError: search.error ?? null,
    searchComplete: search.value?.complete ?? true,
    searchTotal: search.value?.total,
    searchFound: search.value?.returned,
  };
}

// ---- Output ----

function formatItem(item, mark) {
  const label = item.label ?? '(no English label)';
  const ids = [...item.ta2Ids].join(', ');
  const idWord = item.ta2Ids.size > 1 ? 'TA2 IDs' : 'TA2 ID';
  return `- ${mark}: ${label} — ${idWord}: ${ids} — ${item.link}`;
}

// Turns a lookup result for `name` into the tool's text answer.
//   exact match(es)        -> only those
//   exact-match check failed -> similar items, plus a line saying the check failed
//   similar search failed  -> names that contain `name`, plus a line saying the search failed
//   similar only           -> all similar items, plus a note if the list is incomplete
//   nothing                -> "not found" (only when both parts worked)
function formatResult({ exact, similar, exactError, searchError, searchComplete, searchTotal, searchFound }, name) {
  if (exact.length === 1) {
    return ['Exact match:', formatItem(exact[0], 'exact')].join('\n');
  }
  if (exact.length > 1) {
    return [`${exact.length} exact matches:`, ...exact.map((item) => formatItem(item, 'exact'))].join('\n');
  }
  const incompleteNote =
    `Incomplete list: Wikidata's search reported ${searchTotal} results but returned only ${searchFound}.`;

  if (searchError) {
    const head = similar.length === 0
      ? [`No exact match. No names contain "${name}".`]
      : [`No exact match. ${similar.length} names contain "${name}":`, ...similar.map((item) => formatItem(item, 'similar'))];
    return [...head, `Similar items search failed: ${searchError}.`].join('\n');
  }

  if (exactError) {
    const lines = [
      `Exact-match check failed: ${exactError}.`,
      `${similar.length} similar items:`,
      ...similar.map((item) => formatItem(item, 'similar')),
    ];
    if (!searchComplete) lines.push(incompleteNote);
    return lines.join('\n');
  }

  if (similar.length === 0) {
    // "not found" only when the search was complete; otherwise say so.
    return searchComplete ? 'not found' : ['No match in the results Wikidata returned.', incompleteNote].join('\n');
  }

  const lines = [`No exact match. ${similar.length} similar items:`, ...similar.map((item) => formatItem(item, 'similar'))];
  if (!searchComplete) lines.push(incompleteNote);
  return lines.join('\n');
}

const server = new McpServer({ name: 'anatomy-mcp', version: '0.1.0' });

server.registerTool(
  'lookup_ta2_id',
  {
    title: 'Look up TA2 ID',
    description:
      'Invoke this each time you are about to write TA2 ID. Give this tool a name of anatomy part, ' +
      'it will connect to Wikidata and will provide the TA2 ID from Wikidata, if found. ' +
      'Write the TA2 ID only when the tool returns exactly one exact match. ' +
      'Move on to the next structure item, at the end of your work report all the unresolved ' +
      "structure names with the tool's full result.",
    inputSchema: {
      name: z.string().trim().min(1).describe('The English TA name of the structure, as in anatomy.js'),
    },
  },
  async ({ name }) => {
    let result;
    try {
      result = await lookup(name);
    } catch (err) {
      return { content: [{ type: 'text', text: `failed to connect: ${err.message}` }], isError: true };
    }
    return { content: [{ type: 'text', text: formatResult(result, name) }] };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('anatomy-mcp: running on stdio');
