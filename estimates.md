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
| E12 | 2026-12-16 | To verify: biceps long-head origin | see `ATTACHMENTS.bicepsLongHead.origin`: behind and above the shoulder centre in side view | Unexpected; may come from how the model tilts the shoulder blade | Compare with anatomy atlases when drawing the biceps |
| E13 | 2026-12-17 | Biceps brachii belly width, side view | see `ESTIMATED_MM.bicepsBellyWidth` (mean ultrasound thickness at the thickest point, measured lying on the back with the elbow straight: Methods, Experiment 1: Resting condition). Whole biceps (both heads) used for the long head drawn alone. Used as the width at `BELLY_MEASURED_ANGLE_DEG` (`elbow.js`) only; at other angles it changes (E16) | Arm26 has no muscle thickness; ANSUR II measures only arm circumference. Source: 21 healthy young men ([Murayama et al. 2020, Sci Rep 10:20308](https://www.nature.com/articles/s41598-020-77330-5), Methods, Participants) | An ultrasound study of biceps thickness in a larger or ANSUR-like population |
| E14 | 2026-12-17 | Biceps long-head tendon over the humeral head | A straight line from P2 to P3 of `ATTACHMENTS.bicepsLongHead` (`musclePoints` in `elbow.js`); it dips slightly into the drawn humeral head | Arm26 wraps this part of the path around an ellipsoid (`BIClonghh`); computing the wrap is out of scope | Draw the wrap from Arm26's ellipsoid, or compare with an anatomy atlas |
| E15 | 2026-12-17 | Muscle shape along its path | Width follows a sine: 0 at both ends, `bellyWidth` halfway along the path (`musclePath` in `elbow.js`; how wide `bellyWidth` is at each angle: E16) | Arm26 gives only the path line, no shape; the plan asks for a simple tapered shape. Where the belly is thickest: no source found (searched 2026-12-17). The E13 source gives no distance, only "the point where the biceps brachii muscle thickness was the largest was assessed" ([Murayama et al. 2020](https://www.nature.com/articles/s41598-020-77330-5), Methods, Experiment 1). Halfway along the path puts the belly in the upper third of the arm, higher than in a real arm; kept as our estimate. Our hypothesis for why no data turned up: where the belly is thickest varies from person to person, with body build, age, training and so on. **Brachialis:** the same shape is used; no measured side-view outline and no thickest point found (searched 2026-12-29) | An MRI study of biceps cross-sectional area along the humerus; lead not yet read: [Longrak & Jaidee 2026](https://dergipark.org.tr/en/pub/psbd/article/1822619) (proximal, middle, distal regions; full text is a PDF). Brachialis: the papers named in E18 |
| E16 | 2026-12-26 | Belly width as the elbow bends | The belly is treated as a cylinder with constant volume; its length is the drawn length without the tendon (formulas: `bellyLengthAt`, `bellyWidthAt` in `elbow.js`). Tendon length: see `ATTACHMENTS.bicepsLongHead.tendonLength` and `ATTACHMENTS.brachialis.tendonLength` (Arm26 `tendon_slack_length` of `BIClong` and `BRA`, scaled to our humerus; never stretches) | A real belly is not a cylinder, and a real tendon stretches a little. Arm26's elbow bends only to 130° (`r_elbow_flex` range), so from there to `MAX_ANGLE_DEG` goes beyond the model | An ultrasound study of biceps and brachialis thickness at several elbow angles |
| E17 | 2026-12-28 | Humerus length used to scale Arm26 | `BODY_MM.upperArm` in `anatomy.js`; it scales every Arm26 length through `HUMERUS_LENGTH` (attachment points, `tendonLength`) | ANSUR II measures from the shoulder tip to the top of the radius; Arm26 measures from the shoulder joint centre to the elbow joint centre. The scaling ratio compares two lengths with different end points, so the drawn humerus and every Arm26 length in the drawing are about 22% too long (with Arm26's `shoulder`, which wins over papers; de Leva's would give 18%). `shoulder` and `radius top` are in "E18 in detail", 2 | Subtract Arm26's `shoulder` and `radius top` from the ANSUR II length before scaling. The brachialis width (E18) stays the same, because it is worked out from fractions |
| E18 | 2026-12-29 | Brachialis belly width, side view | see `ESTIMATED_MM.brachialisBellyWidth`; full range 14.3 to 22.2 mm. The chosen value is not the middle of this range: the halfway rule was applied to the position of the elbow crease, and the width follows from that. Set so that the drawn muscle is as thick as measured at the spot where the study measured it. How it was worked out, every result and the reason for the choice: "E18 in detail", below the table | No source gives brachialis thickness in young men, elbow straight, at its thickest point. Closest source: 15 young men, ultrasound, lying on their back, elbow angle not reported ([Attarieh et al. 2025](https://doi.org/10.1002/ejsc.12279), University of Tehran, Iran; Table 1) | Full texts not yet read: [Kawakami et al. 1994](https://doi.org/10.1007/BF00244027) (MRI slices along the arm, 4 men); [Ilayperuma et al. 2019](https://doi.org/10.1007/s00276-019-02182-2) (240 cadaver limbs; how and where thickness was measured); Itamura et al. 2009 (link below; signs, elbow angle and epicondyle point, for the ruler); Stokdijk et al. 1999 (link below; which point on the epicondyle) |
| E19 | 2026-12-29 | Brachialis path near a straight elbow | A straight line from origin to insertion (`ATTACHMENTS.brachialis`) | Arm26 bends this path forward around a cylinder (`TRI`) until the elbow is bent to about 45°. With the elbow straight, our line is 7.5 mm shorter than the model's path (both at the drawing's scale, E17); computing the wrap is out of scope | Draw the wrap from Arm26's cylinder |

## E18 in detail

**1. What was measured.** Attarieh et al. give 11.1 and 11.5 mm (two baseline values) at 75% of their ruler. We use the mean, 11.3 mm, not scaled to ANSUR II, to match the biceps thickness, which is also used as measured (E13). They also measured 5.85 mm (mean of two) at 65%. On our ruler that spot is just above the start of the drawn muscle, so nothing is drawn there.

**2. Two rulers.** The study's ruler runs from the shoulder tip to the elbow crease. Ours runs from the shoulder joint centre to the elbow joint centre. To convert, with every length scaled to ANSUR II men:

- `shoulder` = shoulder tip → shoulder joint centre: 44.4 mm. In Arm26 it is 0.047 m of the 0.3374 m from shoulder tip to elbow joint centre; we take the same share of (`BODY_MM.upperArm` − `radius top`). [de Leva 1996](https://doi.org/10.1016/0021-9290(95)00178-6) gives 34.9 mm (34.5 of 331.8 mm, as a share of `BODY_MM.upperArm`). Arm26 wins over papers.
- `radius top` = top of the radius → elbow joint centre: 16.2 mm (de Leva 1996). It is the mean of two estimates scaled to ANSUR II men: 14.3 mm, as a share of the same upper arm length as his shoulder value, and 16.8 of 251.3 mm, as a share of `BODY_MM.forearm`.
- `crease` = how far the elbow crease is above the elbow joint centre: see 3.
- study's ruler = `BODY_MM.upperArm` − `radius top` − `crease`
- our ruler = `BODY_MM.upperArm` − `shoulder` − `radius top`. The drawing makes this distance longer (E17), so we use the result only as a fraction.
- 75% on our ruler = (0.75 × study's ruler − `shoulder`) ÷ our ruler = 0.7061

de Leva's sample: 100 men, mean age 24, ethnically Russian; the ratios come from up to six male cadavers in a USA report (their origin not found).

**3. Where the crease is.** No source measures it directly, and we found no men-only source, so no result here is shown to meet the population rule in `CLAUDE.md`, and the lowest and the highest do not meet it (samples below). They are the closest we found, and Anna accepted them on 2026-12-30. Where a sample says "PubMed index", that detail comes from the paper's PubMed index terms, not from its abstract. Each result joins two sources. + means the crease is above the joint centre.

| Result | From the crease to | From there to the joint centre |
|---|---|---|
| +10.37 mm (highest) | radial head: Itamura | [CT study of the capitellum, 2011](https://doi.org/10.1016/j.jse.2011.01.007): 50 cadaver elbows; older donors (PubMed index: "Aged"); sex and country not stated |
| +7.21 mm with Arm26 unscaled; −0.26 mm at the drawing's scale (E17) | biceps insertion: [Kotze et al. 2025](https://doi.org/10.17159/2309-8309/2025/v24n2a2), 20 arms from 12 cadavers (5 men, 1 woman, 6 unknown), age not reported, ethics approval in South Africa | Arm26 |
| +9.45 mm | lateral epicondyle: Itamura | [Gan et al. 2024](https://doi.org/10.7759/cureus.70816): 15 cadaver elbows, 8 men and 7 women, 50–75 years, Singapore |
| +5.8 mm | radial head: Itamura | de Leva 1996 |
| +5.17 mm | medial epicondyle: Itamura | Gan et al. 2024 |
| +3.7 to +7.7 mm | middle of both epicondyles: Itamura | [Anglin's comments](https://isbweb.org/activities/standards/451-comments-by-carolyn-anglin), citing Veeger et al. 1997; sample not stated there |
| +0.25 mm | lateral epicondyle: Itamura | Arm26 |
| +0.07 mm | medial epicondyle: Itamura | [Guerre et al. 2016](https://doi.org/10.1007/s00276-015-1589-2): 10 specimens; sex and age not stated, France |
| −1.6 to +8.4 mm | joint line: [Morrey's textbook](https://clinicalpub.com/anatomy-of-the-elbow-joint/), no sample given | CT study of the capitellum, 2011 |
| −4.31 to +5.69 mm | joint line: Morrey's textbook | [Graham et al. 2019](https://doi.org/10.1177/1558944717743599): 29 elbows; sex, age, country not stated |
| −7.85 mm (lowest) | lateral epicondyle: Itamura | [Stokdijk et al. 1999](https://doi.org/10.1016/S0268-0033(98)00057-6): 10 elbows; adults, men and women (PubMed index), Leiden, Netherlands |

Itamura = [Itamura et al. 2009](https://doi.org/10.1007/s00276-008-0385-7): 50 healthy volunteers, men and women, adolescent to middle-aged (PubMed index); country not stated, authors in Los Angeles.

**Reason for the chosen value:** no evidence shows which result is right. Arm26 cannot settle it either, because its two routes (epicondyle and biceps insertion) disagree when Arm26 is not scaled; they nearly agree only at the drawing's scale, which is too large (E17). So, by the rule in `CLAUDE.md` for unclear results, we take halfway between the lowest and the highest: 1.26 mm above.

**4. The width.** Width = measured thickness ÷ sin(π × (75% on our ruler − start) ÷ path length), from the shape in E15. Start is `ATTACHMENTS.brachialis.origin.down`; path length is the straight line of E19 with the elbow straight, as a fraction of the humerus length. If a point in `ATTACHMENTS.brachialis`, `BODY_MM.upperArm` or `BODY_MM.forearm` changes, work the width out again. The full range comes from the lowest crease with de Leva's `shoulder`, and the highest crease with Arm26's.

**5. Assumed, because the sources do not say:**

- Attarieh's and Itamura's elbows were straight.
- Itamura's minus sign means "below the crease".
- Itamura and Stokdijk measured from the same point on the lateral epicondyle. The lowest crease result, and so the halfway value, depends on this. Reason for doubt: from this same landmark, Gan puts the joint's axis 9.2 mm below and Stokdijk 8.1 mm above, 17.3 mm apart.
- Arm26's shoulder tip marker is the same point as the study's, and its epicondyle marker is the lateral one.
