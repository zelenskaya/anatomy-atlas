**Name** lookup_ta2_id

**Description** Invoke this each time you are about to write TA2 ID. Give this tool a name of anatomy part, it will connect to Wikidata and will provide the TA2 ID from Wikidata, if found. Write the TA2 ID only when the tool returns exactly one exact match. Move on to the next structure item, at the end of your work report all the unresolved structure names with the tool's full result. 

**Input** The English TA name of the structure, as in anatomy.js

**Output** TA2 ID and link to source if that anatomy part is found on Wikidata, or "not found" if that data was not found, or "failed to connect" if server failed to connect to Wikidata, or failed to receive a response. If there are several exact matches in data points on Wikidata for that structure, the tool's output includes all matches: their TA2 IDs and links to each of those. If there is one or several data points on Wikidata, whose labels are similar to the name in the input, output lists those of them that have a TA2 Id, with their labels and links and TA2 IDs, and mark them as "similar".

**How it works** The tool searches Wikidata in English for items, that match the structure in the input. Tool searches only among items that have a TA2 ID. Tool ignores capitalization: "biceps" and "Biceps" are the same. Exact match: the label or an alias equals the name. What counts as similar: the label or alias contains the name; or Wikidata's own search returns it.

**Done when** 
- The tool returns the same TA2 Ids as anatomy.js for all 7 structures
- A made-up name returns "not found"
- The Claude Code transcript shows a real call to `lookup_ta2_id`, not an answer from memory.
- "brachii" returns biceps brachii and triceps brachii, marked as "similar".
