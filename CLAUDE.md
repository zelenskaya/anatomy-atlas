## What we build
Build a mobile-first web app in English. It is an interactive anatomy atlas. 

## How this works
User drags pieces of body to see how muscles and joints work together. As users interact with the image: tap/click or drag, captions appear. 

## How this is implemented
- **Technology** This is done via SVG animated with code. 
- **Semantics** Never write names, IDs or any other data twice. For each ID or any other variable there must be a single source of truth. Examle: TA2 IDs and names live only in `STRUCTURES` in anatomy.js; other files read them from there.
- **Styling** Use two tiers for styling. Never use raw values for semantic tier, always values from primitive tier. One file, tokens.css, defines the primitives and the semantic tokens. All other CSS and JavaScript code should use semantic tokens, and never use raw values or primitive tokens.
    - Use primitive tier for raw values: `--red-600`
    - Use semantic tier for a role, pointing to a primitive: `--color-muscle-active`
    - Exception: behavioural constants (thresholds, angle limits, timings) may be raw values, as named constants in JS, e.g. `DIRECTION_THRESHOLD_DEG = 3`. Also, SVG geometry can be raw values: points and lengths inside the viewBox. Visual values (colours, sizes, spacing, fonts) always use tokens.
- **Naming** For naming, use Terminologia Anatomica(TA). Each structure has its TA2 ID and its English TA name. Example: `{ ta2: 2464, name: 'biceps brachii' }`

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