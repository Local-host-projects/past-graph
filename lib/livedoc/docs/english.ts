import { defineDoc, P } from "../simple";
import { C, prim, scene } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, levelOpts, sweepPlot } from "../patterns";
import { num, clamp } from "../fmt";

/** Natural duration for prose, e.g. "2 min 7 s". */
function duration(v: number) {
  const total = Math.max(0, Math.round(v));
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) return `${s} s`;
  return s === 0 ? `${m} min` : `${m} min ${s} s`;
}

/** Spare time reads as a budget verdict, including negative (overrun) values. */
function spareFmt(v: number) {
  if (Math.abs(v) < 0.5) return "right on the budget";
  return v > 0 ? `${duration(v)} spare` : `${duration(-v)} over`;
}

/** Standard Flesch band used in the prose; thresholds are the usual teaching cut-offs. */
function easeBand(v: number) {
  if (v > 80) return "easy";
  if (v >= 60) return "plain";
  if (v >= 50) return "slightly difficult";
  if (v >= 30) return "difficult";
  return "very difficult";
}

/* ------------------------------------------------------------------ */
/* 1. The comprehension clock (reading time budget)                    */
/* ------------------------------------------------------------------ */
const readingTimeBudget = defineDoc({
  slug: "reading-time-budget",
  title: "The comprehension clock",
  subject: "english",
  topic: "comprehension",
  subtitle: "Reading time, question time and an illustrative 15-minute budget",
  blurb: "Set passage length, reading pace and question load, then watch the clock and the spare time move.",
  about:
    "A teaching model of a timed comprehension passage. Reading time is passage words divided by reading speed; question time is the number of questions times the seconds allowed for each. The model compares their sum with a 900-second (15-minute) practice budget chosen to mimic a timed comprehension section. That budget is an authored teaching assumption, not an official JAMB timing rule.",
  params: {
    words: P.num("Passage length", 750, 120, 900, 10, (v) => `${v.toFixed(0)} words`),
    speed: P.num("Reading speed", 220, 120, 400, 5, (v) => `${v.toFixed(0)} wpm`),
    questions: P.num("Questions", 6, 3, 8, 1, (v) => `${v.toFixed(0)} questions`),
    secondsPerQuestion: P.num("Seconds per question", 50, 20, 90, 5, (v) => `${v.toFixed(0)} s`),
  },
  model: (p) => {
    const readingSeconds = (p.words / Math.max(1, p.speed)) * 60;
    const readingMinutes = readingSeconds / 60;
    const questionsSeconds = p.questions * p.secondsPerQuestion;
    const totalSeconds = readingSeconds + questionsSeconds;
    const totalMinutes = totalSeconds / 60;
    const spareSeconds = 900 - totalSeconds;
    const remainingMinutes = Math.max((900 - questionsSeconds) / 60, 0.05);
    const wordsPerMinuteNeeded = p.words / remainingMinutes;
    return {
      readingSeconds,
      readingMinutes,
      questionsSeconds,
      totalSeconds,
      totalMinutes,
      spareSeconds,
      wordsPerMinuteNeeded,
    };
  },
  entities: {
    readingSeconds: { label: "the reading block", fmt: duration },
    readingMinutes: { label: "the reading block in minutes", fmt: (v) => `${v.toFixed(1)} min` },
    questionsSeconds: { label: "the question block", fmt: duration },
    totalSeconds: { label: "the total time", fmt: duration },
    totalMinutes: { label: "the total time in minutes", fmt: (v) => `${v.toFixed(1)} min` },
    spareSeconds: { label: "the spare time against the 15-minute budget", fmt: spareFmt },
    wordsPerMinuteNeeded: { label: "the break-even pace for the budget", fmt: (v) => `${Math.round(v)} wpm` },
  },
  moves: [
    {
      id: "now.split",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["readingSeconds", "questionsSeconds", "totalSeconds", "spareSeconds"],
      entities: ["readingSeconds", "questionsSeconds", "totalSeconds", "spareSeconds"],
      say: (c) =>
        `The clock splits into [[#readingSeconds]] of reading and [[#questionsSeconds]] of answering, for [[#totalSeconds]] in total. The budget check reads [[#spareSeconds]].`,
      unpack: () => [
        "A comprehension paper is two clocks running at once: the time to take in the passage and the time to answer the questions. Adding them is the only honest way to compare the plan with a fixed budget.",
      ],
    },
    {
      id: "now.pace",
      section: "now",
      weight: 1.1,
      order: 2,
      para: 1,
      watch: ["readingMinutes", "wordsPerMinuteNeeded"],
      entities: ["readingMinutes", "wordsPerMinuteNeeded"],
      say: (c) =>
        `The reading block is [[#readingMinutes]]. The break-even pace for the 15-minute budget is [[#wordsPerMinuteNeeded]]; ${
          c.p.speed >= c.v("wordsPerMinuteNeeded")
            ? "the current pace is at or above it, so the plan fits"
            : "the current pace is below it, so the plan runs over unless you speed up"
        }.`,
    },
    {
      id: "now.load",
      section: "now",
      weight: 0.95,
      order: 3,
      para: 1,
      watch: ["questionsSeconds", "readingSeconds"],
      entities: ["questionsSeconds", "readingMinutes"],
      say: (c) => {
        const q = c.v("questionsSeconds");
        const r = c.v("readingSeconds");
        const lead =
          q > r ? "Question time is the larger block" : r > q ? "Reading is the larger block" : "The two blocks are level";
        return `${lead}: [[#questionsSeconds]] of answering against [[#readingMinutes]] of reading. Reading faster cannot shrink the question block; only fewer questions or less time per question can.`;
      },
    },
    {
      id: "mech.speed",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      watch: ["readingSeconds"],
      entities: ["readingSeconds"],
      say: (c) =>
        `Reading time is a rate equation: words ÷ speed × 60 seconds. At a fixed passage length, every extra word per minute divides the same word count by a larger number, so [[#readingSeconds]] falls as speed rises.`,
    },
    {
      id: "mech.questions",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 0,
      watch: ["questionsSeconds"],
      entities: ["questionsSeconds"],
      say: (c) =>
        `Question time is a product, not a rate: questions × seconds per question. It stays at [[#questionsSeconds]] when the reading speed changes, which is why a fast reader can still run out of time on a long question set.`,
    },
    {
      id: "mech.spare",
      section: "drivers",
      weight: 0.95,
      order: 3,
      para: 1,
      watch: ["spareSeconds", "wordsPerMinuteNeeded"],
      entities: ["spareSeconds", "wordsPerMinuteNeeded"],
      say: (c) =>
        `Spare time is the fixed budget minus the two blocks. When the total passes the budget, spare time goes negative and [[#wordsPerMinuteNeeded]] becomes the pace that would just break even.`,
    },
    shapMove("totalSeconds", (id) =>
      id === "words"
        ? "passage length"
        : id === "speed"
          ? "reading speed"
          : id === "questions"
            ? "the number of questions"
            : id === "secondsPerQuestion"
              ? "time per question"
              : id
    ),
    {
      id: "claim.speed",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["readingSeconds"],
      say: (c) => `Read 20 words per minute faster and the reading block would ${c.claim("speed-reading")}.`,
    },
    {
      id: "claim.questions",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["questionsSeconds"],
      say: (c) => `Add one more question and the question block would ${c.claim("more-questions")}.`,
    },
    {
      id: "claim.trim",
      section: "whatif",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["totalSeconds"],
      say: (c) => `Allow 10 seconds less per question and the total time would ${c.claim("tighter-answers")}.`,
    },
    {
      id: "claim.length",
      section: "whatif",
      weight: 0.85,
      order: 4,
      para: 1,
      entities: ["readingSeconds"],
      say: (c) => `Add 60 words to the passage and the reading block would ${c.claim("longer-passage")}.`,
    },
  ],
  claims: [
    {
      id: "speed-reading",
      label: "Reading time with a faster pace",
      mod: (p) => ({ ...p, speed: clamp(p.speed + 20, 120, 400) }),
      measure: (p, s) => s.readingSeconds,
      fmt: duration,
      why: (c) =>
        c.p.speed >= 400
          ? "The speed slider is already at its ceiling, so this experiment cannot shorten the reading block."
          : "Reading seconds = words ÷ speed × 60, so a higher speed divides the same word count by a larger number and lowers the reading time.",
    },
    {
      id: "more-questions",
      label: "Question time with one more question",
      mod: (p) => ({ ...p, questions: clamp(p.questions + 1, 3, 8) }),
      measure: (p, s) => s.questionsSeconds,
      fmt: duration,
      why: (c) =>
        c.p.questions >= 8
          ? "The question count is already at the top of the slider, so adding one is a no-op."
          : "Question time is questions × seconds per question; one more question adds one more answer slot.",
    },
    {
      id: "tighter-answers",
      label: "Total time with less time per question",
      mod: (p) => ({ ...p, secondsPerQuestion: clamp(p.secondsPerQuestion - 10, 20, 90) }),
      measure: (p, s) => s.totalSeconds,
      fmt: duration,
      why: (c) =>
        c.p.secondsPerQuestion <= 20
          ? "The per-question time is already at its minimum, so this change cannot trim the total further."
          : "The reading block is unchanged, and every question now takes ten seconds less, so the total falls.",
    },
    {
      id: "longer-passage",
      label: "Reading time with 60 more words",
      mod: (p) => ({ ...p, words: clamp(p.words + 60, 120, 900) }),
      measure: (p, s) => s.readingSeconds,
      fmt: duration,
      why: (c) =>
        c.p.words >= 900
          ? "The passage is already at its longest setting, so this addition is a no-op."
          : "At a fixed pace, reading time is proportional to word count; 60 more words means more time in the reading block.",
    },
  ],
  scenarios: [
    {
      id: "faster",
      label: "Faster reader",
      hint: "Reading speed +40 wpm (clamped at the ceiling)",
      mod: (p) => ({ ...p, speed: clamp(p.speed + 40, 120, 400) }),
      predict: [
        {
          id: "faster-spare",
          q: "The reader's pace is pushed up by 40 words per minute, as far as the slider allows. What happens to the spare time against the budget?",
          entity: "spareSeconds",
          opts: dirOpts(0.02, { up: "More spare time", down: "Less spare time", flat: "Spare time barely moves" }),
          why: (c) =>
            c.p.speed >= 400
              ? "The speed slider is already at its ceiling, so the reading block cannot shrink and spare time stays put."
              : "A faster pace shortens the reading block, so the same fixed budget leaves more spare time (or less overrun).",
        },
      ],
    },
    {
      id: "extra-questions",
      label: "More questions",
      hint: "Question count +2 (clamped at 8)",
      mod: (p) => ({ ...p, questions: clamp(p.questions + 2, 3, 8) }),
      predict: [
        {
          id: "extra-block",
          q: "The question count is pushed up by two, as far as the slider allows. What happens to the question block?",
          entity: "questionsSeconds",
          opts: dirOpts(0.02, {
            up: "The question block grows",
            down: "The question block shrinks",
            flat: "The question block barely moves",
          }),
          why: (c) =>
            c.p.questions >= 8
              ? "The question count is already at the top of the slider, so adding two is a no-op."
              : "Question time is questions × seconds per question; the added questions add answer slots.",
        },
      ],
    },
    {
      id: "trim",
      label: "Trim answer time",
      hint: "Up to 15 seconds less per question",
      mod: (p) => ({ ...p, secondsPerQuestion: clamp(p.secondsPerQuestion - 15, 20, 90) }),
      predict: [
        {
          id: "trim-total",
          q: "Each question is given up to 15 seconds less. What happens to the total time?",
          entity: "totalSeconds",
          opts: dirOpts(0.02, { up: "Total time rises", down: "Total time falls", flat: "Total time barely moves" }),
          why: (c) =>
            c.p.secondsPerQuestion <= 20
              ? "The per-question time is already at its minimum, so this change cannot trim the total further."
              : "The reading block is unchanged, and the questions now take less time each, so the total falls.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "budget-split",
      title: "The comprehension clock",
      source: "Past Graph model note",
      gist: "A timed comprehension paper splits into reading time and question time.",
      detail:
        "Reading time = passage words ÷ reading speed × 60 seconds. Question time = number of questions × seconds per question. The model compares their sum with a 900-second (15-minute) practice budget. That budget is an authored teaching assumption, not an official JAMB timing.",
      worked: (c) =>
        `With the current sliders the reading block is ${c.f("readingSeconds")} and the question block is ${c.f("questionsSeconds")}. Together they take ${c.f("totalSeconds")}; against the 900-second budget the check reads ${c.f("spareSeconds")}.`,
      liveIds: ["readingSeconds", "questionsSeconds", "totalSeconds", "spareSeconds"],
    }),
    noteImport({
      id: "pace-needed",
      title: "The pace needed to fit",
      source: "Standard reading-formula result",
      gist: "If a fixed window must hold the reading, divide the words by the minutes available.",
      detail:
        "After question time is set aside, the remaining seconds are (900 − question seconds). Convert that to minutes, then words ÷ minutes gives the words per minute needed. This is a rearrangement of the same rate equation, not a separate reading theory.",
      worked: (c) => {
        const left = 900 - c.v("questionsSeconds");
        return `The question block takes ${c.f("questionsSeconds")}, leaving ${Math.round(left)} s for reading. The passage's words divided by that remaining time give ${c.f("wordsPerMinuteNeeded")}.`;
      },
      liveIds: ["wordsPerMinuteNeeded", "questionsSeconds", "readingSeconds", "totalSeconds"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "speed",
      yEntity: "totalSeconds",
      title: "Total time against reading speed",
      xLabel: "Reading speed (wpm)",
      yLabel: "Total time",
      yMin: 0,
      yMax: 1200,
      yFmt: (v) => `${Math.round(v / 60)} min`,
      guides: [{ axis: "y", at: 900, label: "15 min budget", color: C.rose }],
      tableIds: ["readingSeconds", "questionsSeconds", "totalSeconds", "totalMinutes", "spareSeconds", "wordsPerMinuteNeeded"],
    }),
});

/* ------------------------------------------------------------------ */
/* 2. Readability with the Flesch formulas (lexis and structure)       */
/* ------------------------------------------------------------------ */
const readabilityFlesch = defineDoc({
  slug: "readability-flesch",
  title: "How hard is this passage?",
  subject: "english",
  topic: "lexis-structure",
  subtitle: "Flesch Reading Ease and Flesch–Kincaid on two sliders",
  blurb: "Stretch sentences, load up syllables and watch the readability scores move.",
  about:
    "A teaching model of the two standard Flesch readability formulas. Both use average sentence length and average syllables per word. Reading Ease puts a text on a difficulty scale where higher is easier; Flesch–Kincaid maps the same inputs to a US school grade. The formulas ignore meaning, so the bands are a rough guide to surface difficulty. The age-16 target is an illustrative comparison, not a JAMB standard.",
  params: {
    asl: P.num("Average sentence length", 18, 8, 35, 1, (v) => `${v.toFixed(0)} words`),
    spw: P.num("Syllables per word", 1.6, 1.1, 2.6, 0.05, (v) => v.toFixed(2)),
  },
  model: (p) => {
    const readingEase = 206.835 - 1.015 * p.asl - 84.6 * p.spw;
    const gradeLevel = 0.39 * p.asl + 11.8 * p.spw - 15.59;
    const syllablesPerSentence = p.asl * p.spw;
    const examLevelGap = gradeLevel - 16;
    return { readingEase, gradeLevel, syllablesPerSentence, examLevelGap };
  },
  entities: {
    readingEase: { label: "the Reading Ease score", fmt: num(1) },
    gradeLevel: { label: "the Flesch–Kincaid grade", fmt: num(1) },
    syllablesPerSentence: { label: "syllables per sentence", fmt: num(0) },
    examLevelGap: {
      label: "the gap to the age-16 target",
      fmt: (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} grades`,
    },
  },
  moves: [
    {
      id: "now.scores",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["readingEase", "gradeLevel"],
      entities: ["readingEase", "gradeLevel"],
      say: (c) =>
        `The passage scores [[#readingEase]] on the [[readingEase|Flesch Reading Ease]] scale, putting it in the ${easeBand(c.v("readingEase"))} band, with a Flesch–Kincaid grade of [[#gradeLevel]].`,
      unpack: () => [
        "The two scores share the same inputs but use different constants. Reading Ease is built so higher is easier; Flesch–Kincaid is built so the number looks like a US school grade.",
      ],
    },
    {
      id: "now.load",
      section: "now",
      weight: 1.05,
      order: 2,
      para: 1,
      watch: ["syllablesPerSentence"],
      entities: ["syllablesPerSentence"],
      say: (c) =>
        `Each sentence averages [[#syllablesPerSentence]] syllables — sentence length multiplied by syllables per word. Both formulas read those same two surface measures.`,
    },
    {
      id: "now.gap",
      section: "now",
      weight: 0.95,
      order: 3,
      para: 1,
      watch: ["examLevelGap"],
      entities: ["examLevelGap"],
      say: (c) => {
        const gap = c.v("examLevelGap");
        const where =
          Math.abs(gap) < 0.05 ? "right at the target" : gap > 0 ? "above the target" : "below the target";
        return `Against an illustrative age-16 reading target, the gap is [[#examLevelGap]]: ${where}.`;
      },
    },
    {
      id: "mech.sentences",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      watch: ["readingEase"],
      entities: ["readingEase"],
      say: (c) =>
        `Reading Ease subtracts 1.015 points for every extra word in a sentence, while Flesch–Kincaid adds 0.39 of a grade. Lengthening sentences therefore hurts ease faster than it raises the grade.`,
    },
    {
      id: "mech.syllables",
      section: "drivers",
      weight: 1.0,
      order: 2,
      para: 0,
      watch: ["readingEase", "gradeLevel"],
      entities: ["readingEase", "gradeLevel"],
      say: (c) =>
        `Syllables per word carry the heavier coefficient: 84.6 points per syllable in Reading Ease and 11.8 grades in Flesch–Kincaid. A vocabulary change therefore moves [[#readingEase]] much more than a one-word sentence trim.`,
    },
    {
      id: "mech.scale",
      section: "drivers",
      weight: 0.9,
      order: 3,
      para: 1,
      watch: ["readingEase"],
      entities: ["readingEase"],
      say: (c) =>
        `The score is not a percentage. It is a position on a difficulty scale: very simple text can climb above 100, and very dense text can fall below 0. Here the band is ${easeBand(c.v("readingEase"))}.`,
    },
    shapMove("readingEase", (id) => (id === "asl" ? "sentence length" : id === "spw" ? "syllables per word" : id)),
    {
      id: "claim.shorten-ease",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["readingEase"],
      say: (c) => `Shorten the average sentence by five words and Reading Ease would ${c.claim("shorten-ease")}.`,
    },
    {
      id: "claim.simplify-ease",
      section: "whatif",
      weight: 0.95,
      order: 2,
      para: 0,
      entities: ["readingEase"],
      say: (c) => `Use words with 0.3 fewer syllables each and Reading Ease would ${c.claim("simplify-ease")}.`,
    },
    {
      id: "claim.shorten-grade",
      section: "whatif",
      weight: 0.9,
      order: 3,
      para: 1,
      entities: ["gradeLevel"],
      say: (c) => `The same five-word trim would make the Flesch–Kincaid grade ${c.claim("shorten-grade")}.`,
    },
    {
      id: "claim.simplify-grade",
      section: "whatif",
      weight: 0.9,
      order: 4,
      para: 1,
      entities: ["gradeLevel"],
      say: (c) => `Simpler vocabulary would make the grade ${c.claim("simplify-grade")}.`,
    },
  ],
  claims: [
    {
      id: "shorten-ease",
      label: "Reading Ease with shorter sentences",
      mod: (p) => ({ ...p, asl: clamp(p.asl - 5, 8, 35) }),
      measure: (p, s) => s.readingEase,
      fmt: (v) => v.toFixed(1),
      why: (c) =>
        c.p.asl <= 8
          ? "The sentence-length slider is already at its minimum, so this trim cannot raise the score."
          : "Reading Ease subtracts 1.015 points for every word per sentence, so shortening sentences raises the score.",
    },
    {
      id: "simplify-ease",
      label: "Reading Ease with simpler vocabulary",
      mod: (p) => ({ ...p, spw: clamp(p.spw - 0.3, 1.1, 2.6) }),
      measure: (p, s) => s.readingEase,
      fmt: (v) => v.toFixed(1),
      why: (c) =>
        c.p.spw <= 1.1001
          ? "Syllables per word is already at its floor, so this change is a no-op."
          : "Each syllable per word costs 84.6 points, so simpler vocabulary raises the score.",
    },
    {
      id: "shorten-grade",
      label: "Flesch–Kincaid grade with shorter sentences",
      mod: (p) => ({ ...p, asl: clamp(p.asl - 5, 8, 35) }),
      measure: (p, s) => s.gradeLevel,
      fmt: (v) => v.toFixed(1),
      why: (c) =>
        c.p.asl <= 8
          ? "The sentence-length slider is already at its minimum, so this trim cannot lower the grade."
          : "Flesch–Kincaid adds 0.39 of a grade per word per sentence, so shortening sentences lowers the grade.",
    },
    {
      id: "simplify-grade",
      label: "Flesch–Kincaid grade with simpler vocabulary",
      mod: (p) => ({ ...p, spw: clamp(p.spw - 0.3, 1.1, 2.6) }),
      measure: (p, s) => s.gradeLevel,
      fmt: (v) => v.toFixed(1),
      why: (c) =>
        c.p.spw <= 1.1001
          ? "Syllables per word is already at its floor, so this change is a no-op."
          : "Each syllable per word adds 11.8 grades, so simpler vocabulary lowers the grade.",
    },
  ],
  scenarios: [
    {
      id: "simplify",
      label: "Simplify the vocabulary",
      hint: "Up to 0.3 fewer syllables per word",
      mod: (p) => ({ ...p, spw: clamp(p.spw - 0.3, 1.1, 2.6) }),
      predict: [
        {
          id: "sim-ease",
          q: "The vocabulary is simplified by up to 0.3 syllables per word. What happens to Reading Ease?",
          entity: "readingEase",
          opts: dirOpts(0.02, { up: "Easier to read", down: "Harder to read", flat: "Barely changes" }),
          why: (c) =>
            c.p.spw <= 1.1001
              ? "Syllables per word is already at its floor, so this change is a no-op."
              : "Reading Ease subtracts 84.6 points per syllable per word, so simpler words raise the score.",
        },
        {
          id: "sim-grade",
          q: "And what happens to the Flesch–Kincaid grade?",
          entity: "gradeLevel",
          opts: dirOpts(0.02, { up: "Grade rises", down: "Grade falls", flat: "Grade barely moves" }),
          why: (c) =>
            c.p.spw <= 1.1001
              ? "The vocabulary is already as simple as the slider allows."
              : "Flesch–Kincaid adds 11.8 grades per syllable per word, so simpler words lower the grade.",
        },
      ],
    },
    {
      id: "shorten",
      label: "Shorten the sentences",
      hint: "Up to eight fewer words per sentence",
      mod: (p) => ({ ...p, asl: clamp(p.asl - 8, 8, 35) }),
      predict: [
        {
          id: "short-ease",
          q: "The average sentence is shortened by up to eight words. What happens to Reading Ease?",
          entity: "readingEase",
          opts: dirOpts(0.02, { up: "Easier to read", down: "Harder to read", flat: "Barely changes" }),
          why: (c) =>
            c.p.asl <= 8
              ? "Sentences are already at the shortest setting, so this change is a no-op."
              : "Reading Ease subtracts 1.015 points per word per sentence, so shorter sentences raise the score.",
        },
        {
          id: "short-grade",
          q: "And what happens to the Flesch–Kincaid grade?",
          entity: "gradeLevel",
          opts: dirOpts(0.02, { up: "Grade rises", down: "Grade falls", flat: "Grade barely moves" }),
          why: (c) =>
            c.p.asl <= 8
              ? "Sentences are already at the shortest setting, so the grade cannot fall further."
              : "Flesch–Kincaid adds 0.39 of a grade per word per sentence, so shorter sentences lower the grade.",
        },
      ],
    },
    {
      id: "dense",
      label: "Dense academic prose",
      hint: "Long sentences, heavy vocabulary",
      mod: (p) => ({ ...p, asl: clamp(35, 8, 35), spw: clamp(2.4, 1.1, 2.6) }),
      predict: [
        {
          id: "dense-band",
          q: "This passage has very long sentences and heavy vocabulary. Which Reading Ease band does it land in?",
          entity: "readingEase",
          opts: levelOpts([
            { id: "easy", label: "Easy (above 80)", test: (after) => after > 80 },
            { id: "plain", label: "Plain (60–80)", test: (after) => after >= 60 && after <= 80 },
            { id: "slightly", label: "Slightly difficult (50–60)", test: (after) => after >= 50 && after < 60 },
            { id: "difficult", label: "Difficult (30–50)", test: (after) => after >= 30 && after < 50 },
            { id: "very", label: "Very difficult (below 30)", test: (after) => after < 30 },
          ]),
          why: (c) =>
            `With Reading Ease at [[#readingEase]] and a grade of [[#gradeLevel]], the text is in the ${easeBand(c.v("readingEase"))} band. Long sentences and multi-syllable words both push the score down.`,
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "reading-ease",
      title: "Flesch Reading Ease",
      source: "Standard reading-formula result",
      gist: "A score from sentence length and syllables per word; higher means easier.",
      detail:
        "Reading Ease = 206.835 − 1.015 × (words ÷ sentences) − 84.6 × (syllables ÷ words). The constants are Flesch's published coefficients. The score is an estimate of surface difficulty, not a measure of comprehension or interest.",
      worked: (c) =>
        `With ${c.p.asl.toFixed(0)} words per sentence and ${c.p.spw.toFixed(2)} syllables per word: 206.835 − 1.015 × ${c.p.asl.toFixed(0)} − 84.6 × ${c.p.spw.toFixed(2)} = ${c.f("readingEase")}.`,
      liveIds: ["readingEase", "syllablesPerSentence", "gradeLevel"],
    }),
    noteImport({
      id: "kincaid",
      title: "Flesch–Kincaid grade",
      source: "Standard reading-formula result",
      gist: "The same two inputs mapped to a US school grade.",
      detail:
        "Grade ≈ 0.39 × (words ÷ sentences) + 11.8 × (syllables ÷ words) − 15.59. A grade of 9 means roughly the reading level of a US ninth-grade text; it is not a claim about any particular student.",
      worked: (c) =>
        `With ${c.p.asl.toFixed(0)} words per sentence and ${c.p.spw.toFixed(2)} syllables per word: 0.39 × ${c.p.asl.toFixed(0)} + 11.8 × ${c.p.spw.toFixed(2)} − 15.59 = ${c.f("gradeLevel")}. Against the illustrative age-16 target the gap is ${c.f("examLevelGap")}.`,
      liveIds: ["gradeLevel", "examLevelGap", "readingEase"],
    }),
  ],
  artifact: (s, c) => {
    const W = 440;
    const H = 226;
    const prims: any[] = [];
    const x0 = 128;
    const x1 = 424;
    const easeLo = -50;
    const easeHi = 120;
    const ex = (v: number) => x0 + ((clamp(v, easeLo, easeHi) - easeLo) / (easeHi - easeLo)) * (x1 - x0);
    const gx = (v: number) => x0 + (clamp(v, 0, 30) / 30) * (x1 - x0);
    const band = (xa: number, xb: number, fill: string, opacity = 0.35) => {
      prims.push(prim.rect(xa, 48, Math.max(1, xb - xa), 16, { fill, opacity, stroke: "none" }));
    };
    band(x0, ex(30), C.rose, 0.28);
    band(ex(30), ex(50), C.zestSoft, 0.9);
    band(ex(50), ex(60), C.sand, 0.9);
    band(ex(60), ex(80), C.leaf, 0.45);
    band(ex(80), x1, C.leafDeep, 0.5);
    prims.push(prim.rect(x0, 48, x1 - x0, 16, { rx: 8, fill: "none", stroke: C.hair, sw: 1 }));
    prims.push(prim.text(16, 58, "Reading Ease", { size: 11, weight: 700, fill: C.ink }));
    const easeX = ex(s.readingEase);
    prims.push(prim.circle(easeX, 56, 6, { fill: C.ink, stroke: C.card, sw: 2 }));
    prims.push(prim.text(easeX, 41, c.f("readingEase"), { size: 10.5, weight: 700, anchor: "middle", mono: true }));
    prims.push(
      prim.text(16, 78, "bands: very difficult <30 · difficult 30–50 · slightly 50–60 · plain 60–80 · easy >80", {
        size: 8.5,
        fill: C.muted,
      })
    );

    prims.push(prim.text(16, 118, "Flesch–Kincaid grade", { size: 11, weight: 700, fill: C.ink }));
    const gradeBand = (xa: number, xb: number, fill: string, opacity = 0.35) => {
      prims.push(prim.rect(xa, 108, Math.max(1, xb - xa), 16, { fill, opacity, stroke: "none" }));
    };
    gradeBand(x0, gx(6), C.sky, 0.2);
    gradeBand(gx(6), gx(9), C.teal, 0.22);
    gradeBand(gx(9), gx(12), C.leaf, 0.4);
    gradeBand(gx(12), gx(16), C.zestSoft, 0.9);
    gradeBand(gx(16), x1, C.rose, 0.25);
    prims.push(prim.rect(x0, 108, x1 - x0, 16, { rx: 8, fill: "none", stroke: C.hair, sw: 1 }));
    prims.push(prim.line(gx(16), 104, gx(16), 132, { stroke: C.rose, sw: 1.4, dash: "4 4" }));
    const gradeX = gx(s.gradeLevel);
    prims.push(prim.circle(gradeX, 116, 6, { fill: C.ink, stroke: C.card, sw: 2 }));
    prims.push(prim.text(gradeX, 101, c.f("gradeLevel"), { size: 10.5, weight: 700, anchor: "middle", mono: true }));
    prims.push(prim.text(gx(16), 142, "16 target", { size: 8.5, fill: C.rose, anchor: "middle", weight: 600 }));
    [0, 8, 12, 30].forEach((v) => {
      prims.push(prim.text(gx(v), 142, String(v), { size: 8.5, fill: C.muted, anchor: "middle", mono: true }));
    });

    prims.push(prim.text(16, 170, `syllables per sentence: ${c.f("syllablesPerSentence")}`, { size: 10, fill: C.ink, weight: 600 }));
    prims.push(prim.text(16, 188, `gap to the age-16 target: ${c.f("examLevelGap")}`, { size: 10, fill: C.ink, weight: 600 }));
    prims.push(
      prim.text(16, 208, "Both scores read the same two inputs: sentence length and syllables per word.", {
        size: 9,
        fill: C.muted,
      })
    );
    return scene(W, H, prims, {
      title: "Readability scorecard",
      table: tableOf(c, ["readingEase", "gradeLevel", "syllablesPerSentence", "examLevelGap"]),
    });
  },
});

export const englishDocs = [readingTimeBudget, readabilityFlesch];
