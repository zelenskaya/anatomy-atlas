/*
  anatomy.js: structure data for the elbow page.

  Each structure gets its TA2 ID and English TA name.
  In the SVG, each structure's <g> carries the same ID as data-ta2="…",
  so the code can go from a shape to its name here.

  Source of the IDs: the TA2 row in each structure's English Wikipedia
  infobox, read on 2026-12-08. Waiting for Anna's check in TA2 Viewer.
*/

'use strict';

const STRUCTURES = [
  // Bones
  { ta2: 1180, name: 'humerus' },  // TODO verify
  { ta2: 1230, name: 'ulna' },  // TODO verify
  { ta2: 1210, name: 'radius' },  // TODO verify

  // Muscles
  { ta2: 2464, name: 'biceps brachii' },  // TODO verify
  { ta2: 2469, name: 'brachialis' },  // TODO verify
  { ta2: 2496, name: 'brachioradialis' },  // TODO verify
  { ta2: 2471, name: 'triceps brachii' },  // TODO verify
];
