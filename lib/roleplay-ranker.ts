/**
 * Optional role-play ranker (REQ-036).
 *
 * The symbolic engine in `lib/roleplay.ts` remains the only rules engine:
 * `applyAction` validates every move and the authored order is the fallback.
 * This module only asks an external ranker to re-order the *already eligible*
 * authored player moves. It never creates actions, facts or effects.
 *
 * Provider contract
 * -----------------
 * The app posts one JSON object to an adapter URL supplied by the owner:
 *
 *   {
 *     task: "rank_roleplay_actions",
 *     model: string | null,
 *     input: RoleplayRankInput
 *   }
 *
 * The adapter returns JSON in one of these shapes:
 *
 *   { "order": ["action-id", ...] }
 *   { "ranking": ["action-id", ...] }
 *   { "output": ["action-id", ...] }
 *   { "choices": [{ "message": { "content": "{\"order\":[...]}" } }] }
 *   { "output_text": "{\"order\":[...]}" }
 *
 * `JEV_API_URL` / `USL_API_URL` must point at an adapter that translates the
 * provider's real request. The app deliberately does not guess provider
 * endpoints or payloads. Keys are server-only; nothing is sent when the URL or
 * key is missing.
 */

export type RankerProvider = "jev" | "usl" | "custom";

export type RoleplayRankInput = {
  scenarioId: string;
  scenarioTitle: string;
  actorId: "player";
  day: number;
  turn: number;
  facts: string[];
  meters: Record<string, number>;
  candidates: {
    actionId: string;
    title: string;
    brief: string;
    tags: string[];
    eligible: boolean;
  }[];
};

export type RankerOutcome = {
  /** false when no adapter/key is configured — callers keep the authored order */
  enabled: boolean;
  provider: RankerProvider | null;
  model: string | null;
  /** ranked action ids, always a permutation of the supplied candidates */
  order: string[];
  /** true when the provider answer was usable */
  remote: boolean;
  note: string;
};

type Config = {
  provider: RankerProvider;
  url: string;
  key: string;
  model: string | null;
};

const TIMEOUT_MS = 6500;

function readEnv(name: string): string {
  return (process.env[name] ?? "").trim();
}

/** First complete pair wins: provider-specific JEV/USL, then the generic pair. */
export function readRankerConfig(): Config | null {
  const genericUrl = readEnv("ROLEPLAY_RANKER_URL");
  const genericKey = readEnv("ROLEPLAY_RANKER_KEY");
  const genericProvider = (readEnv("ROLEPLAY_RANKER_PROVIDER") || "custom") as RankerProvider;

  if (genericUrl && genericKey) {
    return {
      provider: ["jev", "usl", "custom"].includes(genericProvider) ? genericProvider : "custom",
      url: genericUrl,
      key: genericKey,
      model: readEnv("ROLEPLAY_RANKER_MODEL") || null,
    };
  }

  const jevUrl = readEnv("JEV_API_URL");
  const jevKey = readEnv("JEV_API_KEY");
  if (jevUrl && jevKey) {
    return { provider: "jev", url: jevUrl, key: jevKey, model: readEnv("JEV_MODEL") || null };
  }

  const uslUrl = readEnv("USL_API_URL");
  const uslKey = readEnv("USL_API_KEY");
  if (uslUrl && uslKey) {
    return { provider: "usl", url: uslUrl, key: uslKey, model: readEnv("USL_MODEL") || null };
  }

  return null;
}

export function rankerEnabled(): boolean {
  return readRankerConfig() !== null;
}

function extractOrder(payload: unknown): string[] {
  if (!payload || typeof payload !== "object") return [];
  const value = payload as Record<string, unknown>;

  const direct = [value.order, value.ranking, value.output, value.actions]
    .find((candidate) => Array.isArray(candidate)) as unknown[] | undefined;
  if (direct) {
    return direct.filter((item): item is string => typeof item === "string");
  }

  const content: string =
    typeof value.output_text === "string"
      ? value.output_text
      : (() => {
          const choices = value.choices;
          if (!Array.isArray(choices)) return "";
          const first = choices[0] as any;
          return typeof first?.message?.content === "string" ? first.message.content : "";
        })();

  if (!content) return [];
  try {
    const parsed = JSON.parse(content) as Record<string, unknown>;
    const fromJson = [parsed.order, parsed.ranking, parsed.output, parsed.actions]
      .find((candidate) => Array.isArray(candidate)) as unknown[] | undefined;
    return fromJson ? fromJson.filter((item): item is string => typeof item === "string") : [];
  } catch {
    /* some adapters return a comma-separated list; do not over-parse an error */
    return content
      .split(/[,\s]+/)
      .map((id) => id.trim())
      .filter(Boolean);
  }
}

function cleanOrder(order: string[], known: string[], base: string[]): string[] {
  const seen = new Set<string>();
  const next: string[] = [];
  for (const id of order) {
    if (!known.includes(id) || seen.has(id)) continue;
    seen.add(id);
    next.push(id);
  }
  for (const id of base) {
    if (seen.has(id)) continue;
    seen.add(id);
    next.push(id);
  }
  return next;
}

/**
 * Ask the optional ranker. Never throws: a timeout, non-2xx, malformed body or
 * missing config returns the supplied base order with `remote: false`.
 */
export async function rankRoleplayActions(
  input: RoleplayRankInput,
  baseOrder: string[]
): Promise<RankerOutcome> {
  const config = readRankerConfig();
  if (!config) {
    return {
      enabled: false,
      provider: null,
      model: null,
      order: baseOrder,
      remote: false,
      note: "No ranker configured — the authored symbolic order stands.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(config.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.key}`,
      },
      body: JSON.stringify({
        task: "rank_roleplay_actions",
        model: config.model,
        input,
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      return {
        enabled: true,
        provider: config.provider,
        model: config.model,
        order: baseOrder,
        remote: false,
        note: `Ranker answered ${res.status}; authored order kept.`,
      };
    }
    const payload = (await res.json()) as unknown;
    const known = input.candidates.map((candidate) => candidate.actionId);
    const order = cleanOrder(extractOrder(payload), known, baseOrder);
    const used = extractOrder(payload).length > 0;
    return {
      enabled: true,
      provider: config.provider,
      model: config.model,
      order,
      remote: used,
      note: used
        ? `Optional ${config.provider.toUpperCase()} ranker re-ordered eligible moves.`
        : "Ranker returned no usable order; authored order kept.",
    };
  } catch {
    return {
      enabled: true,
      provider: config.provider,
      model: config.model,
      order: baseOrder,
      remote: false,
      note: "Ranker timed out or was unreachable; authored order kept.",
    };
  } finally {
    clearTimeout(timer);
  }
}
