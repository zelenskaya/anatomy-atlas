Name: lookup_ta2_id
Description: invoke this each time you are about to write TA2 ID. Give this tool a name of anatomy part, it will connect to Wikidata and will provide the TA2 ID from Wikidata, if found. If this tool returns anything other than exactly one match, do not write a TA2 ID. Report the tool's result in the chat and wait.
Input: the English TA name of the structure, as in anatomy.js
Output: TA2 ID and link to source if that anatomy part is found on Wikidata, or "not found" if that data was not found, or "failed to connect" if server failed to connect to Wikidata, or failed to receive a response. If there are several data points on Wikidata corresponding to that structure, the tool's output includes all matches: their TA2 IDs and links to each of those.
How it works: the tool searches Wikidata in English for items, that match the structure in the input. Tool searches only among items that have a TA2 ID.
Open questions:
- Wikidata's label may not match the TA name exactly. This will need to be checked duting the build. 