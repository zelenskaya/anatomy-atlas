/*
  hint-hand.js: draws the drag hint, an illustrated hand that shows how to
  drag a joint.

  - The still picture: the hand rests on the body part, a yellow disc under
    its fingertip, and an arrow shows the path the part can travel.
  - The movement: the hand slides in and touches the body part, bends the
    joint to showDeg and back, and slides out. It plays HINT_CYCLES times,
    then the still picture stays.

  This file knows nothing about the elbow. Each zone hands it a `joint`:
  - pivot: the point the joint turns around, in SVG units
  - restDeg, showDeg: the joint's resting angle, and the angle the hint shows
  - getAngle(), setAngle(deg): read and set the angle the drawing shows
  - touchPointAt(deg): where the fingertip touches when the joint is at `deg`

  Uses addShape(), outlinePoints() and clamp() from elbow.js.
*/

'use strict';

/* ---------- Behavioural constants ---------- */

const HINT_START_DELAY_MS = 800;  // the drawing is seen at rest first
const HINT_CYCLE_MS = 4000;       // one round: slide in, bend and back, slide out
const HINT_CYCLES = 2;

// The parts of one round, as [start, end], where 0 is its start and 1 its end
const HINT_PHASES = {
  enter: [0, 0.15],       // the hand slides in
  touch: [0.15, 0.22],    // it touches: the disc appears, the ring pulses
  bend: [0.22, 0.8],      // it bends the joint and brings it back
  release: [0.8, 0.86],   // it lets go: the disc fades
  exit: [0.86, 1],        // it slides out
};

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

// Visual values, in screen px, so they come from tokens.css.
function hintTokenPx(name) {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
}

// How tall the hand is, when there is room for it
const HINT_HAND_HEIGHT_PX = hintTokenPx('--size-hint-hand-height');

// The hand slides in from the lower right, and out to there: this far to the
// right of the touch point, and as far below it
const HINT_HAND_AWAY_PX = hintTokenPx('--space-hint-hand-away');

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

// Draws the arrow, with a head at both ends, and returns its line.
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
  return addShape(layer, 'path', {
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

/* ---------- Timing ---------- */

// How far `t` is through a phase: 0 before it, 1 after it.
function phaseProgress(t, [start, end]) {
  return clamp((t - start) / (end - start), 0, 1);
}

// Turns an even 0..1 into one that starts and ends gently.
function easeInOut(t) {
  return (1 - Math.cos(Math.PI * t)) / 2;
}

/* ---------- The hint ---------- */

// Draws the hint for `joint` into `layer`, a <g> inside the drawing's SVG,
// as the still picture. Returns what the caller can do with it:
// - play(): play the movement, then go back to the still picture
// - freeze(): stop the movement and leave everything exactly where it is
// - showStill(): show the still picture, at the joint's current angle
// - remove(): take the hint away for good
function createHandHint({ layer, joint }) {
  const svg = layer.ownerSVGElement;

  const arrow = drawHintArrow(layer, joint);

  // Both are drawn around (0, 0) and moved to the touch point by place()
  const touch = addShape(layer, 'g', { class: 'hint-touch' });
  addShape(touch, 'circle', { class: 'hint-touch__ring' });
  addShape(touch, 'circle', { class: 'hint-touch__disc' });

  const hand = addShape(layer, 'g', { class: 'hint-hand' });
  const sticker = addShape(hand, 'path', { class: 'hint-hand__sticker', d: HINT_HAND_OUTLINE });
  addShape(hand, 'path', { class: 'hint-hand__skin', d: HINT_HAND_OUTLINE });
  addShape(hand, 'path', { class: 'hint-hand__crease', d: HINT_HAND_CREASES });

  const fullHandScale = HINT_HAND_HEIGHT_PX / HINT_HAND_ART_HEIGHT;  // px per unit of the illustration
  const fullReachPx = hintHandReachDown(sticker) * fullHandScale;

  let away = 0;             // how far the hand is slid out: 0 = touching, 1 = at HINT_HAND_AWAY_PX
  let startTimer = null;    // waiting for the movement to start
  let frameRequest = null;  // the movement's next frame

  // Room for the hand below the fingertip, in screen px, down to the bottom
  // of the drawing area. Measured where the touch point is lowest, so the
  // hand never changes size while the joint moves.
  function roomBelowPx(toScreen) {
    const lowestY = Math.max(
      joint.touchPointAt(joint.restDeg).y,
      joint.touchPointAt(joint.showDeg).y,
    );
    return svg.getBoundingClientRect().bottom - (toScreen.d * lowestY + toScreen.f);
  }

  // Puts the disc on the touch point, and the hand there too, slid out by
  // `away`. Their size is set in screen px, so they are scaled against the
  // drawing's current zoom.
  function place() {
    const point = joint.touchPointAt(joint.getAngle());
    const toScreen = svg.getScreenCTM();
    const unitsPerPx = 1 / toScreen.a;  // SVG units in one screen px

    // 1 = full size; less if the hand would be cut off at the bottom. The
    // disc shrinks with the hand.
    const roomPx = roomBelowPx(toScreen);
    const size = Math.min(1, roomPx / fullReachPx);

    // The hand slides down only as far as there is room, for the same reason
    const slideDownPx = Math.min(HINT_HAND_AWAY_PX, roomPx - fullReachPx * size);
    const handX = point.x + HINT_HAND_AWAY_PX * away * unitsPerPx;
    const handY = point.y + slideDownPx * away * unitsPerPx;

    touch.setAttribute('transform', `translate(${point.x} ${point.y}) scale(${size * unitsPerPx})`);
    hand.setAttribute(
      'transform',
      `translate(${handX} ${handY}) scale(${fullHandScale * size * unitsPerPx}) rotate(${HINT_HAND_TILT_DEG})`,
    );
  }

  function freeze() {
    clearTimeout(startTimer);
    cancelAnimationFrame(frameRequest);
  }

  function showStill() {
    freeze();
    away = 0;
    place();
    // Drop what the movement set, so the stylesheet decides again
    arrow.style.visibility = '';
    hand.style.opacity = '';
    touch.style.opacity = '';
    touch.classList.remove('is-pulsing');
  }

  // Shows one moment of a round: t = 0 is its start, t = 1 its end.
  function showMoment(t) {
    const enter = easeInOut(phaseProgress(t, HINT_PHASES.enter));
    const exit = easeInOut(phaseProgress(t, HINT_PHASES.exit));

    // From restDeg to showDeg in the first half of the phase, and back in the second
    const bend = easeInOut(2 * phaseProgress(t, HINT_PHASES.bend));
    joint.setAngle(joint.restDeg + (joint.showDeg - joint.restDeg) * bend);

    away = 1 - enter + exit;
    place();
    hand.style.opacity = enter - exit;
    touch.style.opacity =
      phaseProgress(t, HINT_PHASES.touch) - phaseProgress(t, HINT_PHASES.release);
    // Taken off between rounds, so the ring pulses again in the next one
    touch.classList.toggle(
      'is-pulsing',
      t >= HINT_PHASES.touch[0] && t < HINT_PHASES.release[1],
    );
  }

  function play() {
    freeze();
    arrow.style.visibility = 'hidden';
    showMoment(0);  // the hand is still out of sight

    startTimer = setTimeout(() => {
      let startTime = null;
      function nextFrame(now) {
        startTime ??= now;
        const rounds = (now - startTime) / HINT_CYCLE_MS;
        if (rounds >= HINT_CYCLES) {
          joint.setAngle(joint.restDeg);
          showStill();
          return;
        }
        showMoment(rounds % 1);
        frameRequest = requestAnimationFrame(nextFrame);
      }
      frameRequest = requestAnimationFrame(nextFrame);
    }, HINT_START_DELAY_MS);
  }

  showStill();
  window.addEventListener('resize', place);  // e.g. the phone is rotated

  return {
    play,
    freeze,
    showStill,
    remove() {
      freeze();
      window.removeEventListener('resize', place);
      layer.remove();
    },
  };
}
