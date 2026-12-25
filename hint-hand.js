/*
  hint-hand.js: draws the drag hint, an illustrated hand that shows how to
  drag a joint.

  For now: the still picture. The hand rests on the body part, a yellow disc
  under its fingertip, and an arrow shows the path the part can travel. The
  movement comes in a later step.

  This file knows nothing about the elbow. Each zone hands it a `joint`:
  - pivot: the point the joint turns around, in SVG units
  - restDeg, showDeg: the joint's resting angle, and the angle the hint shows
  - getAngle(): the angle the drawing shows now
  - touchPointAt(deg): where the fingertip touches when the joint is at `deg`

  Uses addShape() and outlinePoints() from elbow.js.
*/

'use strict';

/* ---------- The hand illustration ----------
   SVG geometry in its own units (raw numbers are allowed, see CLAUDE.md).
   Drawn upright, with the tip of the index finger at (0, 0), then tilted so
   the finger points up and to the left. Seen from the back: the index finger
   is straight, the other three are curled, the thumb is on the left. */

const HINT_HAND_ART_HEIGHT = 100;  // fingertip to wrist, before tilting
const HINT_HAND_TILT_DEG = -25;

const HINT_HAND_OUTLINE = [
  'M -7 7',
  'A 7 7 0 0 1 7 7',          // tip of the index finger
  'L 7 40',                   // right side of the index finger
  'A 6 6 0 0 1 19 42',        // curled middle finger
  'A 6 6 0 0 1 30 46',        // curled ring finger
  'A 5.5 5.5 0 0 1 40 52',    // curled little finger
  'Q 44 66 40 80',            // outer edge of the hand
  `L 36 ${HINT_HAND_ART_HEIGHT}`,
  `L -14 ${HINT_HAND_ART_HEIGHT}`,  // cut at the wrist
  'L -17 74',
  'L -29 58',                 // outer edge of the thumb
  'A 5 5 0 0 1 -21 52',       // tip of the thumb
  'L -7 60',                  // inner edge of the thumb
  'Z',                        // left side of the index finger
].join(' ');

const HINT_HAND_CREASES = [
  'M -4 20 L 4 20',           // joints of the index finger
  'M -4 32 L 4 32',
  'M 13 48 Q 15 54 12 58',    // folds of the curled fingers
  'M 24 51 Q 26 56 23 61',
  'M 35 56 Q 36 61 33 64',
  'M -19 62 Q -15 66 -14 72', // fold of the thumb
].join(' ');

// How tall the hand is on screen, in px, when there is room for it: a visual
// value, so it comes from tokens.css (--size-hint-hand-height).
const HINT_HAND_HEIGHT_PX = parseFloat(
  getComputedStyle(document.documentElement).getPropertyValue('--size-hint-hand-height'),
);

/* ---------- The arrow ---------- */

const HINT_ARROWHEAD_ID = 'hint-arrowhead';

// The path the touch point travels when the joint turns from restDeg to
// showDeg: an arc around the pivot.
function hintArrowPath({ pivot, restDeg, showDeg, touchPointAt }) {
  const start = touchPointAt(restDeg);
  const end = touchPointAt(showDeg);
  const radius = Math.hypot(start.x - pivot.x, start.y - pivot.y);
  // Joint angles grow anticlockwise on screen (see makeDragZone in elbow.js).
  // In an SVG arc, 0 means anticlockwise and 1 means clockwise.
  const sweep = showDeg > restDeg ? 0 : 1;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 ${sweep} ${end.x} ${end.y}`;
}

// Draws the arrow, with a head at both ends.
function drawHintArrow(layer, joint) {
  // The head: a triangle in its own 10×10 box. markerWidth and markerHeight
  // are SVG geometry too: they count in line widths, so the head is 4 times
  // as big as the line is wide, and follows --stroke-hint-arrow.
  const marker = addShape(addShape(layer, 'defs', {}), 'marker', {
    id: HINT_ARROWHEAD_ID,
    viewBox: '0 0 10 10',
    refX: 8,
    refY: 5,
    markerWidth: 4,
    markerHeight: 4,
    orient: 'auto-start-reverse',
  });
  addShape(marker, 'path', { class: 'hint-arrow__head', d: 'M 0 0 L 10 5 L 0 10 Z' });

  const head = `url(#${HINT_ARROWHEAD_ID})`;
  addShape(layer, 'path', {
    class: 'hint-arrow',
    d: hintArrowPath(joint),
    'marker-start': head,
    'marker-end': head,
  });
}

/* ---------- The hand's size ---------- */

// How far the tilted hand reaches below its fingertip, in the illustration's
// units, including the white edge (half of that line lies outside the shape).
function hintHandReachDown(sticker) {
  const tilt = HINT_HAND_TILT_DEG * Math.PI / 180;
  const lowest = Math.max(...outlinePoints(sticker)
    .map(({ x, y }) => x * Math.sin(tilt) + y * Math.cos(tilt)));
  return lowest + parseFloat(getComputedStyle(sticker).strokeWidth) / 2;
}

/* ---------- The hint ---------- */

// Draws the hint for `joint` into `layer`, a <g> inside the drawing's SVG.
// Returns { remove() }, which takes the hint's shapes away for good.
function createHandHint({ layer, joint }) {
  const svg = layer.ownerSVGElement;

  drawHintArrow(layer, joint);

  // Both are drawn around (0, 0) and moved to the touch point by place()
  const touch = addShape(layer, 'g', { class: 'hint-touch' });
  addShape(touch, 'circle', { class: 'hint-touch__ring' });
  addShape(touch, 'circle', { class: 'hint-touch__disc' });

  const hand = addShape(layer, 'g', { class: 'hint-hand' });
  const sticker = addShape(hand, 'path', { class: 'hint-hand__sticker', d: HINT_HAND_OUTLINE });
  addShape(hand, 'path', { class: 'hint-hand__skin', d: HINT_HAND_OUTLINE });
  addShape(hand, 'path', { class: 'hint-hand__crease', d: HINT_HAND_CREASES });

  const reachDown = hintHandReachDown(sticker);

  // Screen px per unit of the hand illustration: full size, or smaller if
  // the hand would be cut off at the bottom of the drawing area. Measured
  // where the touch point is lowest, so the hand never changes size while
  // the joint moves.
  function handPxPerUnit(toScreen) {
    const lowestY = Math.max(
      joint.touchPointAt(joint.restDeg).y,
      joint.touchPointAt(joint.showDeg).y,
    );
    const roomPx = svg.getBoundingClientRect().bottom - (toScreen.d * lowestY + toScreen.f);
    return Math.min(HINT_HAND_HEIGHT_PX / HINT_HAND_ART_HEIGHT, roomPx / reachDown);
  }

  // Puts the disc and the hand on the touch point. Their size is set in
  // screen px, so they are scaled against the drawing's current zoom.
  function place() {
    const point = joint.touchPointAt(joint.getAngle());
    const toScreen = svg.getScreenCTM();
    const unitsPerPx = 1 / toScreen.a;  // SVG units in one screen px
    const handScale = handPxPerUnit(toScreen) * unitsPerPx;
    touch.setAttribute('transform', `translate(${point.x} ${point.y}) scale(${unitsPerPx})`);
    hand.setAttribute(
      'transform',
      `translate(${point.x} ${point.y}) scale(${handScale}) rotate(${HINT_HAND_TILT_DEG})`,
    );
  }

  place();
  window.addEventListener('resize', place);  // e.g. the phone is rotated

  return {
    remove() {
      window.removeEventListener('resize', place);
      layer.remove();
    },
  };
}
