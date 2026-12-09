/*
  elbow.js: drag, geometry, highlight and caption logic for the elbow page.

  For now: the behavioural constants, and hiding the (i) icon in browsers
  without popover support. Drawing, dragging and captions come in later steps.
*/

'use strict';

/* ---------- Behavioural constants ----------
   Numbers that control behaviour, not appearance. They are allowed as raw
   values here (see CLAUDE.md). Anything visual stays in tokens.css. */

const MIN_ANGLE_DEG = 0;            // fully straight elbow
const MAX_ANGLE_DEG = 145;          // fully bent elbow
const REST_ANGLE_DEG = 70;          // starting position: the elbow's resting position
const DIRECTION_THRESHOLD_DEG = 3;  // dead zone before bending/straightening can flip
const TAP_MOVE_THRESHOLD_PX = 5;    // pointer moved less than this = a tap, not a drag

/* ---------- Arm geometry ----------
   Points and lengths in SVG units, inside the 400×400 viewBox. Raw numbers
   are allowed here: SVG geometry (see CLAUDE.md).

   How to read the numbers:
   - x grows to the right, y grows downwards.
   - The front of the arm faces right, the back faces left.
   - Every forearm point (on the ulna, the radius or the hand) is given with
     the elbow straight (0°): the forearm hangs straight down from the elbow.
     The code turns these points around ELBOW_PIVOT to the current angle, so
     the same numbers work at 0°, at 70° and at 145°. */

const ELBOW_PIVOT = { x: 130, y: 190 };  // centre of the elbow joint

// Humerus: fixed, runs straight up from the elbow to the shoulder
const HUMERUS_TOP = { x: 130, y: 30 };   // centre of the humeral head (shoulder)
const HUMERUS_BOTTOM = ELBOW_PIVOT;      // lower end, between the condyles

// Forearm: ulna at the back (left), radius at the front (right)
const FOREARM_LENGTH = 130;              // elbow pivot → wrist

// Hand: thumb up, so with the elbow straight the thumb points to the front (right)
const HAND_LENGTH = 55;                  // wrist → fingertips
const HAND = {
  wrist:      { x: 130, y: 320 },        // = ELBOW_PIVOT moved down by FOREARM_LENGTH
  knuckles:   { x: 130, y: 350 },        // end of the palm, where the fingers start
  fingertips: { x: 130, y: 375 },        // = wrist moved down by HAND_LENGTH
  thumbTip:   { x: 148, y: 345 },        // thumb, on the radius side
};

// Muscles: origin is fixed on the upper arm; insertion is on the forearm and
// turns with it. TA2 IDs come from anatomy.js (the only place they are
// written); they match data-ta2 in the SVG.
const MUSCLES = [
  { // biceps brachii: front of the arm → radial tuberosity
    ta2: STRUCTURES.bicepsBrachii.ta2,
    origin:    { x: 145, y: 45 },
    insertion: { x: 140, y: 212 },
  },
  { // brachialis: lower front of the humerus → ulnar tuberosity
    ta2: STRUCTURES.brachialis.ta2,
    origin:    { x: 140, y: 110 },
    insertion: { x: 134, y: 206 },
  },
  { // brachioradialis: lateral supracondylar ridge → lower end of the radius
    ta2: STRUCTURES.brachioradialis.ta2,
    origin:    { x: 140, y: 150 },
    insertion: { x: 142, y: 310 },
  },
  { // triceps brachii: back of the arm → olecranon
    ta2: STRUCTURES.tricepsBrachii.ta2,
    origin:    { x: 115, y: 45 },
    insertion: { x: 116, y: 184 },
  },
];

/* ---------- (i) icon: hide it where popover isn't supported ----------
   About 6% of browsers can't open the gravity note. Hiding the icon there
   means nobody sees an icon that does nothing. */

const supportsPopover = HTMLElement.prototype.hasOwnProperty('popover');

if (!supportsPopover) {
  document.getElementById('info-button').hidden = true;
}
