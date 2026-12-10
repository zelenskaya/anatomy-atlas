**Name** lookup_ta2_id

**Description** Invoke this each time you are about to write TA2 ID. Give this tool a name of anatomy part, it will connect to Wikidata and will provide the TA2 ID from Wikidata, if found. If this tool returns anything other than exactly one match, do not write a TA2 ID. Report the tool's result in the chat and wait. Wikidata's label may not match the TA name exactly. Look for alternatives that can mean same parts as the one you are seeking. If you found a label similar to TA name, report this result and wait, do not write that TA2 ID.

**Input** The English TA name of the structure, as in anatomy.js

**Output** TA2 ID and link to source if that anatomy part is found on Wikidata, or "not found" if that data was not found, or "failed to connect" if server failed to connect to Wikidata, or failed to receive a response. If there are several data points on Wikidata corresponding to that structure, the tool's output includes all matches: their TA2 IDs and links to each of those.

**How it works** The tool searches Wikidata in English for items, that match the structure in the input. Tool searches only among items that have a TA2 ID.

**Done when** 
- The tool returns the same TA2 Ids as anatomy.js for all 7 structures
- A made-up name returns "not found"
- The Claude Code transcript shows a real call to `lookup_ta2_id`, not an answer from memory.

**Open questions**
- Wikidata's label may not match the TA name exactly. This will need to be checked duting the build. 