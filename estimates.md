# Estimates log

Every number or shape in the app that is **not** taken straight from a source is logged here,
so we can check it later. One row per estimate. Code refers to a row as E1, E2, …

- **Main sources:** ANSUR II, US Army men, n = 4,082 (body lengths), and the Arm26 model
  (muscle attachments). See the comments in `anatomy.js`.
- **Value:** the values live only in code; this log names the constant that holds each one.
- **Why estimated:** what the main sources are missing.
- **How to check:** a source or a measurement that could replace it.

| # | Date | What | Value | Why estimated | How to check |
|---|------|------|-------|---------------|--------------|
| E1 | 2026-12-16 | Thumb metacarpal length | see `ESTIMATED_MM.thumbMetacarpal` | No verified source found. Close to an unverified CT figure of 43.9 mm (Indian adults, [PMC11436343](https://pmc.ncbi.nlm.nih.gov/articles/PMC11436343), Table 5) | A radiographic or CT study of 1st metacarpal length in adult men |
| E2 | 2026-12-16 | Measurement end points simplified | Lengths drawn joint centre to joint centre. `ATTACHMENTS` fractions (of the model's humerus, shoulder centre → elbow centre) are scaled to `BODY_MM.upperArm` (shoulder tip → elbow). Side view: the sideways axis is dropped | Sources measure between skin landmarks or bone ends, not joint centres | Compare against joint-centre lengths in a musculoskeletal model |
| E3 | 2026-12-16 | Humeral head diameter | see `ESTIMATED_MM.humeralHeadDiameter` (mean of the South African and Swiss means) | Not in ANSUR II; source is another population | [PMC7478995](https://pmc.ncbi.nlm.nih.gov/articles/PMC7478995), Table IV |
| E4 | 2026-12-16 | Bone shaft widths (side view) | see `ESTIMATED_MM.humerusShaftWidth`, `.ulnaShaftWidth`, `.radiusShaftWidth` | Not in ANSUR II; Thai men, and the measuring direction of the humerus value is not the side view | [PMC7118256](https://pmc.ncbi.nlm.nih.gov/articles/PMC7118256), Table 3 (MaxmH, APU, APR) |
| E5 | 2026-12-16 | Lower end of the humerus, side view | see `ESTIMATED_MM.distalHumerusWidth` (half the epicondylar breadth in PMC7118256, Table 3) | No side-view measure found; half is a guess | A lateral radiograph study of the distal humerus |
| E6 | 2026-12-16 | Ulna top width, radial head, lower end of the radius | see `ESTIMATED_MM.ulnaProximalWidth`, `.radialHeadDiameter`, `.radiusDistalWidth` | No source; guesses | Osteometric studies of these widths |
| E7 | 2026-12-16 | Wrist breadth | see `ESTIMATED_RATIOS.wristBreadthPerCircumference` (× `BODY_MM.wristCircumference`) | ANSUR II has no wrist breadth column; treats the wrist as a rounded shape | ANSUR II Summary Report or another survey with wrist breadth |
| E8 | 2026-12-16 | Finger lengths and widths | see `ESTIMATED_RATIOS.fingerLength`, `ESTIMATED_RATIOS.thumbLength` and `FINGER_WIDTH` in `elbow.js`. All 4 fingers equally wide, side by side; knuckle line straight | ANSUR II measures only the middle finger. Ratios from Indonesian adults (male means) | [Radiological analysis of finger length](https://journalmsr.com/radiological-analysis-of-finger-length-ratio-and-dimensional-profile-of-finger-anatomy-morphology/), Tables 1–3 and Discussion |
| E9 | 2026-12-16 | Thumb position and width | see `ESTIMATED_RATIOS.thumbWidthPerFinger`; `THUMB_BASE` and `THUMB_SPREAD_DEG` in `elbow.js` | No source; guesses | Hand photos or a hand model |
| E10 | 2026-12-16 | Bones inside the forearm | Radial head directly below the elbow centre; ulna and radius at the back and front edges of the wrist (`drawUlna`, `drawRadius` in `elbow.js`) | Simplified placement | Lateral radiographs of the elbow and wrist |
| E11 | 2026-12-16 | Elbow centre position | Straight below the shoulder centre (`ELBOW_PIVOT` in `elbow.js`); Arm26 has it 0.021 × humerus length in front | Keeps the humerus vertical | Arm26, `r_elbow` joint |
| E12 | 2026-12-16 | To verify: biceps long-head origin | Arm26 puts it behind the shoulder centre in side view (front −0.0747, down −0.0361); not in code yet (2.4) | Unexpected; may come from how the model tilts the shoulder blade | Compare with anatomy atlases when drawing the biceps |
