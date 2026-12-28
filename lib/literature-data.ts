import { checkpointsForLiterature, type LitCheckpoint } from "./literature-circles";
import { getCompleteQuestions, getTopicQuestions } from "./clubs-server";

/**
 * Checkpoint questions for a literature text.
 *
 * Wounds to Wings has circle-authored checkpoints. The Life Changer reads
 * complete rows from the app's own English novel bank. The bank can blip or
 * time out, so this loader:
 *   1. reuses a short in-memory cache of the last good deck,
 *   2. retries the live read once within a bounded wait,
 *   3. falls back to a bundled snapshot of the same bank rows (ids, stems,
 *      options, answers and explanations copied from the live bank on
 *      2026-12-26) so the notes page always renders its full checkpoint deck.
 *
 * No publisher text is involved; these are Past Graph's own questions.
 */

const TLC_SNAPSHOT: LitCheckpoint[] = [
  {
    id: "8cfd3ff6-506f-44bb-ae62-cf897f509bc3",
    stem: "Salma's character in The Life Changer is best described as",
    options: [
      { label: "A", text: "humble and quiet" },
      { label: "B", text: "proud and outspoken" },
      { label: "C", text: "shy and withdrawn" },
      { label: "D", text: "unknown to the narrator" },
    ],
    answer: "B",
    explanation:
      "Salma is strikingly beautiful, self-assured to the point of arrogance, and says what she thinks — traits that drive her biggest troubles in the story. Character questions judge the pattern, not one scene.",
  },
  {
    id: "37da2279-a570-41e3-a19d-219781497862",
    stem: "The youngest of Ummi's children is...",
    options: [
      { label: "A", text: "Teemah" },
      { label: "B", text: "Bint" },
      { label: "C", text: "Jamila" },
      { label: "D", text: "Halima" },
    ],
    answer: "B",
    explanation: "Bint is the baby of the family, the youngest among Omar, Teemah and Jamila.",
  },
  {
    id: "bf4a0da7-fac8-4bc6-ac76-6cd51cbbd7bc",
    stem: "Teemah and Jamila are Ummi's...",
    options: [
      { label: "A", text: "sons" },
      { label: "B", text: "wards" },
      { label: "C", text: "nieces" },
      { label: "D", text: "daughters" },
    ],
    answer: "D",
    explanation: "They are the two girls among Ummi's four children, alongside Omar and little Bint.",
  },
  {
    id: "971782ff-d154-4b01-8ecc-9d3b8c6fbad8",
    stem: "The registrant whose flamboyant insolence becomes Ummi's cautionary exhibit is...",
    options: [
      { label: "A", text: "Tomiwa" },
      { label: "B", text: "Bint" },
      { label: "C", text: "Salma" },
      { label: "D", text: "Jamila" },
    ],
    answer: "C",
    explanation: "Salma's registration-day swagger supplies the mother with her sharpest warning story.",
  },
  {
    id: "c0c9262d-2090-4d03-bdd8-df7e159488fd",
    stem: "The lecturer encountered during Ummi's own registration was...",
    options: [
      { label: "A", text: "Dr Dabo" },
      { label: "B", text: "Dr Kabir" },
      { label: "C", text: "Dr Zaki" },
      { label: "D", text: "Dr Habib" },
    ],
    answer: "A",
    explanation: "Dr Dabo is the staff member who crosses Ummi's path as she registers on campus.",
  },
  {
    id: "7c7c5235-ff16-4d20-b93e-1f64ea9d2dd3",
    stem: "EMEC, before which Salma's case came, handles...",
    options: [
      { label: "A", text: "students' misconduct cases" },
      { label: "B", text: "admission quotas" },
      { label: "C", text: "scholarship awards" },
      { label: "D", text: "examination timetables" },
    ],
    answer: "A",
    explanation: "EMEC is the university committee that tries matters of student misconduct, such as Salma's.",
  },
  {
    id: "a601797c-ec1a-485c-a61b-a493fac5e6ec",
    stem: "Ummi herself once studied at...",
    options: [
      { label: "A", text: "ABU, Zaria" },
      { label: "B", text: "the University of Ibadan" },
      { label: "C", text: "the University of Lagos" },
      { label: "D", text: "the University of Nigeria, Nsukka" },
    ],
    answer: "A",
    explanation: "The campus experiences she retells are her own from Ahmadu Bello University, Zaria.",
  },
  {
    id: "5d1cc45a-c037-47b6-85d6-f854b2115bdb",
    stem: "Ummi spins her tales chiefly to...",
    options: [
      { label: "A", text: "frighten her children indoors" },
      { label: "B", text: "relive a lost romance" },
      { label: "C", text: "while away the evening" },
      { label: "D", text: "coach the children for realities ahead" },
    ],
    answer: "D",
    explanation: "Every episode is a preparation, arming the children for choices and trials that lie beyond home.",
  },
  {
    id: "cae5f777-97b0-4f8b-b7b0-1029b6f01f20",
    stem: "The caller in the phone mix-up episode is...",
    options: [
      { label: "A", text: "Kabir" },
      { label: "B", text: "Salim" },
      { label: "C", text: "Habib" },
      { label: "D", text: "Talle" },
    ],
    answer: "C",
    explanation: "It is Alhaji Habib whose dialled call reaches the wrong handset and triggers the mix-up.",
  },
  {
    id: "53b69a59-f4e2-43a6-ae69-29bd78f44113",
    stem: "Altogether, Ummi's children number...",
    options: [
      { label: "A", text: "three" },
      { label: "B", text: "five" },
      { label: "C", text: "six" },
      { label: "D", text: "four" },
    ],
    answer: "D",
    explanation: "Omar, Teemah, Jamila and Bint are the four children who gather for the family tales.",
  },
];

const TLC_CACHE_MS = 5 * 60_000;
const TLC_WAIT_MS = 7_000;
let tlcCache: { at: number; items: LitCheckpoint[] } | null = null;
let tlcInFlight: Promise<LitCheckpoint[]> | null = null;

function withDeadline<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (!done) {
        done = true;
        resolve(fallback);
      }
    }, ms);
    promise.then(
      (value) => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(value);
        }
      },
      () => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      }
    );
  });
}

async function readTlcFromBank(): Promise<LitCheckpoint[]> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const rows = await getTopicQuestions("english", "novel", 24);
    if (rows.length) {
      const full = await getCompleteQuestions(rows.map((r) => r.id));
      const deck = full
        .filter((q) => q.stem.trim() && q.options.length >= 2 && q.answer.trim() && q.explanation.trim())
        .slice(0, 10)
        .map((q) => ({
          id: q.id,
          stem: q.stem,
          options: q.options,
          answer: q.answer,
          explanation: q.explanation,
        }));
      if (deck.length >= TLC_SNAPSHOT.length) return deck;
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 350));
  }
  return [];
}

export async function loadLiteratureCheckpoints(slug: string): Promise<LitCheckpoint[]> {
  const direct = checkpointsForLiterature(slug);
  if (direct.length) return direct;
  if (slug !== "the-life-changer") return [];

  if (tlcCache && Date.now() - tlcCache.at < TLC_CACHE_MS) return tlcCache.items;
  if (!tlcInFlight) {
    tlcInFlight = withDeadline(readTlcFromBank(), TLC_WAIT_MS, [])
      .then((items) => {
        if (items.length) {
          tlcCache = { at: Date.now(), items };
          return items;
        }
        /* Live bank blipped or came back short: keep the full deck usable. */
        return tlcCache?.items?.length ? tlcCache.items : TLC_SNAPSHOT;
      })
      .finally(() => {
        tlcInFlight = null;
      });
  }
  return tlcInFlight;
}
