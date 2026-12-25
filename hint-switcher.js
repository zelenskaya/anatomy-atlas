/*
  hint-switcher.js: EXPLORATION ONLY. Delete it when a hint variant is picked;
  the elbow's joint description and the startDragHint() call then move to
  elbow.js.

  1. The elbow, described for the hints (ELBOW_HINT_JOINT).
  2. Picks the variant from the address and starts it:
     ?hint=a|b|d|off   which variant (default: d)
     &static=1         force the reduced-motion version
     &bar=0            hide the switcher bar (for clean screenshots)
  3. Builds the switcher bar: A · B · D · Off · Static · Reset.
*/

'use strict';

/* ---------- 1. The elbow, for the hints ---------- */

const HINT_SHOW_ANGLE_DEG = 120;  // how far the hints bend the elbow (A, D)

// Middle of the palm, with the elbow straight: where a finger would grab the hand.
const PALM_CENTRE = {
  x: WRIST.x,
  y: (WRIST.y + HAND.knuckles.y) / 2,
};

// On the forearm, near the wrist, with the elbow straight: where the hand
// in variant D touches. HINT_TOUCH_FRACTION of the way from elbow to wrist.
const HINT_TOUCH_FRACTION = 0.85;
const FOREARM_TOUCH_POINT = {
  x: ELBOW_PIVOT.x,
  y: ELBOW_PIVOT.y + FOREARM_LENGTH * HINT_TOUCH_FRACTION,
};

// A copy of one of the drawing's groups, for a hint to draw with. Its id
// and data-structure attributes are removed, so each stays unique.
function copyForHint(id) {
  const copy = document.getElementById(id).cloneNode(true);
  copy.removeAttribute('id');
  copy.querySelectorAll('[data-structure]')
    .forEach((element) => element.removeAttribute('data-structure'));
  return copy;
}

const ELBOW_HINT_JOINT = {
  pivot: ELBOW_PIVOT,
  restDeg: REST_ANGLE_DEG,
  minDeg: MIN_ANGLE_DEG,
  maxDeg: MAX_ANGLE_DEG,
  showDeg: HINT_SHOW_ANGLE_DEG,
  getAngle: () => elbowAngleDeg,
  setAngle: setElbowAngle,
  grabPointAt: (angleDeg) => turnAroundElbow(PALM_CENTRE, angleDeg),
  touchPointAt: (angleDeg) => turnAroundElbow(FOREARM_TOUCH_POINT, angleDeg),
  // Copies of the forearm and the muscles as they look at `angleDeg`:
  // the arm is posed there for a moment, copied, and posed back.
  ghostAt(angleDeg) {
    poseArm(angleDeg);
    const parts = [copyForHint('forearm'), copyForHint('muscles')];
    poseArm(elbowAngleDeg);
    return parts;
  },
  // What the spotlight shows: the forearm as it is now.
  spotlightParts: () => [copyForHint('forearm')],
};

/* ---------- 2. Pick the variant and start it ---------- */

const HINT_VARIANTS = {
  a: { label: 'A', create: createDemoHint },
  b: { label: 'B', create: createHandleHint },
  d: { label: 'D', create: createHandDemoHint, caption: HAND_DEMO_CAPTION },
  off: { label: 'Off', create: null },
};

const switcherParams = new URLSearchParams(location.search);
const chosenHint = Object.hasOwn(HINT_VARIANTS, switcherParams.get('hint') ?? '')
  ? switcherParams.get('hint')
  : 'd';
const forceStatic = switcherParams.get('static') === '1';

if (HINT_VARIANTS[chosenHint].create) {
  startDragHint({
    zone: document.getElementById('elbow'),
    joint: ELBOW_HINT_JOINT,
    variant: HINT_VARIANTS[chosenHint].create,
    reducedMotion: forceStatic || prefersReducedMotion(),
    caption: HINT_VARIANTS[chosenHint].caption
      ? { element: document.getElementById('caption'), text: HINT_VARIANTS[chosenHint].caption }
      : null,
  });
}

/* ---------- 3. The switcher bar ---------- */

// This page's address with some settings changed (null removes one).
function switcherUrl(changes) {
  const next = new URLSearchParams(switcherParams);
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) next.delete(name);
    else next.set(name, value);
  }
  return `?${next}`;
}

function addSwitcherLink(bar, label, href, isCurrent) {
  const link = document.createElement('a');
  link.className = 'hint-switcher__item';
  link.href = href;
  link.textContent = label;
  if (isCurrent) link.setAttribute('aria-current', 'true');
  bar.append(link);
}

const switcherBar = document.getElementById('hint-switcher');

if (switcherParams.get('bar') !== '0') {
  for (const [key, { label }] of Object.entries(HINT_VARIANTS)) {
    addSwitcherLink(switcherBar, label, switcherUrl({ hint: key }), key === chosenHint);
  }
  addSwitcherLink(switcherBar, 'Static', switcherUrl({ static: forceStatic ? null : '1' }), forceStatic);

  // Reset: forget "has dragged once", so the hint shows again
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'hint-switcher__item';
  reset.textContent = 'Reset';
  reset.addEventListener('click', () => {
    try {
      localStorage.removeItem(HAS_DRAGGED_ONCE_KEY);
    } catch {
      // storage blocked: nothing to forget
    }
    location.reload();
  });
  switcherBar.append(reset);
  switcherBar.hidden = false;
}
