/*
  hint.js: when to show a drag hint, and helpers the hint variants share.

  A drag hint teaches a new user that a joint can be dragged. It shows only
  while hasDraggedOnce() (elbow.js) is false. That signal is shared by the
  whole atlas, so someone who dragged the elbow gets no hint on a later page.

  This file knows nothing about the elbow. A page hands startDragHint():
  - zone: the SVG the user drags in (the drag zone made by makeDragZone)
  - joint: what a hint needs to know about the joint (the elbow's is
    ELBOW_HINT_JOINT in hint-switcher.js)
  - variant: a function that draws one kind of hint and returns { stop() }
    (createDemoHint, createHandleHint, createSpotlightHint)
  - reducedMotion: true = draw the static version
  - caption (optional): { element, text }. While the hint is on, the
    element shows `text`; after the first real drag its own text comes back.

  Uses SVG_NS, clamp() and hasDraggedOnce() from elbow.js; they move to a
  shared file together once there is a second page.
*/

'use strict';

/* ---------- Behavioural constants ---------- */

const HINT_START_DELAY_MS = 800;   // after load, wait this long before a hint starts moving
const HINT_ARROWHEAD_ID = 'hint-arrowhead';

/* ---------- Helpers for the variants ---------- */

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Adds an SVG element with a class and attributes to `parent`, and returns it.
function hintShape(parent, tag, className, attributes = {}) {
  const shape = document.createElementNS(SVG_NS, tag);
  if (className) shape.setAttribute('class', className);
  for (const [name, value] of Object.entries(attributes)) {
    shape.setAttribute(name, value);
  }
  parent.append(shape);
  return shape;
}

// How far `t` is between `start` and `end`, as 0..1 (0 before, 1 after).
function progressBetween(t, start, end) {
  return clamp((t - start) / (end - start), 0, 1);
}

// 0..1 → 0..1, starting and ending gently.
function easeInOut(t) {
  return (1 - Math.cos(Math.PI * t)) / 2;
}

// The SVG path of the arc a point on the joint travels along when the
// joint turns from fromDeg to toDeg. `pointAt(deg)` gives that point
// (default: the grab point). Growing angles turn anticlockwise on screen
// (as in makeDragZone), which is SVG's sweep-flag 0.
function jointArcPath(joint, fromDeg, toDeg, pointAt = joint.grabPointAt) {
  const start = pointAt(fromDeg);
  const end = pointAt(toDeg);
  const radius = Math.hypot(start.x - joint.pivot.x, start.y - joint.pivot.y);
  const largeArc = Math.abs(toDeg - fromDeg) > 180 ? 1 : 0;
  const sweep = toDeg > fromDeg ? 0 : 1;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} ${sweep} ${end.x} ${end.y}`;
}

// Adds the arrowhead marker to `layer`. Use it on a path with
// marker-start / marker-end = hintArrowheadUrl().
function addArrowheadMarker(layer) {
  const defs = hintShape(layer, 'defs');
  // SVG geometry: a triangle in a 10×10 box; markerWidth/Height are in
  // stroke widths, so the head grows with the arc's stroke.
  const marker = hintShape(defs, 'marker', '', {
    id: HINT_ARROWHEAD_ID,
    viewBox: '0 0 10 10',
    refX: 8,
    refY: 5,
    markerWidth: 4,
    markerHeight: 4,
    orient: 'auto-start-reverse',
  });
  hintShape(marker, 'path', 'hint-arrowhead', { d: 'M 0 0 L 10 5 L 0 10 Z' });
}

function hintArrowheadUrl() {
  return `url(#${HINT_ARROWHEAD_ID})`;
}

// Plays an animation `cycles` times, each `cycleMs` long, after
// HINT_START_DELAY_MS. frame(t) gets the progress through the current
// cycle (0..1); done() runs at the end. Returns a function that stops it.
function playHintLoop({ cycleMs, cycles, frame, done }) {
  let request = null;
  let startTime = null;

  function tick(now) {
    if (startTime === null) startTime = now;
    const elapsed = now - startTime;
    if (elapsed >= cycleMs * cycles) {
      request = null;
      done();
      return;
    }
    frame((elapsed % cycleMs) / cycleMs);
    request = requestAnimationFrame(tick);
  }

  const timer = setTimeout(() => {
    request = requestAnimationFrame(tick);
  }, HINT_START_DELAY_MS);

  return function stop() {
    clearTimeout(timer);
    if (request !== null) cancelAnimationFrame(request);
    request = null;
  };
}

/* ---------- When the hint shows ----------
   - On load: only if the user has never dragged (hasDraggedOnce()).
   - Pointer down on the drag zone: the hint steps aside (fades out) and
     stops moving, so it never competes with the user's own drag.
   - Pointer up: if that press was a real drag, hasDraggedOnce() is now
     true and the hint is removed for good. A tap without a drag brings
     the hint back, still.
   The drag zone's own pointerup listener (makeDragZone in elbow.js) is
   added before this one, so it has already saved "dragged once" when this
   one runs. */

function startDragHint({ zone, joint, variant, reducedMotion, caption = null }) {
  if (hasDraggedOnce()) return;

  // The page's own caption is read from the page, kept, and put back later
  const ownCaption = caption ? caption.element.textContent : null;
  if (caption) caption.element.textContent = caption.text;

  // Last child of the SVG, so the hint is drawn over the arm. Added after
  // the canvas fit has run, so it never changes the fit.
  const layer = hintShape(zone, 'g', 'hint-layer');
  const hint = variant({ layer, joint, reducedMotion });
  let removed = false;

  zone.addEventListener('pointerdown', () => {
    if (removed) return;
    layer.classList.add('is-away');
    hint.stop();
  });

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    zone.addEventListener(type, () => {
      if (removed) return;
      if (zone.classList.contains('is-dragging')) return;  // another finger is still dragging
      if (hasDraggedOnce()) {
        removed = true;
        layer.remove();  // already faded out (is-away) since pointer down
        if (caption) caption.element.textContent = ownCaption;
      } else {
        layer.classList.remove('is-away');
      }
    });
  }
}
