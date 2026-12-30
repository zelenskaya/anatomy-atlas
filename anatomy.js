/*
  anatomy.js: anatomical data, the single source for other files.

  It holds:
  - STRUCTURES: each structure's TA2 ID and English TA name.
  - BODY_MM: body measurements (ANSUR II men), in mm.
  - ESTIMATED_MM, ESTIMATED_RATIOS: sizes the sources don't give; each is
    an estimate, logged in estimates.md (E1, E2, …).
  - ATTACHMENTS: muscle attachment and path points from the Arm26 model.

  STRUCTURES:
  This file is the only place where TA2 IDs are written. Other code reads
  them through the code name, e.g. STRUCTURES.bicepsBrachii.ta2.
  In the SVG, each structure's <g> carries its code name as
  data-structure="…" (e.g. data-structure="bicepsBrachii"), so the code
  can go from a shape to its TA2 ID and name here.

  Source of the IDs: the TA2 row in each structure's English Wikipedia
  infobox, read on 2026-12-08. All 7 checked by Anna in TA2 Viewer.
*/

'use strict';

// The code names on the left are for the code only; users see `name`.
const STRUCTURES = {
  // Bones
  humerus:         { ta2: 1180, name: 'humerus' },
  ulna:            { ta2: 1230, name: 'ulna' },
  radius:          { ta2: 1210, name: 'radius' },

  // Muscles
  bicepsBrachii:   { ta2: 2464, name: 'biceps brachii' },
  brachialis:      { ta2: 2469, name: 'brachialis' },
  brachioradialis: { ta2: 2496, name: 'brachioradialis' },
  tricepsBrachii:  { ta2: 2471, name: 'triceps brachii' },
};

/* ---------- Body measurements ----------
  One population for every measured body length, for every body part:
  ANSUR II, US Army men, n = 4,082
  (Gordon et al. 2014, NATICK/TR-15/007). Public data and the landmark
  definitions (Measurer's Handbook, NATICK/TR-11/017):
  https://www.openlab.psu.edu/ansur2/
  Means in mm, computed from ANSUR_II_MALE_Public.csv on 2026-12-16.
  The comment names the ANSUR II column. */
const BODY_MM = {
  upperArm:           335.2,  // acromionradialelength: shoulder tip → elbow
  forearm:            267.9,  // radialestylionlength: elbow → wrist
  hand:               193.3,  // handlength: wrist crease → middle fingertip
  palm:               116.5,  // palmlength: wrist crease → middle finger base
  handBreadth:         88.3,  // handbreadth: across the knuckles
  wristCircumference: 175.9,  // wristcircumference
};

/* ---------- Estimates ----------
  Sizes that ANSUR II does not measure. Each one is an estimate, some taken
  from other populations; its row number in estimates.md (source, population,
  how to check) is given as E1, E2, … */
const ESTIMATED_MM = {
  thumbMetacarpal:     44,    // E1
  humeralHeadDiameter: 46.2,  // E3
  humerusShaftWidth:   22.9,  // E4
  ulnaShaftWidth:      12.9,  // E4
  radiusShaftWidth:    12.1,  // E4
  distalHumerusWidth:  30.5,  // E5
  ulnaProximalWidth:   25,    // E6
  radialHeadDiameter:  21,    // E6
  radiusDistalWidth:   20,    // E6
  bicepsBellyWidth:    25.5,  // E13: biceps brachii at its thickest, side view
  brachialisBellyWidth: 17.6, // E18: brachialis at its thickest, side view
  // Triceps brachii heads at their thickest, side view, before they are
  // multiplied by ESTIMATED_RATIOS.tricepsWidthFactor
  tricepsLongHeadBellyWidth: 19.5,  // E20
  tricepsLateralAndMedialHeadBellyWidth: 11.2,  // E21: each of the two heads
};

const ESTIMATED_RATIOS = {
  wristBreadthPerCircumference: 1 / 3,  // E7
  // Length of each finger (phalanges only) compared with the middle finger: E8.
  // Listed from the back of the hand (little) to the front (index): the
  // drawing places the fingers in this order.
  fingerLength: { little: 0.748, ring: 0.959, middle: 1, index: 0.883 },
  thumbLength: 0.598,  // thumb phalanges compared with the middle finger: E8
  thumbWidthPerFinger: 1.15,  // thumb width compared with a finger: E9
  // Multiplies the width of every triceps brachii head, so that the heads
  // together are as thick as the whole muscle: E22
  tricepsWidthFactor: 1.73,
};

/* ---------- Muscle attachments ----------
  From the Arm26 model (OpenSim; CC BY 3.0; adapted from Holzbaur, Murray &
  Delp 2005, Ann Biomed Eng 33:829–840):
  https://github.com/opensim-org/opensim-models/blob/master/Models/Arm26/arm26.osim
  Each point is measured from a joint centre (named for each point below),
  seen from the side, as a fraction of the humerus length (shoulder centre
  → elbow centre, 0.2904 m in the model). front: + = towards the front.
  down: + = downwards. */
const ATTACHMENTS = {
  // Triceps brachii: the whole paths of its three heads in the model, points
  // TRIlong-, TRIlat- and TRImed-P1 … P5. Each head has its own P1 and P2;
  // P3, P4 and P5 are the same points in all three, so they are written once.
  // The path of each head: origin → via → tricepsSharedVia → around
  // elbowWrap → tricepsInsertion.
  tricepsLongHead: {
    // Measured from the shoulder centre.
    origin: { front: -0.1243, down: 0.0232 },  // P1, shoulder blade
    via: [
      { front: -0.0935, down: 0.3940 },        // P2, humerus
    ],
    // Tendon length, also as a fraction of the humerus length:
    // tendon_slack_length 0.1430 m ÷ the model's humerus length (E16)
    tendonLength: 0.4924,
  },
  tricepsLateralHead: {
    // Measured from the shoulder centre.
    origin: { front: -0.0206, down: 0.4355 },  // P1, humerus
    via: [
      { front: -0.0807, down: 0.5003 },        // P2, humerus
    ],
    tendonLength: 0.3375,  // tendon_slack_length 0.0980 m, as above (E16)
  },
  tricepsMedialHead: {
    // Measured from the shoulder centre.
    origin: { front: -0.0289, down: 0.4716 },  // P1, humerus
    via: [
      { front: -0.0896, down: 0.5213 },        // P2, humerus
    ],
    tendonLength: 0.3127,  // tendon_slack_length 0.0908 m, as above (E16)
  },
  // Measured from the shoulder centre. From P3 on, the three heads run together.
  tricepsSharedVia: [
    { front: -0.1096, down: 0.7795 },  // P3, humerus
    { front: -0.0600, down: 0.9214 },  // P4, humerus
  ],
  // Olecranon: P5, measured from the elbow centre; it turns with the forearm
  tricepsInsertion: { front: -0.0754, down: -0.0360 },

  // The rounded surface at the elbow that the triceps brachii bends around:
  // the model's cylinder `TRI`, drawn as a circle (E23). The triceps passes
  // behind it. It is fixed to the humerus, so it does not turn with the forearm.
  elbowWrap: {
    centre: { front: -0.0114, down: 0.0052 },  // measured from the elbow centre
    radius: 0.0551,  // 0.016 m ÷ the model's humerus length
  },

  // Biceps brachii, long head: its whole path in the model, points
  // BIClong-P1 … P9. Only the long head is drawn (Floor A).
  bicepsLongHead: {
    // Measured from the shoulder centre.
    // P1, supraglenoid tubercle of the shoulder blade (E12)
    origin: { front: -0.0747, down: -0.0361 },
    // The path passes through these, in order: P2 (shoulder blade), then
    // P3–P8 on the humerus (over the humeral head, down the front of the arm)
    via: [
      { front: -0.0393, down: -0.0720 },  // P2
      { front:  0.0734, down: -0.0617 },  // P3
      { front:  0.0819, down:  0.0176 },  // P4
      { front:  0.0463, down:  0.0973 },  // P5
      { front:  0.0368, down:  0.2664 },  // P6
      { front:  0.0586, down:  0.4175 },  // P7
      { front:  0.0785, down:  0.6040 },  // P8
    ],
    // Measured from the elbow centre.
    // P9, radial tuberosity; it turns with the forearm
    insertion: { front: 0.0259, down: 0.1666 },
    // Tendon length, also as a fraction of the humerus length:
    // tendon_slack_length 0.2723 m ÷ the model's humerus length (E16)
    tendonLength: 0.9377,
  },

  // Brachialis: its whole path in the model, points BRA-P1 and BRA-P2.
  // Drawn as a straight line between them (E19).
  brachialis: {
    // Measured from the shoulder centre.
    // P1, front of the humerus
    origin: { front: 0.0234, down: 0.5988 },
    // Measured from the elbow centre.
    // P2, ulna; it turns with the forearm
    insertion: { front: -0.0110, down: 0.0823 },
    // Tendon length, also as a fraction of the humerus length:
    // tendon_slack_length 0.0535 m ÷ the model's humerus length (E16)
    tendonLength: 0.1842,
  },
};
