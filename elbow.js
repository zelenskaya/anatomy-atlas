/*
  elbow.js: drag, geometry, highlight and caption logic for the elbow page.

  For now: the behavioural constants, the arm geometry, drawing the bones,
  the hand, the biceps brachii, the brachialis and the triceps brachii,
  dragging the forearm, the drag hint, and hiding the (i) icon in browsers
  without popover support. The brachioradialis and captions come in later steps.
*/

'use strict';

/* ---------- Behavioural constants ----------
   Numbers that control behaviour, not appearance. They are allowed as raw
   values here (see CLAUDE.md). Anything visual stays in tokens.css. */

const MIN_ANGLE_DEG = 0;            // fully straight elbow
const MAX_ANGLE_DEG = 145;          // fully bent elbow
const REST_ANGLE_DEG = 70;          // starting position: the elbow's resting position
const HINT_SHOW_ANGLE_DEG = 120;    // how far the drag hint bends the elbow
const DIRECTION_THRESHOLD_DEG = 3;  // dead zone before bending/straightening can flip
const TAP_MOVE_THRESHOLD_PX = 5;    // pointer moved less than this = a tap, not a drag
const DRAG_DEAD_RADIUS_PX = 20;     // around a drag pivot: the pointer does nothing inside this circle
const FIT_STEP_DEG = 1;             // angle step when checking the arm's reach for the fit
const FIT_SAMPLE_SPACING = 0.5;     // SVG units between outline points checked for the fit
const MUSCLE_SAMPLE_SPACING = 1;    // SVG units between the points that build a muscle's outline
const BELLY_MEASURED_ANGLE_DEG = 0; // elbow angle at which the belly widths were measured (E13, E20; assumed for E18, E21, E22)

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
     Typed in here: the arm's drawn length (ARM_DRAWN_LENGTH) and the thumb
     angle (THUMB_SPREAD_DEG, an estimate: E9).
   - Muscle points come from ATTACHMENTS in anatomy.js (Arm26), turned
     into SVG units with attachmentPoint(). */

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

// Turns an ATTACHMENTS point (fractions of the humerus length, measured
// from a joint centre) into SVG units. `joint` is that joint centre:
// HUMERUS_TOP (the shoulder centre) or ELBOW_PIVOT (the elbow centre).
function attachmentPoint(joint, fraction) {
  return {
    x: joint.x + fraction.front * HUMERUS_LENGTH,
    y: joint.y + fraction.down * HUMERUS_LENGTH,
  };
}

// The circle at the elbow that a muscle can bend around (E23). It belongs to
// the humerus, so it never moves.
const ELBOW_WRAP = {
  centre: attachmentPoint(ELBOW_PIVOT, ATTACHMENTS.elbowWrap.centre),
  radius: ATTACHMENTS.elbowWrap.radius * HUMERUS_LENGTH,
};

// Muscles. Each entry is one muscle, or one head of a muscle that is drawn
// with several heads. It runs along a line through its points:
// - fixedPoints: on the shoulder blade and the upper arm, in order from the
//   origin. They never move.
// - insertion: on the forearm, given with the elbow straight (0°); it
//   turns with the forearm.
// - wrap (only if the muscle has one): a circle between the last fixed point
//   and the insertion. The muscle bends around the back of it.
// - tendonLength: the part of the muscle's length that is tendon, not belly.
// - measuredBellyWidth: the belly's width at BELLY_MEASURED_ANGLE_DEG. At
//   other angles the width is worked out from it (see bellyWidthAt()).
// `structure` is the code name from STRUCTURES in anatomy.js (the only
// place TA2 IDs and names are written); it matches data-structure in the SVG.
// So far: the biceps brachii (only its long head), the brachialis and the
// triceps brachii (all three heads).
const MUSCLES = [
  { // biceps brachii, long head: shoulder blade → over the humeral head →
    // down the front of the arm → radial tuberosity
    structure: 'bicepsBrachii',
    fixedPoints: [
      ATTACHMENTS.bicepsLongHead.origin,
      ...ATTACHMENTS.bicepsLongHead.via,
    ].map((point) => attachmentPoint(HUMERUS_TOP, point)),
    insertion: attachmentPoint(ELBOW_PIVOT, ATTACHMENTS.bicepsLongHead.insertion),
    tendonLength: ATTACHMENTS.bicepsLongHead.tendonLength * HUMERUS_LENGTH,
    measuredBellyWidth: mm(ESTIMATED_MM.bicepsBellyWidth),  // E13
  },
  { // brachialis: front of the humerus → ulna, in a straight line (E19)
    structure: 'brachialis',
    fixedPoints: [attachmentPoint(HUMERUS_TOP, ATTACHMENTS.brachialis.origin)],
    insertion: attachmentPoint(ELBOW_PIVOT, ATTACHMENTS.brachialis.insertion),
    tendonLength: ATTACHMENTS.brachialis.tendonLength * HUMERUS_LENGTH,
    measuredBellyWidth: mm(ESTIMATED_MM.brachialisBellyWidth),  // E18
  },
  // triceps brachii: three heads (medial, long, lateral) that join on the back
  // of the humerus → around the back of the elbow (E23) → olecranon
  ...[
    {
      head: ATTACHMENTS.tricepsMedialHead,
      bellyWidth: ESTIMATED_MM.tricepsLateralAndMedialHeadBellyWidth,  // E21
    },
    {
      head: ATTACHMENTS.tricepsLongHead,
      bellyWidth: ESTIMATED_MM.tricepsLongHeadBellyWidth,  // E20
    },
    {
      head: ATTACHMENTS.tricepsLateralHead,
      bellyWidth: ESTIMATED_MM.tricepsLateralAndMedialHeadBellyWidth,  // E21
    },
  ].map(({ head, bellyWidth }) => ({
    structure: 'tricepsBrachii',
    fixedPoints: [head.origin, ...head.via, ...ATTACHMENTS.tricepsSharedVia]
      .map((point) => attachmentPoint(HUMERUS_TOP, point)),
    insertion: OLECRANON,
    wrap: ELBOW_WRAP,
    tendonLength: head.tendonLength * HUMERUS_LENGTH,
    measuredBellyWidth: mm(bellyWidth * ESTIMATED_RATIOS.tricepsWidthFactor),  // E22
  })),
];

/* ---------- The drawing ----------
   The SVG in index.html that the whole arm is drawn in. */

const elbowSvg = document.getElementById('elbow');

/* ---------- Drawing helpers ---------- */

const SVG_NS = 'http://www.w3.org/2000/svg';

// Adds one SVG shape (path, circle, …) with the given attributes to a group,
// and returns the shape.
function addShape(group, tag, attributes) {
  const shape = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    shape.setAttribute(name, value);
  }
  group.append(shape);
  return shape;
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

/* ---------- Muscles ----------
   A muscle, or each of its heads, is one shape along a line through its
   points: widest (bellyWidth) halfway along, narrowing to a point at both
   ends (E15).
   It is redrawn for each elbow angle, because its insertion moves.

   bellyWidth changes with the angle. The belly is treated as a cylinder
   whose volume stays the same, so when it gets shorter it gets wider (E16):
     belly length = drawn length - tendon length
     belly width = measured width × √(measured length ÷ belly length)
   where "measured" means at BELLY_MEASURED_ANGLE_DEG. */

// Points around the back of a circle, for a line pulled tight from `start`
// (above the circle) to `end`, like a string over a pulley: from where the
// line first touches the circle to where it leaves it. Empty if the line
// passes behind the circle without touching it.
// Always the back, never the shorter way: with the elbow almost fully bent
// the front is shorter, and the muscle would jump there.
// Both `start` and `end` must lie outside the circle.
function pointsAroundBack(start, end, circle) {
  const { centre, radius } = circle;
  // The direction from the centre to `point`, and the angle between that
  // direction and the spot where a tight line from `point` touches the circle
  const directionTo = (point) => Math.atan2(point.y - centre.y, point.x - centre.x);
  const angleToTouch = (point) =>
    Math.acos(radius / Math.hypot(point.x - centre.x, point.y - centre.y));

  // Down the back and on under the elbow is anticlockwise on screen: the
  // angle gets smaller (y grows downwards).
  const touch = directionTo(start) - angleToTouch(start);
  const leave = directionTo(end) + angleToTouch(end);
  const turn = wrapDeg((touch - leave) * 180 / Math.PI) * Math.PI / 180;
  if (turn <= 0) return [];

  const steps = Math.ceil(turn * radius / MUSCLE_SAMPLE_SPACING);
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const angle = touch - turn * i / steps;
    points.push({
      x: centre.x + Math.cos(angle) * radius,
      y: centre.y + Math.sin(angle) * radius,
    });
  }
  return points;
}

// The points a muscle's line runs through, with the elbow bent by `angleDeg`.
// Straight lines stand in for two of Arm26's wraps: biceps brachii, P2 to P3,
// over the humeral head (E14); brachialis, origin to insertion (E19).
function musclePoints(muscle, angleDeg) {
  const insertion = turnAroundElbow(muscle.insertion, angleDeg);
  if (!muscle.wrap) return [...muscle.fixedPoints, insertion];
  const lastFixed = muscle.fixedPoints[muscle.fixedPoints.length - 1];
  return [
    ...muscle.fixedPoints,
    ...pointsAroundBack(lastFixed, insertion, muscle.wrap),
    insertion,
  ];
}

// The length of a muscle's belly, without its tendon, with the elbow bent
// by `angleDeg`.
function bellyLengthAt(muscle, angleDeg) {
  const points = musclePoints(muscle, angleDeg);
  let drawnLength = 0;
  for (let i = 1; i < points.length; i++) {
    drawnLength += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return drawnLength - muscle.tendonLength;
}

// The width of a muscle's belly with the elbow bent by `angleDeg`.
function bellyWidthAt(muscle, angleDeg) {
  const measuredLength = bellyLengthAt(muscle, BELLY_MEASURED_ANGLE_DEG);
  return muscle.measuredBellyWidth
    * Math.sqrt(measuredLength / bellyLengthAt(muscle, angleDeg));
}

// Points along the line through `points`: every one of `points` itself,
// and between them a point every `spacing` SVG units. Each one also gets
// `along`: its distance from the first point, measured along the line.
function pointsAlongLine(points, spacing) {
  const result = [];
  let startAlong = 0;  // distance of the current segment's start from points[0]
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    // d = 0 is the segment's start, so the line passes exactly through it
    for (let d = 0; d < length; d += spacing) {
      result.push({
        x: start.x + (end.x - start.x) * d / length,
        y: start.y + (end.y - start.y) * d / length,
        along: startAlong + d,
      });
    }
    startAlong += length;
  }
  const last = points[points.length - 1];
  result.push({ x: last.x, y: last.y, along: startAlong });
  return result;
}

// The SVG path of a muscle along the line through `points`.
function musclePath(points, bellyWidth) {
  const centre = pointsAlongLine(points, MUSCLE_SAMPLE_SPACING);
  const total = centre[centre.length - 1].along;
  const left = [];
  const right = [];
  centre.forEach((point, i) => {
    // Direction of the line here, from the point before to the point after
    const before = centre[Math.max(i - 1, 0)];
    const after = centre[Math.min(i + 1, centre.length - 1)];
    const length = Math.hypot(after.x - before.x, after.y - before.y);
    // Unit vector across the line (at right angles to it)
    const across = {
      x: -(after.y - before.y) / length,
      y: (after.x - before.x) / length,
    };
    // Half the width: 0 at both ends, bellyWidth / 2 halfway along (E15)
    const half = bellyWidth / 2 * Math.sin(Math.PI * point.along / total);
    left.push({ x: point.x + across.x * half, y: point.y + across.y * half });
    right.push({ x: point.x - across.x * half, y: point.y - across.y * half });
  });
  // Down one side, back up the other
  const outline = [...left, ...right.reverse()];
  return outline
    .map((point, i) => `${i === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ') + ' Z';
}

// Draws one entry of MUSCLES inside its muscle's <g>, with the elbow bent by
// `angleDeg`. It adds to what is there, because heads share a <g>; poseArm()
// clears the old shapes first.
function drawMuscle(muscle, angleDeg) {
  addShape(structureGroup(muscle.structure), 'path', {
    d: musclePath(musclePoints(muscle, angleDeg), bellyWidthAt(muscle, angleDeg)),
  });
}

/* ---------- Pose the arm ---------- */

// Puts the whole drawing at elbow angle `angleDeg`: turns the forearm
// group and redraws every muscle.
function poseArm(angleDeg) {
  // SVG turns clockwise for positive angles (y grows downwards). Bending
  // moves the forearm to the front (right), which is anticlockwise: hence
  // the minus.
  document.getElementById('forearm').setAttribute(
    'transform',
    `rotate(${-angleDeg} ${ELBOW_PIVOT.x} ${ELBOW_PIVOT.y})`,
  );
  // Clear every muscle before drawing any: heads share a <g>
  MUSCLES.forEach((muscle) => structureGroup(muscle.structure).replaceChildren());
  MUSCLES.forEach((muscle) => drawMuscle(muscle, angleDeg));
}

/* ---------- Draw the arm at the resting angle ---------- */

drawHumerus(structureGroup('humerus'));
drawUlna(structureGroup('ulna'));
drawRadius(structureGroup('radius'));
drawHand(document.querySelector('#forearm .hand'));
poseArm(REST_ANGLE_DEG);

/* ---------- Label the drawing for screen readers ----------
   The SVG's aria-label names every structure drawn in it, in drawing
   order, read from STRUCTURES in anatomy.js (the only place names are
   written). The hand has no data-structure, so it is added as a word.
   It says only what the drawing shows, never its state (such as the elbow
   angle): what changes during a drag belongs in the caption. */

const drawnNames = [...elbowSvg.querySelectorAll('[data-structure]')]
  .map((group) => STRUCTURES[group.dataset.structure].name);
elbowSvg.setAttribute(
  'aria-label',
  `Side view of the right arm: ${drawnNames.join(', ')} and hand`,
);

/* ---------- Fit the drawing to the canvas ----------
   The viewBox is set to the area the drawing covers at every elbow angle
   from MIN_ANGLE_DEG to MAX_ANGLE_DEG, with a margin around it. With
   preserveAspectRatio="xMidYMid meet", that area then fills
   ARM_MAX_CANVAS_FRACTION of the canvas width or height (whichever is
   tighter), and nothing leaves the canvas while the forearm turns.

   "The drawing" is every shape in the SVG, whatever it is (bone, hand,
   muscle, a label added later), with no list of parts to keep up to date.
   For each angle, poseArm() puts everything in place, and each shape is
   measured where it really is, through its own transforms (such as the
   forearm's rotate()). */

// How much of the canvas the drawing may fill: a visual value, so it comes
// from tokens.css (--fraction-arm-max-canvas).
const ARM_MAX_CANVAS_FRACTION = Number(
  getComputedStyle(document.documentElement).getPropertyValue('--fraction-arm-max-canvas'),
);

// Outline points of a shape, in its own coordinates. Sampling an outline is
// slow, so the points are kept and reused while the shape's attributes stay
// the same: each forearm shape is sampled once, then only turned.
const outlineCache = new Map();
function outlinePoints(shape) {
  const key = shape.tagName + [...shape.attributes]
    .map((attribute) => ` ${attribute.name}=${attribute.value}`).join('');
  if (!outlineCache.has(key)) {
    const points = [];
    const total = shape.getTotalLength();
    for (let along = 0; along <= total; along += FIT_SAMPLE_SPACING) {
      const point = shape.getPointAtLength(along);
      points.push({ x: point.x, y: point.y });
    }
    outlineCache.set(key, points);
  }
  return outlineCache.get(key);
}

// The box around everything drawn in the SVG, as it stands now, in the
// SVG's own units (the units of the viewBox).
function drawingBox() {
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  // From screen pixels back to SVG units
  const fromScreen = elbowSvg.getScreenCTM().inverse();

  for (const shape of elbowSvg.querySelectorAll('*')) {
    // Only things that paint: skip groups (their shapes are measured
    // one by one) and anything that isn't drawn.
    if (!(shape instanceof SVGGraphicsElement) || shape instanceof SVGGElement) continue;
    const toScreen = shape.getScreenCTM();
    if (!toScreen) continue;
    // From the shape's own coordinates to SVG units, through all its transforms
    const m = fromScreen.multiply(toScreen);

    // A turned shape (here: the forearm's) is measured along its outline,
    // because the corners of its own box would turn with it and stick out
    // past the real shape. A shape that isn't turned (the humerus, a muscle,
    // a label) is measured by the corners of its own box: exact, and much
    // faster than sampling its outline again at every angle.
    const turned = m.b !== 0 || m.c !== 0;
    let points;
    if (turned && shape instanceof SVGGeometryElement) {
      points = outlinePoints(shape);
    } else {
      const b = shape.getBBox();
      points = [
        { x: b.x, y: b.y }, { x: b.x + b.width, y: b.y },
        { x: b.x, y: b.y + b.height }, { x: b.x + b.width, y: b.y + b.height },
      ];
    }

    // The stroke is centred on the outline, so half of it lies outside.
    // (Assumes round line joins, as in styles.css.)
    const style = getComputedStyle(shape);
    const halfStroke = style.stroke === 'none'
      ? 0
      : parseFloat(style.strokeWidth) / 2 * Math.hypot(m.a, m.b);

    for (const point of points) {
      const x = m.a * point.x + m.c * point.y + m.e;
      const y = m.b * point.x + m.d * point.y + m.f;
      box.left = Math.min(box.left, x - halfStroke);
      box.right = Math.max(box.right, x + halfStroke);
      box.top = Math.min(box.top, y - halfStroke);
      box.bottom = Math.max(box.bottom, y + halfStroke);
    }
  }
  return box;
}

function fitDrawingToCanvas() {
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  for (let angle = MIN_ANGLE_DEG; angle <= MAX_ANGLE_DEG; angle += FIT_STEP_DEG) {
    poseArm(angle);
    const pose = drawingBox();
    box.left = Math.min(box.left, pose.left);
    box.right = Math.max(box.right, pose.right);
    box.top = Math.min(box.top, pose.top);
    box.bottom = Math.max(box.bottom, pose.bottom);
  }
  poseArm(REST_ANGLE_DEG);  // back to the starting position

  const width = box.right - box.left;
  const height = box.bottom - box.top;
  const viewWidth = width / ARM_MAX_CANVAS_FRACTION;
  const viewHeight = height / ARM_MAX_CANVAS_FRACTION;
  elbowSvg.setAttribute('viewBox', [
    box.left - (viewWidth - width) / 2,
    box.top - (viewHeight - height) / 2,
    viewWidth,
    viewHeight,
  ].join(' '));
}

fitDrawingToCanvas();

/* ---------- "Has dragged once" ----------
   One signal for the whole atlas: has the user ever dragged anything, on
   any page? hint.js asks it whether to show the hint on how dragging works.
   It is kept in localStorage, so it is remembered across pages and visits.
   Storage can be blocked (e.g. some private browsing modes); then the
   signal is remembered only until the page is reloaded or left.
   Lives here for now; moves to a shared file once there is a second page. */

const HAS_DRAGGED_ONCE_KEY = 'atlas.hasDraggedOnce';

let draggedSinceLoad = false;  // the same signal, for when storage is blocked

function hasDraggedOnce() {
  if (draggedSinceLoad) return true;
  try {
    return localStorage.getItem(HAS_DRAGGED_ONCE_KEY) === 'true';
  } catch {
    return false;
  }
}

function rememberDraggedOnce() {
  draggedSinceLoad = true;
  try {
    localStorage.setItem(HAS_DRAGGED_ONCE_KEY, 'true');
  } catch {
    // storage blocked: draggedSinceLoad still remembers it for now
  }
}

/* ---------- Drag zones ----------
   A drag zone turns pointer movement on an element into a joint angle.
   It knows nothing about the elbow: the elbow below is the first joint to
   use it, other joints can get their own zones later.

   How the angle follows the pointer:
   - The pointer's direction from the pivot is measured with atan2.
   - On each move, only the small step since the last move is taken,
     wrapped to -180°..180°, and added to a running total. The joint angle
     is its angle when the drag (re)started plus that total, clamped to
     minDeg..maxDeg. Adding steps (instead of measuring from the press)
     means the angle never jumps from one limit to the other when the
     pointer swings round behind the pivot.
   - The joint turns by how much the pointer's direction changed, so it
     never jumps to the pointer when the drag starts.
   - Inside DRAG_DEAD_RADIUS_PX of the pivot the joint stands still (there
     the direction swings wildly with tiny moves). When the pointer leaves
     that circle, the drag starts afresh from where the joint stands now. */

// Keeps `value` between `min` and `max`.
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// Wraps the difference between two atan2 angles into -180°..180°.
function wrapDeg(deg) {
  if (deg > 180) return deg - 360;
  if (deg < -180) return deg + 360;
  return deg;
}

// Makes `element` a drag zone for one joint.
// - pivot(): the joint centre in screen pixels (clientX/clientY), asked
//   on every move, so it stays right after a resize or rotation.
// - getAngle() / setAngle(deg): read and set the joint angle.
// - minDeg, maxDeg: the joint's limits.
// The joint angle grows anticlockwise on screen, while atan2 (with y
// growing downwards) grows clockwise: hence the minus on each step.
function makeDragZone({ element, pivot, getAngle, setAngle, minDeg, maxDeg }) {
  let drag = null;  // the drag in progress, or null

  function follow(event) {
    const centre = pivot();
    const dx = event.clientX - centre.x;
    const dy = event.clientY - centre.y;

    if (Math.hypot(dx, dy) <= DRAG_DEAD_RADIUS_PX) {
      drag.started = false;  // start afresh once the pointer leaves the circle
      return;
    }

    const pointerDeg = Math.atan2(dy, dx) * 180 / Math.PI;
    if (!drag.started) {
      drag.started = true;
      drag.angleAtStart = getAngle();
      drag.change = 0;
    } else {
      drag.change -= wrapDeg(pointerDeg - drag.lastPointerDeg);
    }
    drag.lastPointerDeg = pointerDeg;

    const angle = clamp(drag.angleAtStart + drag.change, minDeg, maxDeg);
    if (angle !== getAngle()) {
      setAngle(angle);
      drag.moved = true;
    }
  }

  // Ends the drag in progress, whatever ended it.
  function endDrag() {
    if (!drag) return;
    const { pointerId, moved } = drag;
    drag = null;
    element.classList.remove('is-dragging');
    if (element.hasPointerCapture(pointerId)) {
      element.releasePointerCapture(pointerId);
    }
    if (moved) rememberDraggedOnce();
  }

  element.addEventListener('pointerdown', (event) => {
    if (drag) return;                // one pointer at a time: ignore a second finger
    if (event.button !== 0) return;  // mouse: main button only; touch and pen tip are 0 too
    drag = { pointerId: event.pointerId, started: false, moved: false };
    // All moves of this pointer now come here, even outside the element
    element.setPointerCapture(event.pointerId);
    element.classList.add('is-dragging');
    follow(event);
  });

  element.addEventListener('pointermove', (event) => {
    if (drag && event.pointerId === drag.pointerId) follow(event);
  });

  // The pointer lets go, the browser takes the pointer over (e.g. a phone
  // call), or the capture is lost: the drag ends.
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    element.addEventListener(type, (event) => {
      if (drag && event.pointerId === drag.pointerId) endDrag();
    });
  }

  // The window loses focus or the page is hidden (another app, a call):
  // the drag ends too, so it doesn't carry on when the user comes back.
  window.addEventListener('blur', endDrag);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) endDrag();
  });
}

/* ---------- Drag the forearm ----------
   The whole canvas is the grab area; the pivot is the elbow. */

let elbowAngleDeg = REST_ANGLE_DEG;  // the elbow angle the drawing shows now

// Bends the elbow to `angleDeg` and redraws the arm.
function setElbowAngle(angleDeg) {
  elbowAngleDeg = angleDeg;
  poseArm(angleDeg);
}

// ELBOW_PIVOT in screen pixels, through the SVG's current scaling.
function elbowPivotOnScreen() {
  const m = elbowSvg.getScreenCTM();
  return {
    x: m.a * ELBOW_PIVOT.x + m.c * ELBOW_PIVOT.y + m.e,
    y: m.b * ELBOW_PIVOT.x + m.d * ELBOW_PIVOT.y + m.f,
  };
}

makeDragZone({
  element: elbowSvg,
  pivot: elbowPivotOnScreen,
  getAngle: () => elbowAngleDeg,
  setAngle: setElbowAngle,
  minDeg: MIN_ANGLE_DEG,
  maxDeg: MAX_ANGLE_DEG,
});

/* ---------- Drag hint ----------
   Shows new users that they can drag the forearm. hint.js decides whether
   they still need it; here the elbow is described for it. */

// Where the hint's fingertip touches the forearm, with the elbow straight:
// near the wrist, this fraction of the way from the elbow to the wrist.
const HINT_TOUCH_FRACTION = 0.85;
const HINT_TOUCH_POINT = {
  x: ELBOW_PIVOT.x,
  y: ELBOW_PIVOT.y + FOREARM_LENGTH * HINT_TOUCH_FRACTION,
};

startDragHint({
  zone: elbowSvg,
  joint: {
    pivot: ELBOW_PIVOT,
    restDeg: REST_ANGLE_DEG,
    showDeg: HINT_SHOW_ANGLE_DEG,
    getAngle: () => elbowAngleDeg,
    setAngle: setElbowAngle,
    touchPointAt: (angleDeg) => turnAroundElbow(HINT_TOUCH_POINT, angleDeg),
  },
});

/* ---------- (i) icon: hide it where popover isn't supported ----------
   About 6% of browsers can't open the gravity note. Hiding the icon there
   means nobody sees an icon that does nothing. */

const supportsPopover = HTMLElement.prototype.hasOwnProperty('popover');

if (!supportsPopover) {
  document.getElementById('info-button').hidden = true;
}
