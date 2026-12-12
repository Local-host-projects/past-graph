# Role-play ranker — USL/JEV adapter contract (REQ-036)

Status: **adapter built, provider parked.** The deterministic engine is live.
No provider key is present in this repository, and no key has been invented.
Until the owner supplies a real adapter URL and key, `/api/roleplay/rank`
answers `{ "enabled": false }` and every role-play keeps its authored order.

## What is integrated

| Piece | Where | Role |
|---|---|---|
| Symbolic engine | `lib/roleplay.ts` | The **only** rules engine. `applyAction` validates every move; facts, meters and effects never come from a model. |
| Optional ranker | `lib/roleplay-ranker.ts` | Re-orders **already eligible** authored player moves. Missing config, timeout, non-2xx or malformed JSON all fall back to the authored order. |
| Server endpoint | `app/api/roleplay/rank/route.ts` | Rebuilds a safe `World` from the scenario registry, verifies eligibility, then calls the adapter. Unknown scenario ids are rejected. |
| Board | `components/sims/RoleplayRoom.tsx` | Displays the ranked order only when `remote: true`; the hint says “Room reading by JEV … authored rules”. |

The ranker can never:

- create an action, fact, effect, meter change or ending;
- make an ineligible move selectable;
- replace `applyAction` as the validator;
- run on a finished sitting;
- receive a provider key from the browser.

## Environment variables

Set these in the server environment (Cloudflare/Next), never in `NEXT_PUBLIC_*`.

| Variable | Required | Meaning |
|---|---|---|
| `ROLEPLAY_RANKER_URL` | one pair | HTTPS adapter endpoint that accepts the contract below. |
| `ROLEPLAY_RANKER_KEY` | one pair | Bearer secret issued by the provider or your proxy. |
| `ROLEPLAY_RANKER_PROVIDER` | optional | `jev`, `usl` or `custom`. Default `custom`. |
| `ROLEPLAY_RANKER_MODEL` | optional | Model id passed through to the adapter. |
| `JEV_API_URL` / `JEV_API_KEY` / `JEV_MODEL` | alternative | Preferred when the generic pair is absent. |
| `USL_API_URL` / `USL_API_KEY` / `USL_MODEL` | alternative | Preferred when the generic pair and JEV pair are absent. |

Resolution order: generic pair → JEV pair → USL pair. The first complete pair
wins. A URL without a key (or the reverse) is treated as **not configured**.

### Where keys come from

- **JEV** is TypeSafe AI's System One model. A key must be issued by TypeSafe AI
  to the owner's account. There is no public self-serve key and none is checked
  into this repository.
- **USL** could not be confirmed as a public API system. It is therefore not
  hard-coded, not guessed and not enabled. If the owner has USL documentation,
  point `USL_API_URL` at an adapter and put the issued secret in
  `USL_API_KEY`; the app will use it through the same contract.

The app deliberately does **not** ship a guessed provider URL or payload.
Provider-specific translation belongs in the adapter you control, so a provider
API change cannot break the board's rules.

## Adapter request

`POST` to the configured URL with:

```http
Authorization: Bearer <ROLEPLAY_RANKER_KEY>
Content-Type: application/json
```

```json
{
  "task": "rank_roleplay_actions",
  "model": "provider-model-id-or-null",
  "input": {
    "scenarioId": "committee-room",
    "scenarioTitle": "The committee room",
    "actorId": "player",
    "day": 3,
    "turn": 5,
    "facts": ["hearing", "costed"],
    "meters": { "support": 54, "fiscal": 61 },
    "candidates": [
      {
        "actionId": "report-bill",
        "title": "Report the bill to the House",
        "brief": "Close the committee and send a clean, costed, amended bill to the floor.",
        "tags": ["procedure"],
        "eligible": true
      }
    ]
  }
}
```

Only eligible candidates are sent. The adapter must not invent ids.

## Adapter response

Any one of these shapes is accepted:

```json
{ "order": ["report-bill", "publish-draft"] }
{ "ranking": ["report-bill", "publish-draft"] }
{ "output": ["report-bill", "publish-draft"] }
{ "choices": [{ "message": { "content": "{\"order\":[\"report-bill\"]}" } }] }
{ "output_text": "{\"order\":[\"report-bill\"]}" }
```

Ids that are unknown or duplicated are dropped. Any eligible action omitted
from the response is appended in authored order, so the UI can never lose an
available move. If no usable order is returned, `remote` is `false` and the
board keeps the authored sequence.

Example adapter (Node/Cloudflare Worker):

```ts
export default {
  async fetch(req, env) {
    const body = await req.json();
    const prompt = `Rank these study moves by likely learning value.
Return only JSON: {"order":["action-id", ...]}.
World: ${JSON.stringify(body.input)}`;

    const upstream = await fetch(env.JEV_REAL_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.JEV_REAL_KEY}`,
        "Content-Type": "application/json",
      },
      // This payload shape is illustrative; use the provider's real contract.
      body: JSON.stringify({ model: body.model, input: prompt }),
    });

    const data = await upstream.json();
    return Response.json({ order: data.order ?? [] });
  },
};
```

Replace `JEV_REAL_ENDPOINT` and the payload with the provider's documented
contract. The Past Graph app only needs `{ order: [...] }` back.

## Verify

```bash
curl -s http://127.0.0.1:3000/api/roleplay/rank
# {"enabled":false} until keys are present

curl -s -X POST http://127.0.0.1:3000/api/roleplay/rank \
  -H 'content-type: application/json' \
  -d '{"scenarioId":"committee-room","status":"open","world":{"day":1,"turn":1,"facts":[],"meters":{},"used":[]}}'
# enabled=false, order=[authored eligible ids], remote=false
```

With a configured adapter, the second call should return `remote: true` and a
permutation of the eligible candidate ids. The role-play board then shows the
optional ranking hint.

## Remaining owner action

1. Obtain the JEV key (TypeSafe AI) and, if one exists, the USL key/documentation.
2. Deploy an adapter that translates the provider contract to the request above.
3. Add the URL/key as server secrets and redeploy.
4. Run the verify calls, then play one committee room on phone and desktop.

Until then REQ-036 stays **parked**, not silently enabled.
