## What we build
Build a mobile-first web app in English. It is an interactive anatomy atlas. 

## How this works
User drags pieces of body to see how muscles and joints work together. As users interact with the image: tap/click or drag, captions appear. 

## How this is implemented
- **Technology** This is done via SVG animated with code. 
- **Data** Never write names, IDs or any other data twice. For each ID or any other variable there must be a single source of truth. Example: TA2 IDs and names live only in `STRUCTURES` in anatomy.js; other files read them from there. A comment may restate a formula to explain it. It is fine to have duplicate data for names of anatomical structure in the comments.
- **Styling** Use two tiers for styling. Never use raw values for semantic tier, always values from primitive tier. One file, tokens.css, defines the primitives and the semantic tokens. All other CSS and JavaScript code should use semantic tokens, and never use raw values or primitive tokens.
    - Use primitive tier for raw values: `--red-600`
    - Use semantic tier for a role, pointing to a primitive: `--color-muscle-active`
    - Exceptions:
    1. Behavioural constants (thresholds, angle limits, timings) may be raw values, as named constants in JS, e.g. `DIRECTION_THRESHOLD_DEG = 3`. 
    2. SVG geometry can be raw values: points and lengths inside the viewBox.
    3. Proportions: if we need to describe how sizes of elements inside the viewBox relate to each other, we can use raw values. Example: an arrowhead is 4 times as big as its line is wide (markerWidth: 4).
    Visual values (colours, sizes, spacing, fonts) always use tokens.
- **Naming** For naming, use Terminologia Anatomica(TA). Each structure has its TA2 ID and its English TA name. Example: `{ ta2: 2464, name: 'biceps brachii' }`
- **h1 Titles** Each page has an h1 title, and it names the main zone. Example: `Elbow joint`.
- **Duplicated names in both `<h1>` and `<title>`** It is fine for the h1 and title elements to have same names.
- **Resources on anatomy** Source links live in two files:
    1. anatomy.js: Arm26 and ANSUR II, next to the data they feed.
    2. estimates.md: Murayama 2020 and the other papers, one per estimate.
    Look for sources there, never search the disk; a new source gets its link in one of these files.
- **Population** If possible, we use anatomy proportions from population that participated in the second Anthropometric Survey of US Army Personnel (ANSUR II): US Army soldiers measured in 2010-12. That study does not show anything inside the body: muscles, tendons and more. For these, we use Arm26 (a free example model that ships with OpenSim, an open-source program from Stanford for simulating how muscles move bones) and the papers in `estimates.md`. When two sources answer the same question about anything inside the body differently, Arm26 wins over the papers. We prefer the reference population: ANSUR II men. If it doesn't have the data, use the closest group: adult men, similar age. Always name the sample a number comes from (who, how many, where). Scale lengths to ANSUR II where possible.
-  **Unclear results of research** If a researcher found several possible results for a measurement, and there is no evidence which of these to select, researcher reports every result with its source, and computes halfway between the lowest and highest result. The verifier checks what can be checked: are the lowest and highest values quoted correctly, do they pass the population rule, is the middle computed right. The chosen value is logged in `estimates.md` as an estimate, with the full range and an E-number.
- **Purpose over precision** The atlas shows how muscles and joints work. Exact sizes are welcome but never block the work: muscle size varies a lot between people, with build and training.
    - Can block: facts that decide how a muscle works: origin, insertion, path, and which joint it crosses. If one is missing or wrong, follow the rules in "Main session only". The path includes the source's curves and wraps, and they get drawn. If a straight-line shortcut is a better solution, check if there already is an item for that in `estimates.md`. If a E-number exist report it. Then pause and wait for my approval.
    - Non-blockers: size and shape: belly width, outline, where the belly is thickest. For these, the researcher goes down this list and stops at the first step that works:
        1. A source for exactly this muscle or head.
        2. A source for the whole muscle. If only one head is drawn, it gets the whole width (as for the biceps, E13). If several heads are drawn: start from each head's own width where a source gives one, otherwise give the heads equal widths. Then multiply every head's width by one shared factor, chosen so that at the spot where the whole muscle was measured, the drawn heads together are as thick as the whole muscle. Log the factor as an estimate in `estimates.md`.
        3. A source from the closest population or another elbow angle, converted to ours.
        4. An estimate, with its reasoning written down.
      Steps 2–4 are logged in `estimates.md` with an E-number. Such an entry counts as an accepted estimate, so there is no pause for it.
    - Shape: if no source shows a muscle's outline in side view, use the spindle shape described in E15 and add the muscle to E15 in `estimates.md`.
    - Stop rule: don't search further or loop again for differences smaller than the natural variation between people (about 15%). When there are several results and no evidence which is right, use "Unclear results of research".
    - When to pause: only when a fact that can block is missing or wrong, or when the result visibly breaks the movement (for example, a muscle gets shorter when it should get longer, or when a muscles gets or looks attached to the wrong spot). Before starting work on any drawing of any muscle or any other anatomical item, work out the item's shape from the numbers, and run the checks from this list that could apply: end of muscle touches the bone, no outline runs through a bone, muscle is on the correct side of the joint,  length of muscle moves the correct way at every degree. A failed check means pause and report. Check results go into every proof. A muscle may be painted over a bone when in the body it lies closer to the viewer than that bone. Its path must never pass through the bone in the 3D model. To check this, use the source model's 3D points before flattening. Where a path crosses a joint, it must stay at least as far from the joint's axis as the bone end is wide (a sourced number, logged like any other). Where a muscle bends around a helper shape in its source, it must also stay ourside that shape, and only its own.


## Stack limits
Plain JS, because I need to understand it. No build step. If you need to install an npm package, ask first.

## Run locally
To run the app, use `python3 -m http.server 8000`. Then open http://localhost:8000.

## How I work with Claude
- Before you start writing code, create a high level plan of the work to be done.
- After we iterate until I approve it, split each step into smaller planning steps. Write code only after I approve the plan.
- For each step, we agree on who writes code, first.
- After each step, write short summary of what you have done, then stop and wait until I approve.
- Do not touch code unrelated to the step.
- Flag doubts and your decisions: name anything you guessed; or are unsure about; or where you made a decision yourself.
- Git: I create and switch branches myself. Commit only when I ask, on the current branch. Never create branches, merge, or push.
- While a sessin runs, I don't interact with you in this active session. Do not talk to me during the running session. While working, don't narrate your steps. When you finish, give one report with everything in it: the conclusion first, then all the details and evidence, then the decisions at the very end, as numbered questions that each make sense on their own.

## Main session only:
- Every time you are building or redrawing shapes of anatomy structure, you should run the researcher agent. Do not pass to researcher or verifier any numbers you concluded or found elsewhere.
- Never invent any measurements. Always get measurements from the researcher.
- Never do your own research.
- Every time you receive a report from a researcher, call verifier.
- After the verifier reports:
    1. If a verifier found at least one item that researcher got wrong, call researcher again and point what verifier claims as wrong. Even if it's a flawed argument that got no number wrong. Even if it's a number that is not used anywhere. Leave out what the verifier thinks the values should be. If a verifier found a place where researcher can find useful information, or any sources of facts that may be useful, pass this to researcher: names and links only, no numbers. Do not pass the report from verifier back to researcher in full.
        - If a verifier's run still finds the same item (same item means here the structure plus the property that describes this structure) from researcher wrong, pause and report. This includes a case when a verifier found the same wrong item PLUS a new one. Wait for my decision before moving forward with the structures that use data that verifier claimed wrong. This only refers to items listed as "can block" in "Purpose over precision". If it happened for another item, go to 2: "If a verifier cannot verify at least one item". 
        - If a run of verifier shows a different item that researcher got wrong, but all items, that previously were claimed wrong by verifier, got fixed, pass the information from the verifier's report to researcher, as described above (not the full report).
        - If researcher fixed all items that verifier claimed as wrong, but there is still at least one item, that verifier cannot verify, go to 2: "If a verifier cannot verify at least one item".
        - There can be up to 5 loops, provided that verifier does not state same item from researcher as wrong, twice. If loop 5 is reached and there is at least one item remaining, that verifier claims wrong, pause and report. Wait for my decision before moving forward with the structures that use unverified data.
        - If loop 5 is reached and there is at least one item remaining, that verifier cannot verify, go to 2: "If a verifier cannot verify at least one item".
    2. If a verifier cannot verify at least one item from the researcher's report: check if that unverified item has an item, related to it, in estimates.md. 
        - If estimates.md already logs it, treat it as an accepted estimate and name its E-number in your report (An E-number is an entry in `estimates.md`, numbered E1 to E17 and beyond. Each entry logs a number that isn't a plain fact from a source).
        - If there are no matching assumptions in estimates.md:
            - Can-block item as listed in "Purpose over precision" — pause and report. Wait for my decision before moving forward with the structures that use unverified data.
            - Non-blockers as listed in "Purpose over precision" — create one and carry on. If this is a case where verifier found researcher twice wrong on a same non-blocking item, the E-number should also record what the verifier objected to.
    3. If verifier could verify everything in the researcher's report, proceed with building the structures that use verified data.
   