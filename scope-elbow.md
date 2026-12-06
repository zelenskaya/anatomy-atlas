
## Problem
Understand how the elbow joint works. Showing movement and simultaneously highlighting key parts is the key.

## What we build
Side view, bones, biceps + triceps, drag the forearm, the working muscle is highlighted, a caption names key part and narrates what is going on.

## Interaction
- User drags to initiate movement.
- Make the whole forearm the grab area.
- Stop the page from scrolling while user drags.
- Use pointer events so mouse and touch share one code path.

## Out of scope
Do not add: front view, rotation, header, footer, buttons.

## Done when
- Dragging the forearm changes the elbow angle
- User can tap or click on upper arm, forearm, biceps, triceps to see their names as captions
- The page does not scroll while dragging
- If user drags the forearm to bend the elbow:
    - the biceps shortens
    - the triceps lengthens
    - biceps is highlighted
    - caption appears and names the working part
- If user drags the forearm to straighten the elbow:
    - the triceps shortens
    - the biceps lengthens
    - triceps is highlighted
    - caption appears and names the working part
    