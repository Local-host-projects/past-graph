/**
 * Reading circles + checkpoint questions for the Literature notes.
 *
 * The 2027 set-text checkpoints were authored for Past Graph's reading circle
 * and recovered from the club catalogue (`lib/clubs.ts` before the clubs
 * rework). The archive novel's checkpoints come from the app's own English
 * novel question bank at read time. No publisher text is reproduced anywhere.
 */

export type LitCheckpoint = {
  id: string;
  stem: string;
  options: { label: string; text: string }[];
  answer: string;
  explanation: string;
};

export type ReadingCircle = {
  /** URL segment under /clubs/<slug> */
  slug: string;
  /** key into LITERATURE_TEXTS */
  literature: string;
  title: string;
  kicker: string;
  window: string;
  note: string;
};

export const READING_CIRCLES: Record<string, ReadingCircle> = {
  "wounds-to-wings-reading-circle": {
    slug: "wounds-to-wings-reading-circle",
    literature: "wounds-to-wings",
    title: "Wounds to Wings Reading Circle",
    kicker: "Book club · Literature in English · 2027 UTME set text",
    window: "7 Dec 2026 – 28 Feb 2027",
    note: "Chapter-by-chapter original notes for the 2027 set text, with seven checkpoint questions written for this circle.",
  },
  "life-changer-reading-circle": {
    slug: "life-changer-reading-circle",
    literature: "the-life-changer",
    title: "The Life Changer Reading Circle",
    kicker: "Archive book club · Literature in English · 2022–2025",
    window: "6 Jan – 16 Feb 2025 · archive",
    note: "Archive circle for the 2022–2025 prescribed novel. Chapter notes are original and checkpoints come from the English novel bank.",
  },
  "the-life-changer-reading-circle": {
    slug: "the-life-changer-reading-circle",
    literature: "the-life-changer",
    title: "The Life Changer Reading Circle",
    kicker: "Archive book club · Literature in English · 2022–2025",
    window: "6 Jan – 16 Feb 2025 · archive",
    note: "Archive circle for the 2022–2025 prescribed novel. Chapter notes are original and checkpoints come from the English novel bank.",
  },
};

/** 2027 set-text checkpoints (wtw-1 .. wtw-7). */
export const WTW_CHECKPOINTS: LitCheckpoint[] = [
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
      { label: "A", text: "A heart attack" },
      { label: "B", text: "A stroke" },
      { label: "C", text: "Asphyxia after a laryngospasm" },
      { label: "D", text: "Injuries from the crash" },
    ],
    answer: "C",
    explanation:
      "The autopsy identifies a physical cause: asphyxia after a laryngospasm blocked Mr Mike's airway. That finding answers Ade's fear that the zoo trip caused the death.",
  },
  {
    id: "wtw-3",
    stem: "Which study habit does Mr Fredrick teach Ade?",
    options: [
      { label: "A", text: "Reading only when he feels motivated" },
      { label: "B", text: "Waiting until he can afford full-time school" },
      { label: "C", text: "Memorising without a timetable" },
      { label: "D", text: "Setting small, specific and time-bound goals" },
    ],
    answer: "D",
    explanation:
      "Mr Fredrick teaches SMART goals: Specific, Measurable, Achievable, Relevant and Time-bound. Small daily reading keeps Ade moving while he hawks drinks.",
  },
  {
    id: "wtw-4",
    stem: "Why does Ade refuse Jerry's offer of shelter and work?",
    options: [
      { label: "A", text: "Jerry refuses to feed him" },
      { label: "B", text: "Jerry's money comes from armed robbery" },
      { label: "C", text: "Jerry has no place for him to sleep" },
      { label: "D", text: "Ade has already found a well-paid job" },
    ],
    answer: "B",
    explanation:
      "Jerry admits that his money comes from armed robbery and asks Ade to join him. Ade refuses, even though he needs food and shelter, because the offer conflicts with the values he and Jerry discussed earlier.",
  },
  {
    id: "wtw-5",
    stem: "What does Ade's phone accidentally record outside the hotel?",
    options: [
      { label: "A", text: "Mrs Bunmi confessing to poisoning Clara" },
      { label: "B", text: "Clara's last conversation" },
      { label: "C", text: "Dominic Otche admitting to a killing" },
      { label: "D", text: "Jerry planning another robbery" },
    ],
    answer: "C",
    explanation:
      "Ade switches on the recorder to distract himself with singing. The device also captures Dominic Otche admitting to a killing, and the recording later becomes evidence in Mrs Bunmi's trial.",
  },
  {
    id: "wtw-6",
    stem: "In Mrs Bunmi's analogy about marriage, what does water represent?",
    options: [
      { label: "A", text: "Money" },
      { label: "B", text: "Children" },
      { label: "C", text: "Freedom" },
      { label: "D", text: "Love" },
    ],
    answer: "D",
    explanation:
      "Water represents love and fruit represents a person's other qualities. Love helps a relationship grow, but character and compatibility decide what the couple can build.",
  },
  {
    id: "wtw-7",
    stem: "What condition does Ade treat in Mrs Deji in the final chapter?",
    options: [
      { label: "A", text: "A broken leg" },
      { label: "B", text: "Complete retinal detachment in both eyes" },
      { label: "C", text: "Loss of hearing" },
      { label: "D", text: "A heart condition" },
    ],
    answer: "B",
    explanation:
      "A B-scan confirms complete retinal detachment in both eyes after complications from endophthalmitis. Ade gives the five-hour operation a thirty per cent chance of restoring her sight.",
  },
];

export function checkpointsForLiterature(slug: string): LitCheckpoint[] {
  return slug === "wounds-to-wings" ? WTW_CHECKPOINTS : [];
}
