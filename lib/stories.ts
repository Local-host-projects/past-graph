/**
 * Bundled animated stories (authored curriculum-aligned original content).
 *
 * Story bodies are loaded only on the server; client components read the
 * lightweight `lib/story-index.ts` metadata or fetch a story from
 * `/api/stories/[id]`.
 */
import accounting from "./story-data/accounting.json";
import agric from "./story-data/agric.json";
import biology from "./story-data/biology.json";
import chemistry from "./story-data/chemistry.json";
import civic from "./story-data/civic.json";
import commerce from "./story-data/commerce.json";
import crs from "./story-data/crs.json";
import economics from "./story-data/economics.json";
import english from "./story-data/english.json";
import geography from "./story-data/geography.json";
import government from "./story-data/government.json";
import literature from "./story-data/literature.json";
import maths from "./story-data/maths.json";
import physics from "./story-data/physics.json";
import type { Story } from "./story-engine/types";
import { STORY_INDEX, storySummary, type StorySummary } from "./story-index";

const asStories = (rows: unknown): Story[] => rows as Story[];

export const ALL_STORIES: Story[] = [
  ...asStories(accounting),
  ...asStories(agric),
  ...asStories(biology),
  ...asStories(chemistry),
  ...asStories(civic),
  ...asStories(commerce),
  ...asStories(crs),
  ...asStories(economics),
  ...asStories(english),
  ...asStories(geography),
  ...asStories(government),
  ...asStories(literature),
  ...asStories(maths),
  ...asStories(physics),
];

const storyByIdMap = new Map(ALL_STORIES.map((s) => [s.id, s]));

export function storyById(id: string): Story | null {
  return storyByIdMap.get(id) ?? null;
}

export function storySummaryById(id: string): StorySummary | null {
  return storySummary(id);
}

export function storySummaries(subjectSlug?: string | null): StorySummary[] {
  const slug = subjectSlug?.trim();
  if (!slug || slug === "all") return [...STORY_INDEX];
  return STORY_INDEX.filter((s) => s.subject_slug === slug);
}

/** Feed items for the ranker: one animated story slide per authored story. */
export function storyFeedItems(): Array<{ key: string; item: Record<string, unknown> }> {
  return STORY_INDEX.map((s) => ({
    key: `s:${s.id}`,
    item: {
      id: s.id,
      subject_slug: s.subject_slug,
      topic_slug: s.topic_slug,
      title: s.title,
      kicker: "Animated story",
      kind: "story",
      topic: s.topic,
    },
  }));
}
