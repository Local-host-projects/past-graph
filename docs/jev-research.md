# JEV research — TypeSafe System One

Date: 2026-12-07. Status: research complete; integration not wired (no API key).

## What JEV is

JEV is **Jev**, the flagship model from [TypeSafe AI](https://typesafe.ai), not a
Vercel product or a typo. It is a *System One* model: you send a `state` plus
typed questions, and it returns typed answers and probabilities instead of
generated text. The intended use is a decision inside software, not a chat.

Official material:

- Introduction: <https://docs.typesafe.ai/introduction>
- Models: <https://docs.typesafe.ai/models>
- API / OpenAPI: <https://docs.typesafe.ai/api>
- JavaScript SDK: <https://docs.typesafe.ai/sdk/javascript>
- Pricing: <https://typesafe.ai/pricing>

## API shape

- Endpoint: `POST https://api.typesafe.ai/v1/systemone`
- Auth: `Authorization: Bearer <TYPESAFE_API_KEY>`; keys come from
  <https://console.typesafe.ai/keys>.
- Request: `{ model, state, questions }`. `state` can be a string, object, or
  array. Each question has a name chosen by the caller; the response uses the
  same name.
- Primitives:
  - `noul` — probability of yes/true, `0..1`.
  - `choice` — one named option, plus `confidence` and probabilities for every
    option.
  - `score` — expected score over an ordered rubric, plus `confidence`,
    `legend`, and per-level probabilities.
  - `box` — image coordinates (requires the images danger-zone header).
- Models: `jev-1.14.0` (latest as of 2026-10-14; adds `box`) and `jev-1.13.0`.
  Alias `jev-latest` also exists. Pin the explicit model in production so a
  silent alias move cannot change decisions.
- Context: 64k per request, 32k per question.
- SDK: `npm install @typesafe-ai/sdk` (Node 22+), or plain `fetch`; the REST
  body is small enough that the app does not need the SDK on the client.

## Price and free access

- **$0.042 per million input tokens; output tokens are free** (pay as you go).
- A feed/step decision is roughly 1k input tokens including state and questions,
  so 10,000 decisions cost about **$0.42**. Even 1M decisions cost about $42.
- The public pricing page does not advertise a free tier. Free Vercel credits
  cover Vercel hosting/compute, **not** TypeSafe API usage. There is no documented
  Vercel↔TypeSafe credit bridge, so the app must not assume one.
- Consequence: JEV is cheap enough to try, but it stays **off the critical
  path** until an API key and a spending limit exist. Every integration keeps a
  deterministic local fallback.

## Use in Past Graph

### 1. Feed ranking

Today `/api/feed` blends mastery gap, year freshness, difficulty fit,
constructiveness, and a premium penalty, then applies diversity rules. JEV fits
as a *re-ranker over an already filtered candidate set*, not as a generator:

- State: compact JSON for the learner (recent subjects/topics, accuracy,
  step-slip rate, recency, premium), the candidate list (id, subject, topic,
  kind, difficulty, year), and the current session context.
- Question: `choice` over candidate ids, with criteria describing "next best
  use of this learner's time".
- Code still enforces the hard filters, diversity rules, premium allowlist, and
  free shelf. If JEV is unavailable or confidence is low, keep the existing
  deterministic score.
- Log the chosen id, probabilities, model, and fallback path for inspection.

### 2. Decision selection (step moves)

`lib/step-moves.ts` already derives concrete next moves. JEV should choose
among those candidates, never invent content:

- State: stem, current step title/content, previous landed step, and the
  candidate move titles/contents/why.
- Question: `choice` over `right`, `wrong-0`, `wrong-1`, with criteria for
  "the earned next move" versus "a plausible student error".
- Safety: discard any JEV answer that is not one of the supplied keys. The
  correct move is already known, so JEV is only allowed to order/select wrong
  distractors or decide which step to surface next. A wrong JEV answer must
  never change the answer key.
- Because the candidate list is authored/derived, a no-JEV run still produces
  the same kind of screen.

### 3. Role-play / simulation characters

JEV is a good fit for a character's next *decision* in a fixed world:

- State: world facts, visible state, character goals, available actions.
- Question: `choice` over actions, or `score` for an emotional/urgency dial.
- The world engine applies the chosen action deterministically and validates
  it against the simulation rules.

### Determinism and replay

JEV returns probabilities; the docs do not promise bit-identical answers across
calls. To satisfy the "same input, same character move" requirement:

1. Pin `model: "jev-1.14.0"`.
2. Hash `(model, state, questions)` and cache the full response (Supabase table
   or local JSON) before applying it.
3. Sample the action from the returned probabilities with a seeded PRNG whose
   seed is the same hash. The sampling is ours and deterministic.
4. On replay, read the cached response; never re-ask for the same hash.
5. If the call fails, times out, or confidence is below threshold, use the
   authored fallback and record `source: "fallback"`.

This keeps the role-play inspectable: the state, candidate set, probabilities,
seed, chosen action, model, and cache key are all logged.

## Proposed environment and adapter

```env
# Server-only. Never expose through NEXT_PUBLIC_*.
TYPESAFE_API_KEY=
# Optional override; default pinned model.
TYPESAFE_MODEL=jev-1.14.0
# Feature flag: keep JEV off until a key and spend cap exist.
JEV_ENABLED=0
```

Adapter contract (server-only, plain `fetch`, no SDK required):

```ts
type JevChoice = {
  choice: string;
  confidence: number;
  probabilities: Record<string, number>;
};

type JevResult =
  | { ok: true; model: string; answer: JevChoice; usage: { input_tokens: number; output_tokens: number } }
  | { ok: false; reason: "disabled" | "no-key" | "timeout" | "http" | "invalid" };
```

The adapter should:

- return `{ ok: false, reason: "disabled" }` immediately when `JEV_ENABLED` is
  not `1`;
- never log the key or full learner state;
- cap timeout at ~2.5s and input at the configured token budget;
- validate `choice` against the supplied keys;
- leave ranking/step/role-play callers on their existing deterministic path
  when `ok` is false.

## Open items

- Obtain a TypeSafe API key and confirm whether the console grants trial
  credits. The pricing page only documents pay-as-you-go.
- Confirm rate limits for the pay-as-you-go plan in the console.
- Decide the monthly spend cap (start at the equivalent of a few dollars).
- Add the cache table/migration before enabling `JEV_ENABLED=1`.
- Do not put JEV on the answer key, premium entitlement, or payment path.
