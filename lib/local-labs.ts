import type { SimLab } from "./sim-labs";

/**
 * Labs that are built in code but not yet rows in the live `sims` table.
 *
 * The live table's `kind` check only accepts the original six models, so these
 * boards are surfaced on /sims through `LocalLabs` instead of faking a row.
 * When the constraint is widened they can be seeded with the same slug and
 * their lab-card progress carries over (the storage key is the slug).
 */
export type LocalLabKind =
  | "pythagoras"
  | "log"
  | "revolution"
  | "titration"
  | "contour"
  | "bill-to-law"
  | "committee-room"
  | "policy-room"
  | "ledger";

export type LocalLab = {
  slug: string;
  kind: LocalLabKind;
  title: string;
  blurb: string;
  subject: string;
  topic: string;
  /** Grouping on /sims. */
  shelf: "maths" | "science" | "civic";
  hint: string;
  lab: SimLab;
};

export const LOCAL_LABS: LocalLab[] = [
  {
    slug: "pythagoras-lab",
    kind: "pythagoras",
    title: "Pythagoras, by area",
    blurb: "Pull either leg and watch the three squares rebuild. The identity is the area, not the formula.",
    subject: "Mathematics",
    topic: "Geometry",
    shelf: "maths",
    hint: "Drag either leg handle. The green and blue squares are built on the legs; the orange square is built on the hypotenuse.",
    lab: {
      brief: "Three things to prove with the squares. Tick one when the board has shown it.",
      challenges: [
        "Load 3 · 4 · 5 and read all three areas: check 9 + 16 = 25.",
        "Find a second triple with a different shape, then compare the orange square with the two leg squares.",
        "Double both legs and explain why c² becomes four times larger, not c.",
      ],
      note: "The square on the hypotenuse equals the sum of the two leg squares — not the hypotenuse itself. A triple is just integer sides that make the areas agree.",
    },
  },
  {
    slug: "log-lab",
    kind: "log",
    title: "Logarithms as reflections",
    blurb: "Drag the probe along y = bˣ; the log curve is its mirror across y = x. A log is an exponent you can see.",
    subject: "Mathematics",
    topic: "Indices & Logarithms",
    shelf: "maths",
    hint: "Drag the probe left or right. The orange point sits on y = bˣ; its mirror on the log curve is the same fact written as x = log_b y.",
    lab: {
      brief: "Use the base chips and the probe. Tick a challenge when the reflection has answered it.",
      challenges: [
        "Set base 2 and land the probe on log₂ 8 = 3.",
        "Switch to base 10 and compare log 100 with log 1000.",
        "Turn on the negative-input chip and explain why no real exponent gives a negative result.",
      ],
      note: "A logarithm is an exponent. The log curve is the exponential reflected across y = x, so its domain is y > 0 — you cannot take the log of a negative number in the real plane.",
    },
  },
  {
    slug: "revolution-lab",
    kind: "revolution",
    title: "Discs and shells",
    blurb: "One region, two ways to slice it. Switch between discs and shells and watch both sums close on the same volume.",
    subject: "Mathematics",
    topic: "Calculus — Volumes of Revolution",
    shelf: "maths",
    hint: "Drag the orange handle to move the upper limit. Switch the slice method; the solid stays the same, the slices change.",
    lab: {
      brief: "Three things to compare. Tick one when both methods have agreed.",
      challenges: [
        "With y = √x on [0, 4], compare the disc and shell sums at 6 slices.",
        "Raise the slice count to 24 and watch both sums close on the same volume.",
        "Switch to y = x²/4 on [0, 2] and predict which method has the simpler integrand before you switch.",
      ],
      note: "Discs integrate πr² with vertical slices; shells integrate 2πrh with horizontal slices. They are different cuts of the same solid, not competing answers.",
    },
  },
  {
    slug: "titration-lab",
    kind: "titration",
    title: "Titration endpoint",
    blurb: "Hold the burette tap, catch the colour change, then read the concentration the exam asks for.",
    subject: "Chemistry",
    topic: "Acids, Bases & Titration",
    shelf: "science",
    hint: "Press and hold the tap. The flask turns at the endpoint; release and read the titre before the calculation appears.",
    lab: {
      brief: "Three runs with the tap, not a play button.",
      challenges: [
        "Run a rough titration and stop at the first permanent colour change.",
        "Repeat with a slower tap and compare the two titres.",
        "Change the base concentration and predict the new endpoint before you run it.",
      ],
      note: "At the endpoint the moles of acid and base match the equation's ratio. The calculation uses the titre, not the flask volume.",
    },
  },
  {
    slug: "contour-lab",
    kind: "contour",
    title: "Contours and gradient",
    blurb: "Read the shape of the land from the lines, then check the gradient between two points.",
    subject: "Geography",
    topic: "Map Work & Scale",
    shelf: "science",
    hint: "Drag the two markers. Closely spaced contours mean a steep slope; the readout turns the map into a gradient.",
    lab: {
      brief: "Three map-reading moves. Tick one when the contours have explained it.",
      challenges: [
        "Find the steepest line between the two markers.",
        "Move both markers onto the same contour and read the gradient.",
        "Use the scale to convert the map distance into a real distance.",
      ],
      note: "Contours join points of equal height. The gradient is vertical interval over horizontal distance — not the number of contour lines crossed.",
    },
  },
  {
    slug: "bill-to-law",
    kind: "bill-to-law",
    title: "Bill to law",
    blurb: "Follow a bill through the houses, the committee stage and assent — and see where it can die.",
    subject: "Government",
    topic: "Institutions of Government",
    shelf: "civic",
    hint: "Drag the bill card onto the next stage. The board only accepts a legal next move, so the path teaches the order.",
    lab: {
      brief: "Three paths through the legislature. Tick one when the board has shown it.",
      challenges: [
        "Take a bill from first reading to assent without skipping a stage.",
        "Send a bill to committee and explain what can change there.",
        "Find the point where a presidential veto stops the bill and what happens next.",
      ],
      note: "A bill becomes law only after both houses pass it and the president assents. A veto returns it to the legislature; it is not the end of the process.",
    },
  },
  {
    slug: "committee-room",
    kind: "committee-room",
    title: "The committee room",
    blurb: "Chair a bill through a room of actors with agendas. Every move changes the facts, the meters and what the room does next.",
    subject: "Government",
    topic: "Institutions of Government",
    shelf: "civic",
    hint: "Pick a sitting move. The room answers with a deterministic actor decision; read the reasons before the next sitting.",
    lab: {
      brief: "Three committee paths. Tick one when the room has shown it.",
      challenges: [
        "Report a bill that is public, costed and textually clear before the fifth sitting ends.",
        "Watch Finance refuse to publish a cost note until you have asked for the costing.",
        "Call the vote early and read why the floor refuses an unready bill.",
      ],
      note: "A committee report is not a formality. The public case, the fiscal case and the clause text have to be built in the room before the floor can debate them.",
    },
  },
  {
    slug: "policy-room",
    kind: "policy-room",
    title: "The policy room",
    blurb: "Chair the Monetary Policy Committee through an inflation shock. Rate moves, guidance and liquidity trade off — and the room answers back.",
    subject: "Economics",
    topic: "Money and Banking",
    shelf: "civic",
    hint: "Pick one policy move each sitting. The room answers with a scored actor decision; read the meters and reasons before the next move.",
    lab: {
      brief: "Three policy paths. Tick one when the room has shown it.",
      challenges: [
        "Publish a rate decision that clears inflation control, credibility and growth before the sixth sitting ends.",
        "Watch the Governor refuse a cut while inflation control is still weak.",
        "Try to buy growth with a rate cut and read what happens to credibility.",
      ],
      note: "Monetary policy works through expectations and liquidity, not just the policy rate. A decision is credible when the forecast, the vote and the reason are on the record.",
    },
  },
  {
    slug: "ledger-lab",
    kind: "ledger",
    title: "The ledger balance",
    blurb: "Post both sides of a transaction and watch the trial balance refuse to close until debits equal credits.",
    subject: "Accounting",
    topic: "Double Entry & Ledgers",
    shelf: "civic",
    hint: "Drag an amount into a side of the ledger. The trial balance stays open until every debit has a credit.",
    lab: {
      brief: "Three double-entry moves. Tick one when the balance closes.",
      challenges: [
        "Post a cash sale and close the trial balance.",
        "Record a purchase on credit and name both accounts affected.",
        "Deliberately post one side only and read the error the balance reports.",
      ],
      note: "Every transaction has two sides. The trial balance proves the ledger is arithmetically balanced, not that every entry is correct.",
    },
  },
];

export function localLabsFor(shelf: LocalLab["shelf"]): LocalLab[] {
  return LOCAL_LABS.filter((lab) => lab.shelf === shelf);
}
