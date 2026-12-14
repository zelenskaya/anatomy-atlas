# anatomy-mcp

An MCP server with one tool, lookup_ta2_id. It gives Claude code a reliable way to get the TA2 ID of an anatomical structure for the anatomy atlas.
##Why
Anatomical atlas is a tool to help users learn about their body, prevent injuries, and strengthen their body in a healthy way.

The atlas identifies every structure by its TA2 ID (Terminologia Anatomica 2, the international standard for anaotomical terms). An AI model writing these IDs from ts training data can get them wrong. This tool makes CLaude Code fetch the ID from WIkidata (property P7173) and have human review the anatomy part.

## How it works
- Input: the English TA name, as written in anatomy.js.
- Search: only Wikidata items that have a TA2 ID.
- Exact match: the item's label or an alias equals the name, ignoring captial letters.
- Results:
    - exact match(es) => TA2 ID and link
    - no exact match, but similar items => all candidates with label, TA2 ID and link, marked `similar`, for human review
    - nothing => not found
- The tool description tells Claude Code: write an ID only when the tool returns exactly one exact match. Otherwise, move on and report every unresolved name at the end.

## Design decisions
- Facts come from an outside source, rather than the model's memory.
- Anything uncertain goes to a person.
- If there is an exact match, then there is no second search.
- If the exact match query fails, and search two finds nothing, or fails to connect, the result is `failed to connect`.
- If exact-match query fails, search two finds similar items, the result is the list, with a note that the exact-match check failed.
- Whenever there's no exact match, then search two runs. And if it fails, the result is a list of results from search one with a note that second search failed. If no names contain that term, the function returns "nothing found".
- Similar candidated from Wikidata are not capped. If Wikidata limits the rsults, the output says the list is incomplete.
- On HTTP 429 the tool waits and retries once, then reports failure.
- Transport is stdio. stdout carries MCP messages, so all logs go to stderr.

## Verified
- All 7 elbow structures return the same TA2 ID as `anatomy.js`. Two of them (brachialis, triceps brachii) match through a Wikidata alias.
- `brachii` => no exact match; biceps brachii and triceps brachii appear as similar.
- A made up name returns `not found`.
- A broken Wikidata access returns `failed to connect`, naming each failed part.
- A `lookup_ta2_id` call shows in a Claude Code transcript.
- Tested with 8 test cases: 
    - 1 exact match	✅ exact match returned;
    - search 2 was never called
    - 2a search 1 fails, search 2 finds nothing	✅ failed to connect, not not found
    - 2b both fail	✅ failed to connect, both searches named
    - 3 search 1 fails, search 2 finds items	✅ "Exact-match check failed" + 24 similar items
    - 4a search 2 fails, names found	✅ "No exact match. 10 names contain…" + "Similar items search failed"
    - 4b search 2 fails, no names	✅ "No names contain…" + "Similar items search failed"
    - 5a both work, similar items	✅ 25 similar items, same format as before
    - 5b both work, nothing found	✅ not found

## How it was built

I designed the tool: its purpose, description, output cases, matching rules and tests. Claude Code wrote the code under my direction. I approved each step's plan and reviewed every change before accepting it.