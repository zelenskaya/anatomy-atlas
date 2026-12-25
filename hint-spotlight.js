/*
  hint-spotlight.js: drag hint, variant C, "Spotlight + gesture hand".

  Focus, then mime the gesture. A light scrim dims the drawing, with a hole
  in the shape of the forearm (the spotlight). A hand icon presses on the
  hand and slides along the bending path, leaving a short trail, then lifts
  and fades. The arm itself doesn't move: the icon shows what the user does,
  not what happens. After a few loops the icon stays on the hand, with an
  arrow showing which way to drag.

  Reduced motion: that last, still picture straight away.
*/

'use strict';

const SPOTLIGHT_CYCLE_MS = 2200;
const SPOTLIGHT_CYCLES = 3;
const SPOTLIGHT_MASK_ID = 'hint-spotlight';

// Parts of one cycle, as fractions of SPOTLIGHT_CYCLE_MS: [start, end]
const SPOTLIGHT_PHASES = {
  appear: [0, 0.15],    // the hand icon fades in
  press: [0.15, 0.25],  // the press ring shows under the fingertip
  slide: [0.25, 0.75],  // the icon slides along the arc, leaving a trail
  lift: [0.75, 0.85],   // the press ring goes
  vanish: [0.85, 1],    // the icon and the trail fade out
};

// The hand icon: a pointing hand, index finger up, fingertip at (0, 0).
// SVG geometry, in SVG units: about 22 wide and 27 tall.
const GESTURE_HAND_PATH = [
  'M -3 3',
  'A 3 3 0 0 1 3 3',         // round fingertip
  'L 3 12',                  // right side of the index finger
  'A 2.5 2.5 0 0 1 8 12',    // knuckle of the middle finger
  'A 2.5 2.5 0 0 1 13 13',   // knuckles of the ring and little fingers
  'L 13 21',
  'Q 13 27 7 27',            // heel of the hand
  'L 1 27',
  'Q -3 27 -5 23',
  'L -9 16',                 // thumb
  'A 2 2 0 0 1 -5.6 14',     // thumb tip
  'L -3 17',
  'Z',                       // up the left side of the index finger
].join(' ');

function createSpotlightHint({ layer, joint, reducedMotion }) {
  // The scrim covers well past the viewBox: with "meet", the canvas can
  // show more than the viewBox on one side.
  const view = layer.ownerSVGElement.viewBox.baseVal;
  const cover = {
    x: view.x - view.width,
    y: view.y - view.height,
    width: view.width * 3,
    height: view.height * 3,
  };

  const defs = hintShape(layer, 'defs');
  const mask = hintShape(defs, 'mask', '', {
    id: SPOTLIGHT_MASK_ID,
    maskUnits: 'userSpaceOnUse',
    ...cover,
  });
  hintShape(mask, 'rect', 'hint-mask-visible', cover);
  const cutout = hintShape(mask, 'g', 'hint-mask-hidden');
  cutout.append(...joint.spotlightParts());
  hintShape(layer, 'rect', 'hint-scrim', { ...cover, mask: `url(#${SPOTLIGHT_MASK_ID})` });

  addArrowheadMarker(layer);
  const arrow = hintShape(layer, 'path', 'hint-arc', {
    d: jointArcPath(joint, joint.restDeg, joint.showDeg),
    'marker-end': hintArrowheadUrl(),
  });
  const trail = hintShape(layer, 'path', 'hint-trail');
  const gesture = hintShape(layer, 'g', 'hint-gesture');
  const press = hintShape(gesture, 'circle', 'hint-gesture__press', { cx: 0, cy: 0 });
  hintShape(gesture, 'path', 'hint-gesture__hand', { d: GESTURE_HAND_PATH });

  function placeGesture(angleDeg) {
    const point = joint.grabPointAt(angleDeg);
    gesture.setAttribute('transform', `translate(${point.x} ${point.y})`);
  }

  // The still picture: hand icon pressing on the hand, arrow showing the way.
  function showStill() {
    placeGesture(joint.restDeg);
    gesture.style.opacity = '';
    press.style.opacity = '';
    trail.style.opacity = '';
    trail.removeAttribute('d');
    arrow.style.visibility = '';
  }

  showStill();
  if (reducedMotion) return { stop() {} };

  // While moving: no arrow, the icon hidden until the first cycle starts
  arrow.style.visibility = 'hidden';
  gesture.style.opacity = 0;

  const stopLoop = playHintLoop({
    cycleMs: SPOTLIGHT_CYCLE_MS,
    cycles: SPOTLIGHT_CYCLES,
    frame(t) {
      const appear = progressBetween(t, ...SPOTLIGHT_PHASES.appear);
      const pressed = progressBetween(t, ...SPOTLIGHT_PHASES.press);
      const slide = easeInOut(progressBetween(t, ...SPOTLIGHT_PHASES.slide));
      const lift = progressBetween(t, ...SPOTLIGHT_PHASES.lift);
      const vanish = progressBetween(t, ...SPOTLIGHT_PHASES.vanish);

      const angle = joint.restDeg + (joint.showDeg - joint.restDeg) * slide;
      placeGesture(angle);
      gesture.style.opacity = appear * (1 - vanish);
      press.style.opacity = pressed * (1 - lift);
      trail.style.opacity = 1 - vanish;
      if (slide > 0) {
        trail.setAttribute('d', jointArcPath(joint, joint.restDeg, angle));
      } else {
        trail.removeAttribute('d');
      }
    },
    done: showStill,
  });

  return {
    stop() {
      stopLoop();
      showStill();
    },
  };
}
