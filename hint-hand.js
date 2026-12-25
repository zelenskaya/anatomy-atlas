/*
  hint-hand.js: drag hint, variant D, "Hand demo".
  (Not to be confused with hint-handle.js, variant B.)

  An illustrated hand does the drag, so the user sees both the action and
  its result:
  1. The hand slides in from the lower right; its fingertip lands on the
     forearm, near the wrist (joint.touchPointAt).
  2. At contact, a yellow disc appears under the fingertip and a yellow
     ring pulses out from it.
  3. The hand bends the forearm to joint.showDeg and back; the disc stays
     under the fingertip, and the muscles change as the arm moves.
  4. The disc fades and the hand slides out.
  This plays HAND_DEMO_CYCLES times, then the hint settles into its still
  picture: the hand resting on the forearm, the disc under its fingertip,
  and a two-headed arrow along the bending path.

  Reduced motion: that still picture straight away.

  The hand and the disc keep the same size on screen (in px, from tokens),
  whatever the drawing's zoom: each time they are placed, their scale is
  worked out from the SVG's current screen scale.
*/

'use strict';

const HAND_DEMO_CAPTION = 'Drag to see how muscles work';

const HAND_DEMO_CYCLE_MS = 4000;
const HAND_DEMO_CYCLES = 2;
const HAND_ENTER_FROM_PX = { x: 80, y: 90 };  // where the hand comes from, from the touch point

// Parts of one cycle, as fractions of HAND_DEMO_CYCLE_MS: [start, end]
const HAND_DEMO_PHASES = {
  enter: [0, 0.15],      // the hand slides in and lands
  contact: [0.15, 0.22], // the yellow disc appears; the ring pulses
  drag: [0.22, 0.8],     // the hand bends the arm and brings it back
  release: [0.8, 0.86],  // the disc fades
  exit: [0.86, 1],       // the hand slides out
};

/* The hand illustration. SVG geometry in its own units, where 1 unit = 1
   screen px once placed: about 70 wide and HAND_ART_HEIGHT tall. Drawn
   upright (index finger pointing straight up, fingertip at (0, 0)), then
   tilted by HAND_TILT_DEG so the finger points up and to the left and the
   hand comes from the lower right. Seen from the back: the index finger
   straight, the other three fingers curled, the thumb on the left. */
const HAND_ART_HEIGHT = 100;
const HAND_TILT_DEG = -25;
const HAND_ART_OUTLINE = [
  'M -7 7',
  'A 7 7 0 0 1 7 7',          // index fingertip
  'L 7 40',                   // right side of the index finger
  'A 6 6 0 0 1 19 42',        // curled middle finger
  'A 6 6 0 0 1 30 46',        // curled ring finger
  'A 5.5 5.5 0 0 1 40 52',    // curled little finger
  'Q 44 66 40 80',            // outer edge of the hand
  'L 36 100',
  'L -14 100',                // cut at the wrist
  'L -17 74',
  'L -29 58',                 // outer edge of the thumb
  'A 5 5 0 0 1 -21 52',       // thumb tip
  'L -7 60',                  // inner edge of the thumb
  'Z',                        // up the left side of the index finger
].join(' ');
const HAND_ART_CREASES = [
  'M -4 20 L 4 20',           // index finger joints
  'M -4 32 L 4 32',
  'M 13 48 Q 15 54 12 58',    // folds of the curled fingers
  'M 24 51 Q 26 56 23 61',
  'M 35 56 Q 36 61 33 64',
  'M -19 62 Q -15 66 -14 72', // thumb fold
].join(' ');

function createHandDemoHint({ layer, joint, reducedMotion }) {
  const svg = layer.ownerSVGElement;
  const handHeightPx = parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--size-hint-hand-height'),
  );

  addArrowheadMarker(layer);
  const arrow = hintShape(layer, 'path', 'hint-arc', {
    d: jointArcPath(joint, joint.restDeg, joint.showDeg, joint.touchPointAt),
    'marker-start': hintArrowheadUrl(),
    'marker-end': hintArrowheadUrl(),
  });

  // The yellow disc and its ring, centred on (0, 0): moved to the touch point
  const contact = hintShape(layer, 'g', 'hint-contact');
  hintShape(contact, 'circle', 'hint-contact__ring', { cx: 0, cy: 0 });
  hintShape(contact, 'circle', 'hint-contact__disc', { cx: 0, cy: 0 });

  // The hand, over the disc: fingertip at (0, 0)
  const hand = hintShape(layer, 'g', 'hint-hand');
  hintShape(hand, 'path', 'hint-hand__sticker', { d: HAND_ART_OUTLINE });
  hintShape(hand, 'path', 'hint-hand__skin', { d: HAND_ART_OUTLINE });
  hintShape(hand, 'path', 'hint-hand__crease', { d: HAND_ART_CREASES });

  // SVG units per screen px, as the drawing is zoomed right now
  function unitsPerPx() {
    return 1 / svg.getScreenCTM().a;
  }

  // Puts the disc on the touch point at `angleDeg`, and the hand there too,
  // moved away by `away` (0 = touching, 1 = at HAND_ENTER_FROM_PX).
  function place(angleDeg, away = 0) {
    const point = joint.touchPointAt(angleDeg);
    const units = unitsPerPx();
    const handX = point.x + HAND_ENTER_FROM_PX.x * away * units;
    const handY = point.y + HAND_ENTER_FROM_PX.y * away * units;
    const handScale = handHeightPx / HAND_ART_HEIGHT * units;
    hand.setAttribute(
      'transform',
      `translate(${handX} ${handY}) scale(${handScale}) rotate(${HAND_TILT_DEG})`,
    );
    contact.setAttribute('transform', `translate(${point.x} ${point.y}) scale(${units})`);
  }

  function setPulsing(on) {
    contact.classList.toggle('is-pulsing', on);
  }

  let moving = false;

  // The still picture: hand resting on the forearm, disc, arrow.
  function showStill() {
    moving = false;
    setPulsing(false);
    place(joint.getAngle());
    hand.style.opacity = '';
    contact.style.opacity = '';
    arrow.style.visibility = '';
  }

  // The drawing can change size (rotating the phone): keep the hand's px size
  window.addEventListener('resize', () => {
    if (!moving) place(joint.getAngle());
  });

  showStill();
  if (reducedMotion) return { stop() {} };

  // While moving: no arrow, nothing shown until the first cycle starts
  moving = true;
  arrow.style.visibility = 'hidden';
  hand.style.opacity = 0;
  contact.style.opacity = 0;

  const stopLoop = playHintLoop({
    cycleMs: HAND_DEMO_CYCLE_MS,
    cycles: HAND_DEMO_CYCLES,
    frame(t) {
      const enter = easeInOut(progressBetween(t, ...HAND_DEMO_PHASES.enter));
      const contactIn = progressBetween(t, ...HAND_DEMO_PHASES.contact);
      const drag = progressBetween(t, ...HAND_DEMO_PHASES.drag);
      const release = progressBetween(t, ...HAND_DEMO_PHASES.release);
      const exit = easeInOut(progressBetween(t, ...HAND_DEMO_PHASES.exit));

      // rest → showDeg → rest, gently at both ends
      const bend = (1 - Math.cos(2 * Math.PI * drag)) / 2;
      const angle = joint.restDeg + (joint.showDeg - joint.restDeg) * bend;
      if (angle !== joint.getAngle()) joint.setAngle(angle);

      place(angle, (1 - enter) + exit);
      hand.style.opacity = enter * (1 - exit);
      contact.style.opacity = contactIn * (1 - release);
      // The ring pulses from the moment of contact until the hand lets go;
      // switching the class off between cycles restarts the pulse.
      setPulsing(t >= HAND_DEMO_PHASES.contact[0] && t < HAND_DEMO_PHASES.release[1]);
    },
    done() {
      joint.setAngle(joint.restDeg);
      showStill();
    },
  });

  return {
    stop() {
      stopLoop();
      showStill();
    },
  };
}
