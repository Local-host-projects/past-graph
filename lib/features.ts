/**
 * Feature registry — the admin feature bar (REQ-029).
 *
 * This file is safe to import from client components: it contains only
 * definitions and pure helpers. Server-side resolution from the append-only
 * `events` ledger lives in `lib/features-server.ts`.
 */

export type FeatureGroup = "core" | "learning" | "labs" | "growth";

export type FeatureDef = {
  id: string;
  label: string;
  group: FeatureGroup;
  description: string;
  /** route prefix the flag controls; omitted for cross-cutting features */
  path?: string;
  defaultOn: boolean;
  /** shown in the admin catalogue as the newest batch */
  fresh?: boolean;
};

export const FEATURE_GROUPS: { id: FeatureGroup; label: string; blurb: string }[] = [
  { id: "core", label: "Core surfaces", blurb: "The doors a first visitor sees." },
  { id: "learning", label: "Learning loop", blurb: "Practice, connected content and study rituals." },
  { id: "labs", label: "Labs & worlds", blurb: "The newer constructed surfaces." },
  { id: "growth", label: "Growth & operations", blurb: "Launch, measurement and owner tools." },
];

export const FEATURE_DEFS: readonly FeatureDef[] = [
  {
    id: "practice",
    label: "Practice",
    group: "core",
    description: "The ranked question stream, constructive steps and replay.",
    path: "/practice",
    defaultOn: true,
  },
  {
    id: "feed",
    label: "Graph feed",
    group: "core",
    description: "The vertical reel that threads each question into its connected content.",
    path: "/feed",
    defaultOn: true,
  },
  {
    id: "videos",
    label: "Video hall",
    group: "core",
    description: "The video index, timestamp notes, quiz checkpoints and cinema.",
    path: "/videos",
    defaultOn: true,
  },
  {
    id: "articles",
    label: "Article shelf",
    group: "core",
    description: "Deep reads with simulated anchors and connected excerpts.",
    path: "/articles",
    defaultOn: true,
  },
  {
    id: "search",
    label: "Search",
    group: "core",
    description: "Cross-surface search over questions, videos, articles and sims.",
    path: "/search",
    defaultOn: true,
  },
  {
    id: "pathfinder",
    label: "Pathfinder",
    group: "core",
    description: "Course and subject-combination guidance.",
    path: "/pathfinder",
    defaultOn: true,
  },
  {
    id: "clubs",
    label: "Clubs",
    group: "learning",
    description: "Book/article circles, reading windows and checkpoint decks.",
    path: "/clubs",
    defaultOn: true,
  },
  {
    id: "sims",
    label: "Sims lab",
    group: "learning",
    description: "Live seeded simulations and the free local lab cards.",
    path: "/sims",
    defaultOn: true,
  },
  {
    id: "progress",
    label: "Progress",
    group: "learning",
    description: "The six-month trajectory and subject movement graph.",
    path: "/progress",
    defaultOn: true,
  },
  {
    id: "recap",
    label: "Monthly Wrapped",
    group: "learning",
    description: "The premium month-in-review built from the Backlog.",
    path: "/recap",
    defaultOn: true,
    fresh: true,
  },
  {
    id: "constructive",
    label: "Constructive steps",
    group: "learning",
    description: "Multi-step question construction and the full path log.",
    defaultOn: true,
  },
  {
    id: "field-kit",
    label: "Free field kit",
    group: "learning",
    description: "Rule, trap, drill and earned method on free questions.",
    defaultOn: true,
  },
  {
    id: "annotations",
    label: "Highlights & margin notes",
    group: "learning",
    description: "Select-to-highlight on every reading surface; device-local notes.",
    defaultOn: true,
  },
  {
    id: "collab",
    label: "Ask links",
    group: "learning",
    description: "Stable single-moment share links attached to a video moment or article passage.",
    path: "/ask",
    defaultOn: true,
  },
  {
    id: "collab-v2",
    label: "Share",
    group: "learning",
    description: "Tag article passages or sections and video timestamps with questions; gather every perspective on one shared wall, shared or private.",
    path: "/shares",
    defaultOn: true,
    fresh: true,
  },
  {
    id: "external-share",
    label: "External YouTube share",
    group: "learning",
    description: "Paste any YouTube link, preview it and attach questions.",
    path: "/share",
    defaultOn: true,
    fresh: true,
  },
  {
    id: "ambience",
    label: "Music room & ambience",
    group: "learning",
    description: "The Music Room, opt-in room scores, classical themes and jazz studies.",
    path: "/music",
    defaultOn: true,
  },
  {
    id: "cinema",
    label: "Landscape cinema",
    group: "learning",
    description: "Web-controlled 90° stage, flip, 100% video and 60/40 companion.",
    defaultOn: true,
    fresh: true,
  },
  {
    id: "mirror",
    label: "Live Document",
    group: "labs",
    description: "Live Document: an interactive artifact and its prose that change each other, with pinned claims, sources, portals and provenance.",
    path: "/live-document",
    defaultOn: true,
    fresh: true,
  },
  {
    id: "stories",
    label: "Animated stories",
    group: "labs",
    description: "Short animated stories with choices, subtitles and explanations across every subject.",
    defaultOn: true,
    fresh: true,
  },
  {
    id: "visual-maths",
    label: "Visual maths labs",
    group: "labs",
    description: "Pythagoras, logs, projectile and disc/shell constructions.",
    defaultOn: true,
  },
  {
    id: "exam-year-tags",
    label: "Exam-year relevance",
    group: "labs",
    description: "The year filter on videos and connected content.",
    defaultOn: true,
  },
  {
    id: "feature-rail",
    label: "Homepage feature rail",
    group: "growth",
    description: "Latest feature walkthrough plus the horizontal archive.",
    defaultOn: true,
    fresh: true,
  },
  {
    id: "pricing",
    label: "Premium checkout",
    group: "growth",
    description: "The two-plan pricing page and the checkout/verify flow.",
    path: "/pricing",
    defaultOn: true,
  },
  {
    id: "signup",
    label: "Account creation",
    group: "growth",
    description: "The visible create-account path and confirmation state.",
    path: "/signup",
    defaultOn: true,
  },
  {
    id: "admin",
    label: "Owner console",
    group: "growth",
    description: "The admin allowlist, growth charts, flags and audit trail.",
    path: "/admin",
    defaultOn: true,
  },
] as const;

export const DEFAULT_FLAGS: Record<string, boolean> = Object.fromEntries(
  FEATURE_DEFS.map((feature) => [feature.id, feature.defaultOn])
);

export type FeatureFlagState = {
  id: string;
  enabled: boolean;
  updatedAt?: string;
  actor?: string | null;
};

export type FeatureVideo = {
  id: string;
  title: string;
  description?: string;
  youtubeId: string;
  featureId?: string;
  createdAt: string;
  removed?: boolean;
};

export function featureById(id: string) {
  return FEATURE_DEFS.find((feature) => feature.id === id);
}

export function resolveFlags(overrides: Iterable<FeatureFlagState>): Record<string, boolean> {
  const flags = { ...DEFAULT_FLAGS };
  for (const override of overrides) {
    if (override.id in flags) flags[override.id] = override.enabled;
  }
  return flags;
}

/** True when the route is allowed by the current flag state. */
export function routeEnabled(pathname: string, flags: Record<string, boolean>): boolean {
  if (!pathname || pathname === "/") return true;
  const match = FEATURE_DEFS.find(
    (feature) => feature.path && (pathname === feature.path || pathname.startsWith(`${feature.path}/`))
  );
  if (!match) return true;
  return flags[match.id] !== false;
}

export function youtubeIdFromUrl(value: string): string | null {
  const raw = value.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    const allowed = new Set([
      "youtube.com",
      "m.youtube.com",
      "music.youtube.com",
      "youtu.be",
      "youtube-nocookie.com",
    ]);
    if (!allowed.has(host)) return null;
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = url.searchParams.get("v");
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") {
      return /^[a-zA-Z0-9_-]{11}$/.test(parts[1] ?? "") ? parts[1] : null;
    }
    return null;
  } catch {
    return null;
  }
}
