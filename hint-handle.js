/*
  hint-handle.js: drag hint, variant B, "Handle".

  The forearm looks like a control: a ring handle on the hand, and a dashed
  arc with arrowheads along the hand's whole path, from joint.minDeg to
  joint.maxDeg, like the track of a slider. The ring breathes a few times,
  then stays still.

  Reduced motion: the same handle and arc, without the breathing.
*/

'use strict';

const HANDLE_BREATHS = 3;

function createHandleHint({ layer, joint, reducedMotion }) {
  addArrowheadMarker(layer);
  hintShape(layer, 'path', 'hint-arc hint-arc--track', {
    d: jointArcPath(joint, joint.minDeg, joint.maxDeg),
    'marker-start': hintArrowheadUrl(),
    'marker-end': hintArrowheadUrl(),
  });

  const handle = hintShape(layer, 'g', 'hint-handle');
  const point = joint.grabPointAt(joint.getAngle());
  const ring = hintShape(handle, 'circle', 'hint-handle__ring', { cx: point.x, cy: point.y });
  hintShape(handle, 'circle', 'hint-handle__dot', { cx: point.x, cy: point.y });

  if (reducedMotion) return { stop() {} };

  const timer = setTimeout(() => {
    ring.style.animationIterationCount = HANDLE_BREATHS;
    handle.classList.add('is-breathing');
  }, HINT_START_DELAY_MS);

  return {
    stop() {
      clearTimeout(timer);
      handle.classList.remove('is-breathing');
    },
  };
}
