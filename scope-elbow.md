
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
Do not add: front view, rotation, header, footer, modelling gravity or load (only explained in the note).

Interactive elements: only those we have agreed on in the plan or in discussion, and only if each one helps the user understand the elbow. No other buttons or controls. Agreed so far:
- the draggable forearm
- tappable structures (bones and muscles) that show their names
- the (i) icon that opens the gravity note

## Floor A: Done when
Ship first; then Plan step 2b (scaling phase). The researcher and verifier agents are built inside floor A, before the new muscles.
- Bones (humerus, ulna, radius) and the hand are drawn; muscles: biceps brachii, brachialis, brachioradialis, triceps brachii
- Dragging the forearm changes the elbow angle; each muscle's path and belly width follow the angle
- The page does not scroll while dragging
- The angle stops at 0 degrees and 145 degrees
- On load: resting position (70 degrees), no highlight, starting caption shown
- Bending: the flexors (brachialis, biceps brachii, brachioradialis) are highlighted, primary vs secondary as the sourced fact says; caption names them and explains bending
- Straightening: triceps brachii highlighted, caption names it and explains straightening
- A trembling finger held at one angle does not make the highlight flicker
- The caption is announced by screen readers (aria-live="polite")
- (i) popover works; hidden without popover support
- Mobile: not broken at 360px
- Every new muscle number has a source checked by the verifier agent (logged in estimates.md)
- Live at a public URL, with a 5-line README: what, why, how I directed Claude Code (CLAUDE.md, plan mode, what I rejected in review)


## Full v1: Done when
- Dragging the forearm changes the elbow angle
- User can tap or click on humerus, ulna, radius, biceps brachii, brachialis, brachioradialis, triceps brachii to see their names as captions
- The page does not scroll while dragging
- The caption and highlight stay after release, until the next drag or tap
- A trembling finger held at one angle does not make the highlight flicker between bending and straightening
- The angle stops at 0 degrees and 145 degrees
- The (i) icon for the browsers that support popovers, opens the gravity note, then closes it again
- In browsers without popover support, the (i) icon is hidden
- On load, the elbow is in resting position (70 degrees), no muscle is highlighted, and a starting caption is shown
- The caption is announced by screen readers (aria-live="polite")
- If user drags the forearm to bend the elbow:
    - the biceps shortens
    - the triceps lengthens
    - biceps is highlighted
    - the brachialis shortens
    - brachialis is highlighted, in a separate colour from the biceps
    - the brachioradialis shortens
    - brachioradialis is highlighted, in a third colour, separate from biceps and brachialis
    - caption appears and names the working parts
- If user drags the forearm to straighten the elbow:
    - the triceps shortens
    - the biceps lengthens
    - the brachialis lengthens
    - the brachioradialis lengthens
    - triceps is highlighted
    - caption appears and names the working parts
    