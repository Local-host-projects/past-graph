/**
 * Feed-native interactive extras that are not rows in the question bank:
 * live 3D reactions rendered on the same Three.js stage as the constructive
 * steps. Each stage of a reaction is a caption + a chunk of geometry, so the
 * whole thing works as a normal snap-scroll feed slide.
 */

export type ReactionStage = {
  /** short label shown in the stage HUD and step dots */
  label: string;
  /** the caption under the 3D bench for this stage */
  caption: string;
};

export type ReactionFeedItem = {
  id: string;
  subject_slug: string;
  topic_slug: string;
  kicker: string;
  title: string;
  /** one-line caption for the feed card/rail */
  caption: string;
  /** engraved labels passed to the Three.js builder */
  labels: string[];
  /** five entries: built = 0 (blueprint), 1, 2, 3, 4 (endpoint) */
  stages: ReactionStage[];
  /** closed caption when the reaction finishes */
  doneCaption: string;
};

export const LIVE_REACTIONS: ReactionFeedItem[] = [
  {
    id: "hcl-naoh-endpoint",
    subject_slug: "chemistry",
    topic_slug: "acids-bases",
    kicker: "Chemistry · Acids, bases & titration",
    title: "Live reaction: HCl meets NaOH",
    caption:
      "A 1:1 strong acid–strong base titration on the 3D bench: 25.0 cm³ of 0.100 mol dm⁻³ HCl with 0.100 mol dm⁻³ NaOH.",
    labels: ["rig", "acid", "burette", "endpoint"],
    stages: [
      {
        label: "Assemble the rig",
        caption:
          "A blueprint of the bench: a beaker waits under a burette clamped to a retort stand. Nothing has been poured yet.",
      },
      {
        label: "Set the beaker",
        caption:
          "The beaker is in place under the tap. Hydrochloric acid is colourless because HCl is fully ionised in water.",
      },
      {
        label: "Measure the acid",
        caption:
          "25.0 cm³ of 0.100 mol dm⁻³ HCl is in the beaker. Moles of HCl = 0.0250 dm³ × 0.100 mol dm⁻³ = 2.50 × 10⁻³ mol.",
      },
      {
        label: "Load the burette",
        caption:
          "The burette holds 0.100 mol dm⁻³ NaOH. HCl + NaOH → NaCl + H₂O is a 1:1 reaction, so 2.50 × 10⁻³ mol of NaOH needs exactly 25.0 cm³.",
      },
      {
        label: "Endpoint reached",
        caption:
          "At 25.0 cm³ the NaOH delivered is 2.50 × 10⁻³ mol — an exact match. The indicator flips and the liquid stays changed: the endpoint.",
      },
    ],
    doneCaption:
      "Equivalence point reached: n(HCl) = n(NaOH) = 2.50 × 10⁻³ mol at 25.0 cm³ added. The indicator's colour change marks the endpoint; the 1:1 mole ratio is why the volumes match.",
  },
  {
    id: "carbonate-acid-fizz",
    subject_slug: "chemistry",
    topic_slug: "stoichiometry",
    kicker: "Chemistry · Stoichiometry & gas tests",
    title: "Live reaction: carbonate + acid fizz",
    caption:
      "Dilute HCl added to sodium carbonate solution: the bubbles are carbon dioxide, and the mole ratio is 1:2, not 1:1.",
    labels: ["rig", "carbonate", "acid", "CO2"],
    stages: [
      {
        label: "Assemble the rig",
        caption:
          "The blueprint shows the stand, beaker and burette waiting for the reaction to be built step by step.",
      },
      {
        label: "Pour the carbonate",
        caption:
          "Sodium carbonate solution (Na₂CO₃) sits in the beaker. It is colourless and alkaline in water.",
      },
      {
        label: "Acid ready",
        caption:
          "Dilute hydrochloric acid is measured out. The balanced equation is Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂.",
      },
      {
        label: "Mole ratio",
        caption:
          "One mole of Na₂CO₃ needs two moles of HCl — a 1:2 ratio. Doubling the acid concentration halves the volume required.",
      },
      {
        label: "Fizzing endpoint",
        caption:
          "Carbon dioxide bubbles off. The gas turns limewater milky — the standard test for CO₂. When the fizzing stops, the carbonate is used up.",
      },
    ],
    doneCaption:
      "Carbonate used up: 1 mol Na₂CO₃ reacts with 2 mol HCl to release 1 mol CO₂. The fizz is the visible evidence that a new gas is leaving the beaker.",
  },
];
