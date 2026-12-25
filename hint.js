/*
  hint.js: decides when the drag hint shows.

  The hint teaches new users that they can drag. It shows only until the
  user has dragged once, anywhere in the atlas: hasDraggedOnce() in elbow.js.

  This file knows nothing about the elbow. Each page calls startDragHint()
  once, for its main zone. The hint has no text of its own: the page's
  caption stays on screen next to it.

  Uses addShape() and hasDraggedOnce() from elbow.js, and createHandHint()
  from hint-hand.js.
*/

'use strict';

// Shows the drag hint on a page, if the user still needs it.
// - zone: the SVG the user drags in (the element given to makeDragZone)
// - joint: the joint the hint moves (see the top of hint-hand.js)
// Call it after the drawing has been fitted to the canvas, so the hint is
// not measured as part of the drawing.
function startDragHint({ zone, joint }) {
  if (hasDraggedOnce()) return;

  // Added last, so the hint is drawn over everything else
  const layer = addShape(zone, 'g', { class: 'hint-layer' });
  const hint = createHandHint({ layer, joint });

  // With reduced motion, the still picture is the whole hint
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) hint.play();

  // makeDragZone marks the zone with is-dragging while the user presses or
  // drags, and takes the mark off however that ends: the finger lifts, a
  // call comes in, the phone locks, the user switches tabs. Watching that
  // mark covers them all.
  const observer = new MutationObserver(() => {
    if (zone.classList.contains('is-dragging')) {
      // The user takes over: stop at once and fade out
      hint.freeze();
      layer.classList.add('is-away');
    } else if (hasDraggedOnce()) {
      // They know how to drag now: gone for good
      observer.disconnect();
      hint.remove();
    } else {
      // Only a tap, or nothing moved: they may still need the hint
      hint.showStill();
      layer.classList.remove('is-away');
    }
  });
  observer.observe(zone, { attributeFilter: ['class'] });
}
