/*
  hint-demo.js: drag hint, variant A, "Demo".

  The arm shows what dragging does: a touch dot sits on the hand, and the
  forearm bends by itself to joint.showDeg and back, with the muscles
  changing as it moves. Then the arm rests and the dot pulses a few times.
  A touch stops the demo at once; the drag carries on from wherever the arm is.

  Reduced motion: nothing moves. A dashed copy of the forearm and muscles at
  joint.showDeg, a two-headed arrow between the two hand positions, and the dot.
*/

'use strict';

const DEMO_CYCLE_MS = 1800;  // one bend and back
const DEMO_CYCLES = 2;
const DEMO_PULSES = 3;       // pulses of the touch dot once the demo ends

function createDemoHint({ layer, joint, reducedMotion }) {
  if (reducedMotion) {
    const ghost = hintShape(layer, 'g', 'hint-ghost');
    ghost.append(...joint.ghostAt(joint.showDeg));
    addArrowheadMarker(layer);
    hintShape(layer, 'path', 'hint-arc', {
      d: jointArcPath(joint, joint.restDeg, joint.showDeg),
      'marker-start': hintArrowheadUrl(),
      'marker-end': hintArrowheadUrl(),
    });
  }

  // The touch dot: where a finger would hold the hand
  const touch = hintShape(layer, 'g', 'hint-touch');
  const ring = hintShape(touch, 'circle', 'hint-touch__ring');
  const dot = hintShape(touch, 'circle', 'hint-touch__dot');

  function placeTouch(angleDeg) {
    const point = joint.grabPointAt(angleDeg);
    for (const circle of [ring, dot]) {
      circle.setAttribute('cx', point.x);
      circle.setAttribute('cy', point.y);
    }
  }
  placeTouch(joint.getAngle());

  if (reducedMotion) return { stop() {} };

  function pulse() {
    ring.style.animationIterationCount = DEMO_PULSES;
    touch.classList.add('is-pulsing');
  }

  const stopDemo = playHintLoop({
    cycleMs: DEMO_CYCLE_MS,
    cycles: DEMO_CYCLES,
    // rest → showDeg → rest, gently at both ends
    frame(t) {
      const bend = (1 - Math.cos(2 * Math.PI * t)) / 2;
      const angle = joint.restDeg + (joint.showDeg - joint.restDeg) * bend;
      joint.setAngle(angle);
      placeTouch(angle);
    },
    done() {
      joint.setAngle(joint.restDeg);
      placeTouch(joint.restDeg);
      pulse();
    },
  });

  return {
    stop() {
      stopDemo();
      touch.classList.remove('is-pulsing');
      placeTouch(joint.getAngle());
    },
  };
}
