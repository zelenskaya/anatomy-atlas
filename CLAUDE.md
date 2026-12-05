## What we build
Build a mobile-first web app in English. It will be an interactive anatomy atlas. 

## How this will work
User will drag pieces of body to see how muscles and joints work together. As users interact with the image: tap/click or drag, captions will appear. 

## How this will be implemented
- **Technology** This will be done via SVG animated with code. 
- **Styling** Use two tiers for styling. Never use raw values for semantic tier, always values from primitive tier. One file, tokens.css, defines the primitives and the semantic tokens.All other CSS and JavaScript code should use semantic tokens, and never use raw values or primitive tokens.
    - Use primitive tier for raw values: `--red-600`
    - Use semantic tier for a role, pointing to a primitive: `--color-muscle-active`
- **Naming** For naming, use Terminologia Anatomica(TA). Each structure will have its TA2 ID and its English TA name. Example: `{ "ta2": 2464, "name": "biceps brachii" }`
