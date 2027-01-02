// Validate authored animated stories against the bundled story engine.
// Usage: node scripts/validate-stories.mjs [files or directories ...]
import fs from "node:fs";
import path from "node:path";
import * as lib from "../lib/story-engine/library/index.js";
import { validate, videoPath, questions } from "../lib/story-engine/core/story.js";

const SUBJECTS = new Set([
  "English Language",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Economics",
  "Government",
  "Literature in English",
  "Geography",
  "Commerce",
  "Financial Accounting",
  "Agricultural Science",
  "Christian Religious Studies",
  "Civic Education",
]);

const args = process.argv.slice(2);
const defaultDir = "lib/story-data";
const inputs = args.length ? args : [defaultDir];

function expand(input) {
  const full = path.resolve(input);
  if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
    return fs
      .readdirSync(full)
      .filter((name) => name.endsWith(".json"))
      .sort()
      .map((name) => path.join(full, name));
  }
  return [full];
}

const files = inputs.flatMap(expand);
const seenIds = new Set();
let bad = 0;
let totalStories = 0;
let totalQuestions = 0;

for (const file of files) {
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    bad += 1;
    console.error("FAIL", file, "invalid JSON:", error.message);
    continue;
  }
  const stories = Array.isArray(parsed) ? parsed : [parsed];
  for (const story of stories) {
    totalStories += 1;
    const label = `${file}#${story?.id ?? "missing-id"}`;
    const errors = validate(story, lib, {});
    if (!SUBJECTS.has(story?.subject)) {
      errors.push(`subject "${story?.subject}" is not a canonical subject name`);
    }
    if (typeof story?.id !== "string" || !/^[a-z0-9][a-z0-9-]{2,60}$/.test(story.id)) {
      errors.push("id must be lowercase letters, digits and hyphens (3-61 chars)");
    } else if (seenIds.has(story.id)) {
      errors.push(`duplicate story id "${story.id}"`);
    } else {
      seenIds.add(story.id);
    }
    const actions = Object.values(story?.nodes ?? {}).reduce(
      (sum, node) => sum + (Array.isArray(node?.do) ? node.do.length : 0),
      0
    );
    if (actions < 2) errors.push("story needs at least 2 animation actions (pose, move, sticker, label…)");
    if (!errors.length) {
      const qs = questions(story);
      totalQuestions += qs.length;
      console.log("OK  ", label, `${videoPath(story, {}).total.toFixed(1)}s`, `${qs.length} question${qs.length === 1 ? "" : "s"}`);
    } else {
      bad += 1;
      console.error("FAIL", label);
      for (const error of errors) console.error("  -", error);
    }
  }
}

console.log(`\n${totalStories} stories, ${totalQuestions} questions, ${bad} failure(s).`);
process.exit(bad ? 1 : 0);
