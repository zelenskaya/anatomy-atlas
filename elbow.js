/*
  elbow.js: drag, geometry, highlight and caption logic for the elbow page.

  For now: the behavioural constants, the arm geometry, drawing the bones and
  the hand at the resting angle, and hiding the (i) icon in browsers without
  popover support. Muscles, dragging and captions come in later steps.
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
const FIT_STEP_DEG = 1;             // angle step when checking the arm's reach for the fit
const FIT_SAMPLE_SPACING = 0.5;     // SVG units between outline points checked for the fit

/* ---------- Arm geometry ----------
   Points and lengths in SVG units. The shoulder is the origin (0, 0); the
   viewBox is fitted around the arm afterwards (see "Fit the arm to the
   canvas"). Raw numbers are allowed here: SVG geometry (see CLAUDE.md).

   How to read the numbers:
   - x grows to the right, y grows downwards.
   - The front of the arm faces right, the back faces left.
   - Every forearm point (on the ulna, the radius or the hand) is given with
     the elbow straight (0°): the forearm hangs straight down from the elbow.
     The code turns these points around ELBOW_PIVOT to the current angle, so
     the same numbers work at 0°, at 70° and at 145°.
   - Lengths and sizes come from anatomy.js in mm (BODY_MM, ESTIMATED_MM)
     and ratios (ESTIMATED_RATIOS), and are turned into SVG units with mm().
     Typed in here: the arm's drawn length (ARM_DRAWN_LENGTH), the thumb
     angle (THUMB_SPREAD_DEG, an estimate: E9) and, until 2.4, the MUSCLES
     placeholder points. */

// The whole straight arm (upper arm + forearm + hand) is this long in SVG
// units. Its size on screen comes from the fitted viewBox; this number
// only sets how thick the outlines look compared with the arm.
const ARM_DRAWN_LENGTH = 360;
const SVG_UNITS_PER_MM =
  ARM_DRAWN_LENGTH / (BODY_MM.upperArm + BODY_MM.forearm + BODY_MM.hand);

// Turns a length in mm into SVG units.
function mm(lengthMm) {
  return lengthMm * SVG_UNITS_PER_MM;
}

// Humerus: fixed, runs straight down from the shoulder to the elbow
const HUMERUS_TOP = { x: 0, y: 0 };     // centre of the humeral head (shoulder)
const HUMERUS_LENGTH = mm(BODY_MM.upperArm);
const ELBOW_PIVOT = {                    // centre of the elbow joint
  x: HUMERUS_TOP.x,                      // = HUMERUS_TOP moved down by HUMERUS_LENGTH
  y: HUMERUS_TOP.y + HUMERUS_LENGTH,
};
const HUMERUS_BOTTOM = ELBOW_PIVOT;      // lower end, between the condyles
const HUMERAL_HEAD_RADIUS = mm(ESTIMATED_MM.humeralHeadDiameter) / 2;
const HUMERUS_SHAFT_WIDTH = mm(ESTIMATED_MM.humerusShaftWidth);
const DISTAL_HUMERUS_RADIUS = mm(ESTIMATED_MM.distalHumerusWidth) / 2;

// Forearm: ulna at the back (left), radius at the front (right)
const FOREARM_LENGTH = mm(BODY_MM.forearm);  // elbow pivot → wrist
const WRIST = {                          // = ELBOW_PIVOT moved down by FOREARM_LENGTH
  x: ELBOW_PIVOT.x,
  y: ELBOW_PIVOT.y + FOREARM_LENGTH,
};
const WRIST_BREADTH =
  mm(BODY_MM.wristCircumference * ESTIMATED_RATIOS.wristBreadthPerCircumference);
const OLECRANON = {                      // top of the ulna, where the triceps inserts
  x: ELBOW_PIVOT.x + ATTACHMENTS.tricepsInsertion.front * HUMERUS_LENGTH,
  y: ELBOW_PIVOT.y + ATTACHMENTS.tricepsInsertion.down * HUMERUS_LENGTH,
};
const ULNA_PROXIMAL_WIDTH = mm(ESTIMATED_MM.ulnaProximalWidth);
const ULNA_SHAFT_WIDTH = mm(ESTIMATED_MM.ulnaShaftWidth);
const RADIAL_HEAD_RADIUS = mm(ESTIMATED_MM.radialHeadDiameter) / 2;
const RADIUS_SHAFT_WIDTH = mm(ESTIMATED_MM.radiusShaftWidth);
const RADIUS_DISTAL_WIDTH = mm(ESTIMATED_MM.radiusDistalWidth);

// Hand: thumb up, so the back of the hand faces the viewer. With the elbow
// straight the fingers point down and the thumb points to the front (right).
const HAND_LENGTH = mm(BODY_MM.hand);    // wrist → middle fingertip
const PALM_LENGTH = mm(BODY_MM.palm);    // wrist → middle finger base
const HAND_BREADTH = mm(BODY_MM.handBreadth);
const MIDDLE_FINGER_LENGTH = HAND_LENGTH - PALM_LENGTH;
const FINGER_WIDTH = HAND_BREADTH / 4;   // four fingers side by side (E8)
const THUMB_WIDTH = FINGER_WIDTH * ESTIMATED_RATIOS.thumbWidthPerFinger;
const THUMB_SPREAD_DEG = 35;             // thumb angle away from the fingers (E9)
const THUMB_METACARPAL_LENGTH = mm(ESTIMATED_MM.thumbMetacarpal);
const THUMB_LENGTH =                     // thumb base (at the wrist) → thumb tip
  THUMB_METACARPAL_LENGTH + MIDDLE_FINGER_LENGTH * ESTIMATED_RATIOS.thumbLength;
const THUMB_BASE = {                     // at the front edge of the wrist (E9)
  x: WRIST.x + WRIST_BREADTH / 2 - THUMB_WIDTH / 2,
  y: WRIST.y,
};
const HAND = {
  wrist:      WRIST,
  knuckles:   { x: WRIST.x, y: WRIST.y + PALM_LENGTH },  // = wrist moved down by PALM_LENGTH
  fingertips: { x: WRIST.x, y: WRIST.y + HAND_LENGTH },  // = wrist moved down by HAND_LENGTH
  thumbTip:   pointAlong(THUMB_BASE, THUMB_SPREAD_DEG, THUMB_LENGTH),
};

// PLACEHOLDER until 2.4: these MUSCLES points are typed in the old coordinate
// system (elbow at 130, 190), so they don't lie on the arm drawn now. Step 2.4
// replaces them with points computed from ATTACHMENTS in anatomy.js.
// Muscles: origin is fixed on the upper arm; insertion is on the forearm and
// turns with it. `structure` is the code name from STRUCTURES in anatomy.js
// (the only place TA2 IDs and names are written); it matches data-structure
// in the SVG.
const MUSCLES = [
  { // biceps brachii: front of the arm → radial tuberosity
    structure: 'bicepsBrachii',
    origin:    { x: 145, y: 45 },
    insertion: { x: 140, y: 212 },
  },
  { // brachialis: lower front of the humerus → ulnar tuberosity
    structure: 'brachialis',
    origin:    { x: 140, y: 110 },
    insertion: { x: 134, y: 206 },
  },
  { // brachioradialis: lateral supracondylar ridge → lower end of the radius
    structure: 'brachioradialis',
    origin:    { x: 140, y: 150 },
    insertion: { x: 142, y: 310 },
  },
  { // triceps brachii: back of the arm → olecranon
    structure: 'tricepsBrachii',
    origin:    { x: 115, y: 45 },
    insertion: { x: 116, y: 184 },
  },
];

/* ---------- Drawing helpers ---------- */

const SVG_NS = 'http://www.w3.org/2000/svg';

// Adds one SVG shape (path, circle, …) with the given attributes to a group.
function addShape(group, tag, attributes) {
  const shape = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    shape.setAttribute(name, value);
  }
  group.append(shape);
}

// The point `length` away from `start`. Angle 0° = straight down;
// positive angles turn towards the front (right).
function pointAlong(start, angleDeg, length) {
  const angle = angleDeg * Math.PI / 180;
  return {
    x: start.x + Math.sin(angle) * length,
    y: start.y + Math.cos(angle) * length,
  };
}

// The SVG path of a bar with rounded ends, from the centre of one end
// (`start`) to the centre of the other (`end`). Its width can change along
// the bar, so it can taper.
function barPath(start, end, startWidth, endWidth) {
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  // Unit vector across the bar (at right angles to it)
  const across = {
    x: -(end.y - start.y) / length,
    y: (end.x - start.x) / length,
  };
  const r1 = startWidth / 2;
  const r2 = endWidth / 2;
  return [
    `M ${start.x + across.x * r1} ${start.y + across.y * r1}`,
    `L ${end.x + across.x * r2} ${end.y + across.y * r2}`,
    `A ${r2} ${r2} 0 0 0 ${end.x - across.x * r2} ${end.y - across.y * r2}`,
    `L ${start.x - across.x * r1} ${start.y - across.y * r1}`,
    `A ${r1} ${r1} 0 0 0 ${start.x + across.x * r1} ${start.y + across.y * r1}`,
    'Z',
  ].join(' ');
}

// The <g> of a structure, found by its code name in anatomy.js.
function structureGroup(codeName) {
  return document.querySelector(`[data-structure="${codeName}"]`);
}

/* ---------- Bones and hand ----------
   Each function builds the shapes of one part inside its <g>. Forearm
   parts are drawn with the elbow straight (0°); the forearm group is then
   turned to the resting angle. */

// Humerus: shaft, then the head (shoulder) and the lower end (elbow) on top.
function drawHumerus(group) {
  addShape(group, 'path', {
    d: barPath(HUMERUS_TOP, HUMERUS_BOTTOM, HUMERUS_SHAFT_WIDTH, HUMERUS_SHAFT_WIDTH),
  });
  addShape(group, 'circle', {
    cx: HUMERUS_TOP.x, cy: HUMERUS_TOP.y, r: HUMERAL_HEAD_RADIUS,
  });
  addShape(group, 'circle', {
    cx: HUMERUS_BOTTOM.x, cy: HUMERUS_BOTTOM.y, r: DISTAL_HUMERUS_RADIUS,
  });
}

// Ulna: at the back, from the olecranon (above and behind the elbow centre)
// to the back of the wrist; thick at the top, thin at the bottom.
function drawUlna(group) {
  const bottom = { x: WRIST.x - WRIST_BREADTH / 2 + ULNA_SHAFT_WIDTH / 2, y: WRIST.y };
  // Move the bar's top end centre down by its radius, so the bone's
  // outer edge (not its centre) touches the olecranon point.
  const length = Math.hypot(bottom.x - OLECRANON.x, bottom.y - OLECRANON.y);
  const shift = ULNA_PROXIMAL_WIDTH / 2 / length;
  const top = {
    x: OLECRANON.x + (bottom.x - OLECRANON.x) * shift,
    y: OLECRANON.y + (bottom.y - OLECRANON.y) * shift,
  };
  addShape(group, 'path', {
    d: barPath(top, bottom, ULNA_PROXIMAL_WIDTH, ULNA_SHAFT_WIDTH),
  });
}

// Radius: at the front, from the radial head (just below the lower end of
// the humerus) to the front of the wrist; thin at the top, wide at the bottom.
function drawRadius(group) {
  const head = {
    x: ELBOW_PIVOT.x,
    y: ELBOW_PIVOT.y + DISTAL_HUMERUS_RADIUS + RADIAL_HEAD_RADIUS,
  };
  const bottom = { x: WRIST.x + WRIST_BREADTH / 2 - RADIUS_DISTAL_WIDTH / 2, y: WRIST.y };
  addShape(group, 'path', {
    d: barPath(head, bottom, RADIUS_SHAFT_WIDTH, RADIUS_DISTAL_WIDTH),
  });
  addShape(group, 'circle', { cx: head.x, cy: head.y, r: RADIAL_HEAD_RADIUS });
}

// Hand: one outline, back of the hand towards the viewer. It runs from the
// back of the wrist down the palm, around each finger (in the order of
// ESTIMATED_RATIOS.fingerLength: back to front), around the thumb, and back
// to the front of the wrist.
function drawHand(group) {
  const fingerRadius = FINGER_WIDTH / 2;
  // Each finger gets a slot FINGER_WIDTH wide, side by side, back to front.
  // The slots are placed so that the middle finger sits on the hand's axis.
  const fingerNames = Object.keys(ESTIMATED_RATIOS.fingerLength);
  const middleSlot = fingerNames.indexOf('middle');
  const fingers = fingerNames.map((name, slot) => ({
    name,
    left: WRIST.x + (slot - middleSlot - 0.5) * FINGER_WIDTH,
  }));

  const d = [
    `M ${WRIST.x - WRIST_BREADTH / 2} ${WRIST.y}`,           // back of the wrist
    `L ${fingers[0].left} ${HAND.knuckles.y}`,               // back edge of the palm
  ];

  for (const finger of fingers) {
    const length = MIDDLE_FINGER_LENGTH * ESTIMATED_RATIOS.fingerLength[finger.name];
    const tipCentreY = HAND.knuckles.y + length - fingerRadius;
    const right = finger.left + FINGER_WIDTH;
    d.push(
      `L ${finger.left} ${tipCentreY}`,
      `A ${fingerRadius} ${fingerRadius} 0 0 0 ${right} ${tipCentreY}`,
      `L ${right} ${HAND.knuckles.y}`,
    );
  }

  // Thumb: a bar from THUMB_BASE towards HAND.thumbTip. "Inner" is the
  // side facing the fingers, "outer" the side facing the front.
  const spread = THUMB_SPREAD_DEG * Math.PI / 180;
  const outer = { x: Math.cos(spread), y: -Math.sin(spread) };  // unit vector
  const thumbRadius = THUMB_WIDTH / 2;
  const tipCentre = pointAlong(THUMB_BASE, THUMB_SPREAD_DEG, THUMB_LENGTH - thumbRadius);
  const web = pointAlong(THUMB_BASE, THUMB_SPREAD_DEG, THUMB_METACARPAL_LENGTH);
  d.push(
    // the web between index finger and thumb, on the thumb's inner edge
    `L ${web.x - outer.x * thumbRadius} ${web.y - outer.y * thumbRadius}`,
    `L ${tipCentre.x - outer.x * thumbRadius} ${tipCentre.y - outer.y * thumbRadius}`,
    `A ${thumbRadius} ${thumbRadius} 0 0 0 ${tipCentre.x + outer.x * thumbRadius} ${tipCentre.y + outer.y * thumbRadius}`,
    `L ${THUMB_BASE.x + outer.x * thumbRadius} ${THUMB_BASE.y + outer.y * thumbRadius}`,
    'Z',                                                     // across the wrist
  );

  addShape(group, 'path', { d: d.join(' ') });
}

/* ---------- Draw the arm at the resting angle ---------- */

drawHumerus(structureGroup('humerus'));
drawUlna(structureGroup('ulna'));
drawRadius(structureGroup('radius'));
drawHand(document.querySelector('#forearm .hand'));

// SVG turns clockwise for positive angles (y grows downwards). Bending moves
// the forearm to the front (right), which is anticlockwise: hence the minus.
document.getElementById('forearm').setAttribute(
  'transform',
  `rotate(${-REST_ANGLE_DEG} ${ELBOW_PIVOT.x} ${ELBOW_PIVOT.y})`,
);

/* ---------- Fit the arm to the canvas ----------
   The viewBox is set to the area the arm covers at every elbow angle from
   MIN_ANGLE_DEG to MAX_ANGLE_DEG, with a margin around it. With
   preserveAspectRatio="xMidYMid meet", that area then fills
   ARM_MAX_CANVAS_FRACTION of the canvas width or height (whichever is
   tighter), and the arm never leaves the canvas while the forearm turns. */

// How much of the canvas the arm may fill: a visual value, so it comes
// from tokens.css (--fraction-arm-max-canvas).
const ARM_MAX_CANVAS_FRACTION = Number(
  getComputedStyle(document.documentElement).getPropertyValue('--fraction-arm-max-canvas'),
);

// Points along the outline of every shape in a group, in that group's own
// coordinates (before any rotation).
function outlinePoints(group) {
  const points = [];
  for (const shape of group.querySelectorAll('path, circle')) {
    const total = shape.getTotalLength();
    for (let along = 0; along <= total; along += FIT_SAMPLE_SPACING) {
      const point = shape.getPointAtLength(along);
      points.push({ x: point.x, y: point.y });
    }
  }
  return points;
}

// Where a forearm point is when the elbow is bent by `angleDeg`
// (the same turn as the rotate() on the forearm group).
function turnAroundElbow(point, angleDeg) {
  const angle = -angleDeg * Math.PI / 180;
  const dx = point.x - ELBOW_PIVOT.x;
  const dy = point.y - ELBOW_PIVOT.y;
  return {
    x: ELBOW_PIVOT.x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: ELBOW_PIVOT.y + dx * Math.sin(angle) + dy * Math.cos(angle),
  };
}

function fitArmToCanvas() {
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  function include(point) {
    box.left = Math.min(box.left, point.x);
    box.right = Math.max(box.right, point.x);
    box.top = Math.min(box.top, point.y);
    box.bottom = Math.max(box.bottom, point.y);
  }

  outlinePoints(structureGroup('humerus')).forEach(include);
  const forearmPoints = outlinePoints(document.getElementById('forearm'));
  for (let angle = MIN_ANGLE_DEG; angle <= MAX_ANGLE_DEG; angle += FIT_STEP_DEG) {
    forearmPoints.forEach((point) => include(turnAroundElbow(point, angle)));
  }

  const width = box.right - box.left;
  const height = box.bottom - box.top;
  const viewWidth = width / ARM_MAX_CANVAS_FRACTION;
  const viewHeight = height / ARM_MAX_CANVAS_FRACTION;
  document.getElementById('elbow').setAttribute('viewBox', [
    box.left - (viewWidth - width) / 2,
    box.top - (viewHeight - height) / 2,
    viewWidth,
    viewHeight,
  ].join(' '));
}

fitArmToCanvas();

/* ---------- (i) icon: hide it where popover isn't supported ----------
   About 6% of browsers can't open the gravity note. Hiding the icon there
   means nobody sees an icon that does nothing. */

const supportsPopover = HTMLElement.prototype.hasOwnProperty('popover');

if (!supportsPopover) {
  document.getElementById('info-button').hidden = true;
}
