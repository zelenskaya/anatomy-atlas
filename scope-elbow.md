
## Problem
Understand how the elbow joint works. Showing movement and simultaneously highlighting key parts is the key.

## What we build
Side view, bones, biceps + triceps + brachialis + brachioradialis, drag the forearm, the working muscle is highlighted, a caption names key part and narrates what is going on.

## Interaction
- User drags to initiate movement.
- Make the whole forearm the grab area.
- Stop the page from scrolling while user drags.
- Use pointer events so mouse and touch share one code path.

## Out of scope
Do not add: front view, rotation, header, footer.

Interactive elements: only those we have agreed on in the plan or in discussion, and only if each one helps the user understand the elbow. No other buttons or controls. Agreed so far:
- the draggable forearm
- tappable structures (bones and muscles) that show their names
- the (i) icon that opens the gravity note
- modelling gravity or load (only explained in the note)


## Done when
- Dragging the forearm changes the elbow angle
- User can tap or click on upper arm, forearm, biceps, triceps, brachialis, brachioradialis, bones to see their names as captions
- The page does not scroll while dragging
- A trembling finger held at one angle does not make the highlight flicker between bending and straightening
- If user drags the forearm to bend the elbow:
    - the biceps shortens
    - the triceps lengthens
    - biceps is highlighted
    - the brachialis shortens
    - brachialis is highlighted, in a separate colour from the biceps
    - the brachioradialis shortens
    - brachioradialis is highlighted, in a third colour, separate from biceps and brachialis
    - caption appears and names the working parts
    - the (i) icon for the browsers that support popovers, opens the gravity note, then closes it again
    - the caption and highlight stay after release, until the next drag or tap
    - the angle stops at 0 degrees and 145 degrees
- If user drags the forearm to straighten the elbow:
    - the triceps shortens
    - the biceps lengthens
    - the brachialis lengthens
    - the brachioradialis lengthens
    - triceps is highlighted
    - caption appears and names the working parts
    