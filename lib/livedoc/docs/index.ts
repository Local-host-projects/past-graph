/**
 * Live Document registry: every authored document, grouped by JAMB subject.
 * This is the single list used by routes, the AI endpoint and validation.
 */
import type { LiveDocConfig } from "../types";
import { biologyDocs } from "./biology";
import { chemistryDocs } from "./chemistry";
import { economicsDocs } from "./economics";
import { englishDocs } from "./english";
import { literatureDocs } from "./literature";
import { physicsDocs } from "./physics";
import { mathematicsDocs } from "./mathematics";
import { agricDocs } from "./agric";
import { governmentDocs } from "./government";
import { geographyDocs } from "./geography";
import { commerceDocs } from "./commerce";
import { accountingDocs } from "./accounting";
import { crsDocs } from "./crs";
import { civicDocs } from "./civic";

export type SubjectMeta = { id: string; label: string; order: number };

export const SUBJECTS: SubjectMeta[] = [
  { id: "biology", label: "Biology", order: 1 },
  { id: "chemistry", label: "Chemistry", order: 2 },
  { id: "physics", label: "Physics", order: 3 },
  { id: "mathematics", label: "Mathematics", order: 4 },
  { id: "economics", label: "Economics", order: 5 },
  { id: "english", label: "English Language", order: 6 },
  { id: "government", label: "Government", order: 7 },
  { id: "literature", label: "Literature in English", order: 8 },
  { id: "geography", label: "Geography", order: 9 },
  { id: "commerce", label: "Commerce", order: 10 },
  { id: "accounting", label: "Accounting", order: 11 },
  { id: "agric", label: "Agricultural Science", order: 12 },
  { id: "crs", label: "Christian Religious Studies", order: 13 },
  { id: "civic", label: "Civic Education", order: 14 },
];

const subjectLabel = (id: string) => SUBJECTS.find((s) => s.id === id)?.label || id;

export const ALL_DOCS: LiveDocConfig[] = [
  ...biologyDocs,
  ...chemistryDocs,
  ...economicsDocs,
  ...englishDocs,
  ...literatureDocs,
  ...physicsDocs,
  ...mathematicsDocs,
  ...agricDocs,
  ...governmentDocs,
  ...geographyDocs,
  ...commerceDocs,
  ...accountingDocs,
  ...crsDocs,
  ...civicDocs,
];

export function docBySlug(slug: string): LiveDocConfig | null {
  return ALL_DOCS.find((d) => d.slug === slug) || null;
}

export function docsBySubject(): { id: string; label: string; docs: LiveDocConfig[] }[] {
  return SUBJECTS.map((s) => ({
    id: s.id,
    label: subjectLabel(s.id),
    docs: ALL_DOCS.filter((d) => d.subject === s.id),
  })).filter((g) => g.docs.length > 0);
}

export function topicLabel(topic: string): string {
  return topic
    .split("-")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

export function subjectLabelOf(id: string): string {
  return subjectLabel(id);
}
