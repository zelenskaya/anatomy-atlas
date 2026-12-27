# Elbow joint — high-level plan

## Context
The repo has only `CLAUDE.md` and `scope-elbow.md`. No code exists yet. We are building the first atlas page: a side view of the elbow where the user drags the forearm. The working muscle is highlighted, and a caption names it and explains what is happening. Stack: plain JS, an SVG animated with code, no build step, served with `python3 -m http.server 8000`.


**Conventions** We use anatomy (clinical) convention to measure and describe the elbow angle: straight arm = 0°. Bending increases the number up to about 145–150° at full flexion.

## Files (all new, at the repo root)
- `index.html`: the page with the inline SVG, a caption element, and a small (i) info icon that opens a popover with the gravity note.
- `tokens.css`: the only file that holds raw values. Primitives (`--red-600`, `--bone-100`, `--space-4`, …) and semantic tokens (`--color-biceps-active`, `--color-bone`, `--color-caption-text`, …).
- `styles.css`: layout and SVG styling, using semantic tokens only.
- `anatomy.js`: structure data. TA2 ID plus English TA name for each structure.
- `elbow.js`: drag, geometry, highlight and caption logic. Colours come from CSS classes only, never raw values in JS.

## Floor A (ship first, decided 2026-12-15, revised 2026-12-27)
Run only these steps; everything else in this plan waits.
- Before 2.3: fix the `anatomy.js` header comment (says `data-ta2`) and the derived values in `HAND` (Data rule).
- 2.3 Bones + hand → screenshot checkpoint (360×640, 390×844).
- 2.4–2.5 Biceps brachii (done 12-17).
- Agents: anatomy researcher + verifier, tested on the biceps (known answers + one planted wrong number).
- 2.4–2.5 for brachialis, brachioradialis, triceps brachii: path, tendon, belly width, each fact found by the researcher and checked by the verifier.
- 3 Drag: see step 3.
- 4 Every muscle follows the angle (path + belly width).
- 5 Bending + straightening: see scope-elbow.md "Floor A: Done when"; dead zone kept.
- Step 7 is already done (aria-live on the caption).
- Visual pass (≤2 sessions).
- Instead of step 8: check scope-elbow.md "Floor A: Done when", then deploy + README.


## Steps

1. **Skeleton + tokens.** Create the files and set up the two tiers in `tokens.css`. Mobile-first layout: the SVG fills the width, the caption sits under it, and the (i) icon sits next to the caption.
2. **Static side view.** Right arm seen from the side (lateral view), shoulder at the top-left, hand pointing right, forearm thumb up (radius on top, ulna below).
   - Humerus is fixed.
   - Forearm (ulna + radius) is one SVG group that rotates around the elbow pivot.
   - **Hand:** an outline of the hand with fingers (outline only, no fill), drawn thumb up, inside the forearm group. It moves and can be dragged with the forearm, but tapping it shows no name.
   - Muscles, each running from a fixed origin on the arm to an insertion that moves with the forearm:
     - **Biceps brachii:** front of the arm → radial tuberosity.
     - **Brachialis:** deep to the biceps, lower front of the humerus → ulnar tuberosity.
     - **Brachioradialis:** lateral supracondylar ridge of the humerus → lower end of the radius, just above the styloid process. It is clearly visible in a lateral view, running along the forearm.
     - **Triceps brachii:** back of the arm → olecranon.
   - **Starting state: resting position.**
    The page opens with the elbow at `REST_ANGLE_DEG = 70` flexion. That is the elbow's resting (loose-packed) position, where the joint is most relaxed ([Physiopedia: Functional Anatomy of the Elbow](https://physio-pedia.com/Functional_Anatomy_of_the_Elbow), [BYU-I Kinesiology, ch. 8](https://books.byui.edu/the_introduction_and_application_of_kinesiology_biomechanics_and_assessment/chapter_8)).
     - No muscle is highlighted.
     - Starting caption (draft): *"Elbow at rest. Drag the forearm to bend or straighten it."*
   - **Rules for the smaller steps:**
     - `rules-reviewer` runs after each smaller step, before reporting.
     - **Linking shapes to structures (applies to 2.3 and 2.4):** all the shapes of one structure sit in one `<g>` with a `data-structure` attribute, e.g. `<g class="muscle" data-structure="bicepsBrachii">` holding the biceps shape. The code finds a structure (highlight, step 5) and names a tapped shape (step 6) through the `data-structure` of its `<g>`. The hand's `<g>` has no `data-structure`, because it has no name.
     - **Drawing order, back to front (applies to 2.3 and 2.4).** SVG paints in document order, so later shapes sit on top.
       1. Humerus
       2. Forearm group: ulna, then radius (lateral view: the radius is nearer the viewer), then hand outline
       3. Brachialis (deepest muscle, lies on the humerus)
       4. Triceps brachii
       5. Biceps brachii (covers the brachialis)
       6. Brachioradialis (superficial on the lateral side of the forearm)
       - Muscles sit in one muscles `<g>` after the forearm group, so they are always drawn over the bones, also while the forearm rotates.
   - **Smaller steps (approved 2026-12-08):**
     - **2.1 Structure data:** the 7 structures in `anatomy.js`, each with TA2 ID and English TA name, looked up by TA2 ID. IDs that can't be confirmed get `// TODO verify`.
     - **Checkpoint:** After 2.1, stop; Anna checks all 7 IDs in TA2 Viewer before 2.2.
     - **2.2 Arm geometry:** key points at the top of `elbow.js`: elbow pivot, humerus ends, forearm length, each muscle's origin and insertion, and the hand outline (wrist, palm, fingers). *Changed in 2.3 (2026-12-16):* points and lengths are no longer typed in (except the muscle points, which stay as placeholders until 2.4). They are computed from measurements in `anatomy.js` (`BODY_MM`: ANSUR II men; `ESTIMATED_MM` / `ESTIMATED_RATIOS`: estimates logged in `estimates.md`; `ATTACHMENTS`: Arm26 muscle points as fractions of humerus length), turned into SVG units with `mm()`. The shoulder is the origin (0, 0).
     - **2.3 Bones + hand:** `index.html` holds only the groups: the humerus in its own `<g data-structure>`; ulna, radius (each in its own `<g data-structure>`) and the hand outline (`<g>` without `data-structure`) inside the forearm group. `elbow.js` builds the shapes inside these groups from the geometry (decided 2026-12-16: one source of truth, so changing a measurement moves the drawing), rotates the forearm group to `REST_ANGLE_DEG`, and sets the viewBox so the arm, at every angle, fills at most 95% of the canvas width or height (`--fraction-arm-max-canvas`). Bone and hand styling (flat colours, classes in `styles.css`, semantic tokens such as `--color-hand-outline`, `--stroke-hand-outline`) is done here, so the checkpoint shows the real look.
     - **Checkpoint:** stop and show screenshots of the drawing at 360×640 and 390×844, without muscles, so the bone structure can be checked. Continue only after approval.
     - **2.4 Muscles:** one function in `elbow.js` draws a muscle from origin to insertion as a simple tapered shape with a flat fill (see "Art style"), inside that muscle's `<g data-structure>`. Here it runs once, at the resting angle; step 4 reuses it every frame.
     - **2.5 Muscle styling:** classes in `styles.css` for muscles (flat fill + outline), semantic tokens only.
     - **2.6 Check:** run the local server and look at the drawing at 360×640 and 390×844.
3. **Drag the forearm.**
   - The whole canvas is the grab area.
   - Pointer events (`pointerdown/move/up`) plus `setPointerCapture` and `pointercancel`. `pointerup` and `pointercancel` both end the drag.
   - `touch-action: none` on the SVG stops page scrolling.
   - Angle = `atan2` from the elbow pivot to the pointer. On press(tap or a mouse click) remember the finger's angle and the arm's angle. On move measure the finger's angle again. The change is now minus press. If the change is more than 180°, subtract 360°. If the change is less than -180°, add 360°. New arm angle = arm's angle at press + that change. Clamp the result to 0-145°.
   - The arm turns by how much the finger's angle has changed, so it never jumps to the finger on press.
   - **Changed in step 3 (2026-12-18), approved:** the change is added up move by move, not measured from the press. On each move, only the step since the last move is taken, wrapped to -180°..180°, and added to a running total. New arm angle = arm's angle at press + that total, clamped to 0–145°. Reason: measured from the press, the change flips sign once the finger passes 180° from where it pressed, and the arm would jump from 145° to 0°.
   - There is a 20 screen px radius ignored circle at the pivot, so tiny wobbles do nothing. Drag does not work there, until a pointer moves out of that zone. I will tune that circle later. 
     - **Changed in step 3 (2026-12-18), approved:** inside the circle the arm stands still, both when the press starts there and when the finger passes through it mid-drag. When the pointer leaves the circle, the drag starts afresh from the arm's current angle (new "finger angle + arm angle"), so there is no jump.
   - We will need to track if user has ever dragged anything, in order to show hints on how drag works. There must be one "has dragged once" signal for the whole atlas, remembered across sections.
   - Drag code should not be tied to the forearm only, so other joints can get their own drag zones later. We are not building other zones yet.
   - Every atlas page must stay one screen tall. The reason: the whole canvas blocks scrolling (`touch-action: none`), so a page taller than the screen could not be scrolled on a phone.
4. **Muscles follow the angle.**
   - Each muscle path is redrawn every frame from its origin to its insertion, which moves with the forearm.
   - The belly gets thicker as the muscle shortens and thinner as it lengthens, so the change in length is visible.
5. **Highlight + narration.** The direction of each angle change decides which muscles are working:
   - **Bending (flexion):** biceps brachii, brachialis and brachioradialis all get the active class and shorten. Each has its own colour so the user can tell all three apart: `--color-biceps-active`, `--color-brachialis-active`, `--color-brachioradialis-active`. Triceps brachii lengthens. Caption: *"Brachialis, biceps brachii and brachioradialis contract, bending the elbow. Triceps brachii lengthens."*
   - **Straightening (extension):** triceps brachii gets the active class and shortens; the three flexors lengthen. Caption: *"Triceps brachii contracts, straightening the elbow. Brachialis, biceps brachii and brachioradialis lengthen."*
   - Captions are kept short enough to fit the caption bar in 4 lines at 360px wide. Full TA names are always kept.
   - The three flexors are always listed in the same order: brachialis, biceps brachii, brachioradialis. Brachialis comes first because it is the main flexor.
   - **Range:** 0° (straight) to 145° (fully bent).
   - **No flicker (dead zone).** The forearm always follows the finger exactly. Only the bending/straightening decision is filtered:
     - We keep a turning-point angle: the furthest angle reached in the current direction.
     - The direction flips only once the angle has moved more than `DIRECTION_THRESHOLD_DEG` (start with 3°, tune on a real phone) back past that turning point.
     - A trembling finger within that band changes nothing; the current highlight and caption stay.
     - At the start of a drag, no highlight appears until the forearm has moved more than the threshold.
     - Every direction decision uses the **clamped** angle, the one the user sees, never the raw finger angle.
       - If the finger overshoots 145° (or 0°), the turning point stays at the limit.
       - When the finger comes back, the arm only starts moving once the finger re-enters the range. The direction flips after the arm has visibly moved the threshold away from the limit.
       - The highlight never changes while the arm is standing still.
6. **Tap/click for names.** Tapping the humerus, ulna, radius, biceps brachii, brachialis, brachioradialis or triceps brachii shows its TA name in the caption: the code goes from the tapped shape up to its `<g data-structure>` and looks the name up in `anatomy.js`. A forearm tap is told apart from a drag by a small movement threshold (about 5px). Tapping the hand shows no name, and the caption stays as it is.
7. **Caption accessibility.** The caption element gets `aria-live="polite"` and `aria-atomic="true"`. Screen readers then read each new caption in full once they finish speaking, without interrupting. Because of the dead zone, the caption only changes on a real direction change, so a screen reader isn't flooded with updates during a drag.
8. **Check against "Done when".** Go through every item in scope-elbow.md on desktop and in mobile emulation.

## Your decisions (from plan review)
- **Who writes code:** Claude writes the code for every step, and you review it. After each step: a short summary, then stop and wait for your approval.
- **After release:** the caption and the highlight stay as they are until the next drag or tap.
- **Starting state:** resting position (step 2).
- **Caption is an `aria-live="polite"` region** (step 7).
- **One screen on mobile:** the image and the caption together fit one phone screen with no scrolling. The page is a full-height (`100dvh`) column. The SVG scales into the space left after the caption, using `viewBox` + `preserveAspectRatio`. The caption area has a fixed height, so the layout doesn't jump when the text changes.
- **TA2 IDs:** I'll look up every ID I can (humerus, ulna, radius, biceps brachii, brachialis, brachioradialis, triceps brachii). Any ID I can't confirm gets a `// TODO verify` **code comment** in `anatomy.js`. IDs and TODOs never show up in the UI; captions show only the English TA name.
- **Bone names are shown:** humerus, ulna and radius can each be tapped. The whole forearm (ulna + radius) is still the drag area, and a tap on it names the bone under the finger.
- **Brachialis is included:** it lies deep to the biceps, on the front of the lower humerus, and inserts on the ulna (ulnar tuberosity). It shortens when the elbow bends and can be tapped.
- **Brachioradialis is included,** with a third flexor colour. It shortens when the elbow bends and can be tapped.
- **Forearm is drawn thumb up (mid-position),** halfway between palm up and palm down.
  - All three flexors are genuinely active in this position.
  - It's the classic lateral view: radius on top, ulna below, both clearly visible.
- **Flicker fix:** a dead zone (hysteresis) on the direction decision (step 5), measured on the clamped angle.
- **Behavioural constants may be raw values in JS** (now also a rule in CLAUDE.md). Numbers that control behaviour, not appearance, live as named constants at the top of `elbow.js`, not in `tokens.css`. Examples: `DIRECTION_THRESHOLD_DEG = 3`, `TAP_MOVE_THRESHOLD_PX = 5`, `MIN_ANGLE_DEG = 0`, `MAX_ANGLE_DEG = 145`. Anything visual (colours, sizes, spacing, fonts) still goes through tokens.
- **Art style (step 2, changed 2026-12-08): flat colours and simple tapered shapes.**
  - Bones: recognisable outlines (humeral head, shaft, condyles; olecranon; radial head), one flat fill each, no gradients.
  - Muscles: a simple tapered shape, wide in the middle and narrow at both ends, one flat fill. No fibre lines, no separate tendons, no gradients.
  - Clean enough to read at phone size.
  - The earlier, more detailed style (gradient shading, fibre lines, paler tendons) is set aside, not planned for now.
- **Gravity is not modelled (version 1).** A small (i) icon next to the caption opens a popover that explains the simplification.
  - **How it works:** a popover that opens on tap or click, not a hover tooltip, because hover doesn't exist on touch screens.
    - It's built with the native HTML Popover API: a `<button popovertarget="gravity-note">` plus a `<div id="gravity-note" popover>`.
    - Opening and closing need no JS. Tapping outside the popover or pressing Esc closes it, and tapping (i) again closes it too.
  - **Browser support:** 93.96% of users worldwide can see it ([caniuse, StatCounter Nov 2026](https://caniuse.com/mdn-html_global_attributes_popover)). For the other ~6%, one line of JS in `elbow.js` checks `HTMLElement.prototype.hasOwnProperty('popover')` and hides the (i) icon if popover isn't supported. They lose only the gravity note.
    - On iOS 17.0–18.2, tapping outside the popover doesn't close it; that bug was fixed in Safari 18.3 ([web.dev](https://web.dev/blog/popover-baseline)). Users there can still close it by tapping (i) again.
  - **Accessibility:** the button gets `aria-label="About gravity"`, and its tap area is at least 44×44px even though the icon itself looks small.
  - **Placement:** outside the SVG, so the icon never conflicts with dragging the forearm. The popover opens above the caption and fits within the phone screen.
  - **Styling:** semantic tokens only, e.g. `--color-info-icon`, `--color-popover-bg`, `--color-popover-text`, `--font-size-popover`.
  - **Draft text:** *"Simplified model: the arm moves without load or gravity. In real life, when you lower your forearm slowly, the elbow flexors (brachialis, biceps brachii and brachioradialis) do the work while lengthening, and the triceps brachii stays mostly quiet."*
  - **SVG coordinates** SVG geometry is implemented via raw values: points and length inside the viewBox.

## Mechanics check against sources
- **Brachialis is the main elbow flexor, and it is a pure flexor.** It runs from the distal front of the humerus to the ulnar tuberosity and does not rotate the forearm. [StatPearls: Brachialis](https://www.ncbi.nlm.nih.gov/books/NBK551630/), [Physiopedia: Brachialis](https://www.physio-pedia.com/Brachialis), [Kenhub](https://kenhub.com/en/library/anatomy/brachialis-muscle). Because the ulna doesn't move during supination/pronation, brachialis works whatever the forearm position. [Osmosis](https://www.osmosis.org/answers/brachialis)
  → So it is highlighted whenever the elbow bends, and it is named first.
- **Biceps brachii both flexes the elbow and supinates the forearm.** It flexes most strongly when the forearm is supinated (palm up). [Physiopedia: Brachialis](https://www.physio-pedia.com:443/Brachialis)
- **Brachioradialis is primarily an elbow flexor.** It runs from the upper two-thirds of the lateral supracondylar ridge of the humerus to the lateral lower end of the radius, just above the styloid process. [StatPearls: Brachioradialis](https://ncbi.nlm.nih.gov/books/NBK526110), [Radiopaedia](https://radiopaedia.org/articles/23711), [Loyola dissector](https://www.meddean.luc.edu/lumen/meded/grossanatomy/dissector/muscles/brds.htm). It is strongest when the forearm is in mid-position, thumb up (neither palm up nor palm down). [Wikipedia: Brachioradialis](https://en.wikipedia.org/wiki/Brachioradialis), [Elsevier](https://www.elsevier.com/resources/anatomy/muscular-system/muscles-of-upper-limb/brachioradialis-muscle/23633)
  → That's why the forearm is drawn thumb up (see "Your decisions"). Biceps is still an active flexor in this position, just not at its strongest.
- **Triceps brachii is the main elbow extensor.** Anconeus helps a little, and the triceps makes up for it when anconeus is blocked. [Physiopedia: Triceps brachii](https://www.physio-pedia.com/Triceps_brachii), [Wikipedia: Triceps](https://wikipedia.com/wiki/Triceps)
  → Highlighting only the triceps when straightening is correct for our scope. Anconeus is left out.
- **Range of motion:** normal flexion is about 0°–140/150° ([JBJS Classics, Morrey 1981](https://orthobuzz.jbjs.org/2016/10/26/jbjs-classics-biomechanics-of-the-normal-elbow/), [ISAKOS](https://isakos.com/assets/newsletter/2018-Volume-2-Interactive/files/basic-html/page20.html)). Everyday tasks use about 30°–130° ([Morrey 1981](https://orthobuzz.jbjs.org/2016/10/26/jbjs-classics-biomechanics-of-the-normal-elbow/)).
  → 0°–145° is within the normal range.
- **Gravity:** when the forearm is lowered slowly *with* gravity, the elbow straightens, but the flexors are the ones working (lengthening under control), not the triceps. Clinicians warn that gravity "can give the illusion of active elbow extension" ([StatPearls NBK536996](https://www.ncbi.nlm.nih.gov/books/NBK536996/), [Physiopedia: triceps rupture rehab](https://www.physio-pedia.com/Rupture_of_the_Triceps_Brachii_muscle)). The scope's rules (straightening → triceps works) are correct for **active extension**, e.g. pushing.
  → Captions describe active movement ("contracts … straightening the elbow"). Gravity is explained in the (i) popover (see "Your decisions").

## Doubts — please check
- **Brachioradialis and the grab area.** Most of its belly lies over the forearm. My decision: a drag that starts on it moves the forearm (it's inside the grab area), and a tap on it shows its name.
- **Three flexor colours** must be easy to tell apart, including for colour-blind users. I'll pick hues that also differ in lightness, not just in hue, and show them for your review in step 1.

- **Resting position:** the clinical 70° is confirmed. The clinical position also includes about 10° of supination, which our thumb-up forearm only roughly matches. I'm ignoring that difference.
- **Starting caption text** is my draft.
- **Accessibility gap:** dragging works with mouse and touch only, not with the keyboard. That's outside the current scope, but worth a later step.

## Verification
- Run `python3 -m http.server 8000` and open http://localhost:8000.
- **On load:** the elbow is at about 70°, no muscle is highlighted, and the starting caption is shown.
- **Screen reader** (VoiceOver: Cmd+F5 on Mac): tap a muscle, and its name is announced. Bend the forearm, and the bending caption is announced once, not repeatedly.
- Desktop, drag with the mouse:
  - **Bending:** biceps brachii, brachialis and brachioradialis are highlighted, each in its own clearly different colour, and shorten (they get thicker). Triceps brachii lengthens. The caption names all three flexors.
  - **Straightening:** triceps brachii is highlighted and shortens. The three flexors lengthen. The caption names triceps brachii.
  - The angle stops at 0° and at 145°.
  - After you let go, the caption and the highlight stay until the next drag or tap.
  - **No flicker:** hold the forearm still and wiggle the pointer a little back and forth. The highlight and caption must not flip. A clear reversal (more than the threshold) does switch them.
  - **Overshoot:** bend to 145° and keep moving the pointer well past it, then come back.
    - While the arm stands at 145°, the flexors stay highlighted.
    - The triceps lights up only after the arm has visibly moved about 3° away from 145°.
    - The same happens at 0°, with the directions swapped.
  - **Swing behind the elbow:** move the pointer far round behind the elbow. The arm must not jump from one limit to the other.
- Desktop, click each of the 7 parts (humerus, ulna, radius, biceps brachii, brachialis, brachioradialis, triceps brachii): the caption shows its English TA name. No IDs or TODO text appear anywhere on the page. Clicking the hand changes nothing; dragging from the hand moves the forearm.
- Mobile: use Chrome DevTools device mode, plus a real phone if you can. Dragging with touch does not scroll the page. The image and caption fit on one screen with no scrolling, checked at about 360×640 and 390×844. Check the no-flicker test with a real finger too.
- Info popover:
  - Tapping or clicking (i) opens the gravity note, and the open popover fits on screen at both sizes.
  - Tapping outside it or pressing Esc closes it.
  - Dragging the forearm still works while the popover is closed.
  - Hiding the icon when popover is missing: temporarily flip the support check in `elbow.js` to `false` and reload. The (i) icon should be hidden. Then revert the change.
