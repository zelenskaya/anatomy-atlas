/*
  elbow.js: drag, geometry, highlight and caption logic for the elbow page.

  For now: the behavioural constants, and hiding the (i) icon in browsers
  without popover support. Drawing, dragging and captions come in later steps.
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

/* ---------- (i) icon: hide it where popover isn't supported ----------
   About 6% of browsers can't open the gravity note. Hiding the icon there
   means nobody sees an icon that does nothing. */

const supportsPopover = HTMLElement.prototype.hasOwnProperty('popover');

if (!supportsPopover) {
  document.getElementById('info-button').hidden = true;
}
