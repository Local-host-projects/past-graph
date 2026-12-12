/**
 * Curated book and article clubs (REQ-022).
 *
 * A club is a shared text, a reading window, section prompts and checkpoint
 * questions. The catalogue lives in code so it can ship without a migration,
 * and every article slug below already exists in the seeded article shelf.
 * Literature clubs render original Past Graph notes (see `lib/literature.ts`),
 * never publisher text.
 */

export type ClubSection = {
  title: string;
  /** article heading to open, when the shared text is an article */
  heading?: string;
  prompt: string;
  /** index into the club's checkpoint question deck */
  checkpoint?: number;
};

/** A checkpoint written for a club whose text has no questions in the DB yet.
 *  Keeping it in code lets a new set text ship without inventing archive rows. */
export type ClubQuestion = {
  id: string;
  stem: string;
  options: { label: string; text: string }[];
  answer: string;
  explanation: string;
};

export type Club = {
  slug: string;
  kind: "article" | "book";
  title: string;
  kicker: string;
  description: string;
  premium: boolean;
  subject: string;
  topic: string;
  articleSlug?: string;
  literatureSlug?: string;
  window: { startsAt: string; endsAt: string; label: string; weeks: number };
  source: string;
  licence: string;
  sections: ClubSection[];
  /** when present, replaces the topic-sourced checkpoint deck */
  checkpointQuestions?: ClubQuestion[];
};

export const CLUBS: Club[] = [
  {
    slug: "wounds-to-wings-reading-circle",
    kind: "book",
    title: "Wounds to Wings Reading Circle",
    kicker: "Book club · Literature in English · 2027",
    description:
      "The 2027 JAMB set text, chapter by chapter: Ade's eviction, the hotel recording, Mrs Bunmi's trial and the operation that closes the family wound.",
    premium: true,
    subject: "english",
    topic: "novel",
    literatureSlug: "wounds-to-wings",
    window: {
      startsAt: "2026-12-07",
      endsAt: "2027-02-28",
      label: "7 Dec 2026 – 28 Feb 2027",
      weeks: 12,
    },
    source: "Original Past Graph study notes compiled from public chapter summaries",
    licence:
      "No passage from Wounds to Wings is reproduced. The notes are original summaries written for study.",
    sections: [
      {
        title: "The book at a glance",
        prompt: "Who narrates, and what does the title promise about the story?",
        checkpoint: 0,
      },
      {
        title: "Reality Check and Fragility",
        prompt: "What does the autopsy reveal, and how does it answer Ade's guilt?",
        checkpoint: 1,
      },
      {
        title: "The Tides and Reasons and Reality",
        prompt: "Which choices keep Ade's medical ambition alive after he leaves school?",
        checkpoint: 2,
      },
      {
        title: "Through the Milestone and Gratitude",
        prompt: "Why does Ade refuse Jerry, and what does that decision put in his path?",
        checkpoint: 3,
      },
      {
        title: "The Verdict and The Written Words",
        prompt: "Which details made Mrs Bunmi look guilty, and how does the defence explain them?",
        checkpoint: 4,
      },
      {
        title: "Love and The Cost of Freedom",
        prompt: "Explain Mrs Bunmi's water-and-fruit analogy in one sentence.",
        checkpoint: 5,
      },
      {
        title: "Collision and the ending",
        prompt: "What does Ade's operation on Mrs Deji resolve, and what does it not resolve?",
        checkpoint: 6,
      },
    ],
    checkpointQuestions: [
      {
        id: "wtw-1",
        stem: "Who narrates Wounds to Wings?",
        options: [
          { label: "A", text: "Ade Deji" },
          { label: "B", text: "Simi" },
          { label: "C", text: "Mrs Bunmi" },
          { label: "D", text: "Jerry" },
        ],
        answer: "A",
        explanation:
          "Ade Deji tells the story in the first person. The novel looks back on the events that nearly ended his dream of becoming an ophthalmologist.",
      },
      {
        id: "wtw-2",
        stem: "What does the autopsy identify as the cause of Mr Mike's death?",
        options: [
          { label: "A", text: "Asphyxia after a laryngospasm" },
          { label: "B", text: "A heart attack" },
          { label: "C", text: "A stroke" },
          { label: "D", text: "Injuries from the crash" },
        ],
        answer: "A",
        explanation:
          "The autopsy identifies a physical cause: asphyxia after a laryngospasm blocked Mr Mike's airway. That finding answers Ade's fear that the zoo trip caused the death.",
      },
      {
        id: "wtw-3",
        stem: "Which study habit does Mr Fredrick teach Ade?",
        options: [
          { label: "A", text: "Setting small, specific and time-bound goals" },
          { label: "B", text: "Reading only when he feels motivated" },
          { label: "C", text: "Waiting until he can afford full-time school" },
          { label: "D", text: "Memorising without a timetable" },
        ],
        answer: "A",
        explanation:
          "Mr Fredrick teaches SMART goals: Specific, Measurable, Achievable, Relevant and Time-bound. Small daily reading keeps Ade moving while he hawks drinks.",
      },
      {
        id: "wtw-4",
        stem: "Why does Ade refuse Jerry's offer of shelter and work?",
        options: [
          { label: "A", text: "Jerry's money comes from armed robbery" },
          { label: "B", text: "Jerry refuses to feed him" },
          { label: "C", text: "Jerry has no place for him to sleep" },
          { label: "D", text: "Ade has already found a well-paid job" },
        ],
        answer: "A",
        explanation:
          "Jerry admits that his money comes from armed robbery and asks Ade to join him. Ade refuses, even though he needs food and shelter, because the offer conflicts with the values he and Jerry discussed earlier.",
      },
      {
        id: "wtw-5",
        stem: "What does Ade's phone accidentally record outside the hotel?",
        options: [
          { label: "A", text: "Dominic Otche admitting to a killing" },
          { label: "B", text: "Mrs Bunmi confessing to poisoning Clara" },
          { label: "C", text: "Clara's last conversation" },
          { label: "D", text: "Jerry planning another robbery" },
        ],
        answer: "A",
        explanation:
          "Ade switches on the recorder to distract himself with singing. The device also captures Dominic Otche admitting to a killing, and the recording later becomes evidence in Mrs Bunmi's trial.",
      },
      {
        id: "wtw-6",
        stem: "In Mrs Bunmi's analogy about marriage, what does water represent?",
        options: [
          { label: "A", text: "Love" },
          { label: "B", text: "Money" },
          { label: "C", text: "Children" },
          { label: "D", text: "Freedom" },
        ],
        answer: "A",
        explanation:
          "Water represents love and fruit represents a person's other qualities. Love helps a relationship grow, but character and compatibility decide what the couple can build.",
      },
      {
        id: "wtw-7",
        stem: "What condition does Ade treat in Mrs Deji in the final chapter?",
        options: [
          { label: "A", text: "Complete retinal detachment in both eyes" },
          { label: "B", text: "A broken leg" },
          { label: "C", text: "Loss of hearing" },
          { label: "D", text: "A heart condition" },
        ],
        answer: "A",
        explanation:
          "A B-scan confirms complete retinal detachment in both eyes after complications from endophthalmitis. Ade gives the five-hour operation a thirty per cent chance of restoring her sight.",
      },
    ],
  },
  {
    slug: "projectile-reading-room",
    kind: "article",
    title: "The Projectile Reading Room",
    kicker: "Article club · Physics",
    description:
      "One short article, one launch, three arguments. Read the piece, argue with the simulation, then answer the checkpoints.",
    premium: false,
    subject: "physics",
    topic: "kinematics",
    articleSlug: "projectile-two-stories",
    window: {
      startsAt: "2026-12-14",
      endsAt: "2027-01-03",
      label: "14 Dec 2026 – 3 Jan 2027",
      weeks: 3,
    },
    source: "Past Graph article · “Projectile motion is two separate stories”",
    licence: "Original Past Graph article. No third-party text is reproduced.",
    sections: [
      {
        title: "Why splitting works",
        heading: "Why splitting works",
        prompt: "Where does the shared clock enter the two independent calculations?",
        checkpoint: 0,
      },
      {
        title: "The formulas are a toolkit, not a chant",
        heading: "The three formulas worth memorising",
        prompt: "Which formula would you reach for if the question gives time of flight?",
        checkpoint: 1,
      },
      {
        title: "What JAMB actually asks",
        heading: "What JAMB actually tests",
        prompt: "Find one projectile question where the angle is hidden. What is the real unknown?",
        checkpoint: 2,
      },
    ],
  },
  {
    slug: "life-changer-reading-circle",
    kind: "book",
    title: "The Life Changer Reading Circle",
    kicker: "Archive book club · Literature in English (2022–2025)",
    description:
      "Archive circle for the 2022–2025 prescribed novel: Ummi's cautionary tales, the campus, the village, and the facts JAMB asked about. For the current 2027 text, open the Wounds to Wings circle.",
    premium: true,
    subject: "english",
    topic: "novel",
    literatureSlug: "the-life-changer",
    window: {
      startsAt: "2025-01-06",
      endsAt: "2025-02-16",
      label: "6 Jan – 16 Feb 2025 · archive",
      weeks: 6,
    },
    source: "Original Past Graph study notes from the English novel question bank",
    licence:
      "No passage from The Life Changer is reproduced. The notes are original analysis of facts already taught in the app's questions.",
    sections: [
      {
        title: "The frame",
        prompt: "Why does Omar's admission set the storytelling in motion?",
        checkpoint: 0,
      },
      {
        title: "Campus and village",
        prompt: "Keep the telling at home separate from the remembered campus: which is which?",
        checkpoint: 1,
      },
      {
        title: "Salma and consequence",
        prompt: "Which pattern in Salma's character makes her conduct case unsurprising?",
        checkpoint: 2,
      },
      {
        title: "Deception and the phone call",
        prompt: "Who answers Habib's call, and why does the mix-up matter?",
        checkpoint: 3,
      },
      {
        title: "Nine chapters, one voice",
        prompt: "Name the narrator and the number of chapters without looking back.",
        checkpoint: 4,
      },
    ],
  },
  {
    slug: "mole-bridge-circle",
    kind: "article",
    title: "The Mole Bridge Circle",
    kicker: "Article club · Chemistry",
    description:
      "A four-week stoichiometry circle: cross the bridge one plank at a time, then hunt the limiting-reagent trap in past questions.",
    premium: true,
    subject: "chemistry",
    topic: "stoichiometry",
    articleSlug: "mole-bridge",
    window: {
      startsAt: "2026-12-14",
      endsAt: "2027-01-10",
      label: "14 Dec 2026 – 10 Jan 2027",
      weeks: 4,
    },
    source: "Past Graph article · “The mole is a bridge, not a mystery”",
    licence: "Original Past Graph article. No third-party text is reproduced.",
    sections: [
      {
        title: "The three planks",
        heading: "The three planks of the bridge",
        prompt: "Which plank does a gas-volume question cross twice?",
        checkpoint: 0,
      },
      {
        title: "The limiting reagent",
        heading: "The limiting reagent trap",
        prompt: "Why must both reactants be converted to moles before comparing?",
        checkpoint: 1,
      },
      {
        title: "The worked pattern",
        heading: "A worked pattern",
        prompt: "Write the mole ratio for the water example without looking at the article.",
        checkpoint: 1,
      },
      {
        title: "What earns marks",
        heading: "What earns marks",
        prompt: "Which line would you write first under exam pressure, and why?",
        checkpoint: 2,
      },
    ],
  },
  {
    slug: "concord-clinic",
    kind: "article",
    title: "The Concord Clinic",
    kicker: "Article club · English Language",
    description:
      "Three weeks of subject-hunting: box the real subject, cross out the distractors, and stop letting a plural noun choose your verb.",
    premium: true,
    subject: "english",
    topic: "lexis-structure",
    articleSlug: "concord-find-subject",
    window: {
      startsAt: "2026-12-14",
      endsAt: "2027-01-03",
      label: "14 Dec 2026 – 3 Jan 2027",
      weeks: 3,
    },
    source: "Past Graph article · “Concord: find the subject before you pick the verb”",
    licence: "Original Past Graph article. No third-party text is reproduced.",
    sections: [
      {
        title: "The core move",
        heading: "The core move",
        prompt: "Box the subject in “The list of items ___ on the desk.” Which word decides the verb?",
        checkpoint: 0,
      },
      {
        title: "The recurring rules",
        heading: "The rules that recur most",
        prompt: "Why does “bread and butter is enough” take a singular verb?",
        checkpoint: 1,
      },
      {
        title: "The 20-second routine",
        heading: "A 20-second exam routine",
        prompt: "Run the routine on one JAMB concord question and write down each step.",
        checkpoint: 2,
      },
    ],
  },
];

export function clubBySlug(slug: string): Club | null {
  return CLUBS.find((club) => club.slug === slug) ?? null;
}

export function clubStatus(club: Club, now = new Date()): "upcoming" | "open" | "closed" {
  const start = new Date(`${club.window.startsAt}T00:00:00Z`);
  const end = new Date(`${club.window.endsAt}T23:59:59Z`);
  if (now < start) return "upcoming";
  if (now > end) return "closed";
  return "open";
}
