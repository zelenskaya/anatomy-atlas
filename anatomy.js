/*
  anatomy.js: structure data for the elbow page.

  Each structure gets its TA2 ID and English TA name.
  This file is the only place where TA2 IDs are written. Other code reads
  them through the code name, e.g. STRUCTURES.bicepsBrachii.ta2.
  In the SVG, each structure's <g> carries its code name as
  data-structure="…" (e.g. data-structure="bicepsBrachii"), so the code
  can go from a shape to its TA2 ID and name here.

  Source of the IDs: the TA2 row in each structure's English Wikipedia
  infobox, read on 2026-12-08. All 7 checked by Anna in TA2 Viewer.
*/

'use strict';

// The code names on the left are for the code only; users see `name`.
const STRUCTURES = {
  // Bones
  humerus:         { ta2: 1180, name: 'humerus' },
  ulna:            { ta2: 1230, name: 'ulna' },
  radius:          { ta2: 1210, name: 'radius' },

  // Muscles
  bicepsBrachii:   { ta2: 2464, name: 'biceps brachii' },
  brachialis:      { ta2: 2469, name: 'brachialis' },
  brachioradialis: { ta2: 2496, name: 'brachioradialis' },
  tricepsBrachii:  { ta2: 2471, name: 'triceps brachii' },
};
