"use client";

/**
 * A generic symbolic role-play board.
 *
 * The scenario supplies the facts, meters, actors, actions and rotation. This
 * component only renders the world, lets the player pick one authored move,
 * and then shows the room's scored response with its reasons. Nothing here
 * calls a model or Math.random().
 */
import { useEffect, useMemo, useState } from "react";
import { sfx } from "@/lib/sfx";
import { celebrate } from "@/lib/celebrate";
import {
  createWorld,
  listPlayerActions,
  takeTurn,
  type LogEntry,
  type MeterSpec,
  type Scenario,
  type World,
} from "@/lib/roleplay";

type Labels = Record<string, string>;

function deltaText(delta: Record<string, number>, labels: Labels) {
  return Object.entries(delta)
    .filter(([, value]) => value !== 0)
    .map(([key, value]) => `${value > 0 ? "+" : ""}${value} ${labels[key] ?? key}`)
    .join(" · ");
}

function Meter({ world, meter }: { world: World; meter: MeterSpec }) {
  const value = world.meters[meter.key] ?? 0;
  return (
    <div className="committee-meter">
      <div className="committee-meter-head">
        <span>{meter.label}</span>
        <strong>{Math.round(value)}</strong>
      </div>
      <div
        className="committee-meter-track"
        role="img"
        aria-label={`${meter.label}: ${Math.round(value)} out of 100`}
      >
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
      {meter.hint && <p>{meter.hint}</p>}
    </div>
  );
}

function Entry({ entry, labels, npc }: { entry: LogEntry; labels: Labels; npc?: boolean }) {
  const delta = deltaText(entry.delta, labels);
  return (
    <div className={`committee-entry${npc ? " is-npc" : ""}`}>
      <div className="committee-entry-top">
        <span className="committee-entry-actor">{entry.actorName}</span>
        <span className="committee-entry-day">DAY {entry.day}</span>
      </div>
      <p className="committee-entry-title">{entry.title}</p>
      {entry.reasons.length > 0 && (
        <ul className="committee-why">
          {entry.reasons.map((reason) => <li key={reason}>{reason}</li>)}
        </ul>
      )}
      {delta && <p className="committee-delta">{delta}</p>}
    </div>
  );
}

export default function RoleplayRoom({
  scenario,
  kicker,
  tone = "government",
  rule,
  link,
  winKicker = "OUTCOME",
  loseKicker = "NO OUTCOME",
}: {
  scenario: Scenario;
  kicker: string;
  tone?: "government" | "economy";
  rule: string;
  link: { href: string; label: string };
  winKicker?: string;
  loseKicker?: string;
}) {
  const [world, setWorld] = useState<World>(() => createWorld(scenario));
  const [last, setLast] = useState<{ player?: LogEntry; npc?: LogEntry }>({});
  const [notice, setNotice] = useState("");
  /* REQ-036: optional server-side re-ordering of eligible moves. The engine
     remains the validator; no usable ranker leaves this null. */
  const [ranker, setRanker] = useState<{
    enabled: boolean;
    remote: boolean;
    order: string[];
    note: string;
    provider: string | null;
  } | null>(null);

  const labels = useMemo<Labels>(
    () => Object.fromEntries(scenario.meters.map((meter) => [meter.key, meter.label])),
    [scenario]
  );
  const options = useMemo(() => listPlayerActions(world, scenario), [world, scenario]);
  const done = world.status !== "open";

  useEffect(() => {
    if (done) return;
    const controller = new AbortController();
    fetch("/api/roleplay/rank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scenarioId: scenario.id,
        status: world.status,
        world: {
          day: world.day,
          turn: world.turn,
          facts: world.facts,
          meters: world.meters,
          used: world.used,
        },
      }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || typeof data.enabled !== "boolean") return;
        setRanker({
          enabled: data.enabled,
          remote: data.remote === true,
          order: Array.isArray(data.order) ? data.order : [],
          note: typeof data.note === "string" ? data.note : "",
          provider: typeof data.provider === "string" ? data.provider : null,
        });
      })
      .catch(() => {
        /* endpoint absent or offline: authored order stands */
      });
    return () => controller.abort();
  }, [done, scenario.id, world.day, world.turn, world.facts, world.meters, world.used, world.status]);

  const displayOptions = useMemo(() => {
    if (!ranker?.remote || !ranker.order.length) return options;
    const byId = new Map(options.map((option) => [option.action.id, option]));
    const ranked = ranker.order
      .map((id) => byId.get(id))
      .filter((option): option is (typeof options)[number] => Boolean(option?.eligible));
    const seen = new Set(ranked.map((option) => option.action.id));
    const restEligible = options.filter((option) => option.eligible && !seen.has(option.action.id));
    const blocked = options.filter((option) => !option.eligible);
    return [...ranked, ...restEligible, ...blocked];
  }, [options, ranker]);

  function act(id: string) {
    const result = takeTurn(world, scenario, id);
    if (result.error) {
      setNotice(result.error);
      sfx("wrong");
      return;
    }
    setWorld(result.world);
    setLast({ player: result.playerEntry, npc: result.npcEntry });
    setNotice("");

    if (result.world.status === "won") {
      sfx("complete");
      celebrate({ count: 90 });
    } else if (result.world.status === "lost") {
      sfx("wrong");
    } else {
      sfx("tick");
    }
  }

  function reset() {
    setWorld(createWorld(scenario));
    setLast({});
    setNotice("");
  }

  return (
    <div className="committee-shell">
      <div className={`committee-head${tone === "economy" ? " is-economy" : ""}`}>
        <div>
          <p className="committee-kicker">{kicker}</p>
          <h3 className="committee-title">{scenario.title}</h3>
        </div>
        <span className="committee-day">DAY {world.day} / {scenario.maxDays}</span>
      </div>

      <div className="committee-body">
        {done ? (
          <div className="rise">
            <p className="committee-kicker">
              {world.status === "won" ? winKicker : loseKicker}
            </p>
            <h4 className="committee-result">
              {world.status === "won"
                ? scenario.winHeading ?? "The room closes with a result."
                : scenario.loseHeading ?? "The room closes without a result."}
            </h4>
            <p className="committee-text">{world.ending}</p>

            <div className="committee-path">
              {world.log.map((entry) => (
                <span key={`${entry.turn}-${entry.actionId}`} className="committee-path-chip">
                  {entry.actorName}: {entry.title}
                </span>
              ))}
            </div>

            <div className="committee-result-actions">
              <button type="button" className="btn btn-secondary !py-2 !px-4 !text-[13px]" onClick={reset}>
                Run it again
              </button>
              <a href={link.href} className="committee-link">{link.label}</a>
              <span className="committee-result-note">
                {world.log.length} moves · the same moves replay the same room.
              </span>
            </div>
          </div>
        ) : (
          <>
            <p className="committee-text">{scenario.premise}</p>

            <div className="committee-meters">
              {scenario.meters.map((meter) => (
                <Meter key={meter.key} world={world} meter={meter} />
              ))}
            </div>

            <div className="committee-table-head">
              <h4>Your sitting move</h4>
              <span className="committee-hint" title={ranker?.note || undefined}>
                {ranker?.remote
                  ? `Room reading by ${ranker.provider?.toUpperCase() ?? "ranker"} · authored rules`
                  : "One player move, then one room move."}
              </span>
            </div>

            <div className="committee-actions">
              {displayOptions.map(({ action, eligible, reason }) => (
                <button
                  key={action.id}
                  type="button"
                  className="committee-action"
                  disabled={!eligible}
                  title={eligible ? action.brief : reason}
                  onClick={() => act(action.id)}
                >
                  <span className="committee-action-top">
                    <span className="committee-action-title">{action.title}</span>
                    <span className="committee-action-cost">
                      {action.cost ?? 1} sitting{(action.cost ?? 1) === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="committee-action-brief">{action.brief}</span>
                  <span className="committee-tags">
                    {action.tags.map((tag) => <span key={tag}>{tag}</span>)}
                  </span>
                  {!eligible && <span className="committee-blocked">{reason}</span>}
                </button>
              ))}
            </div>

            {notice && <p className="committee-notice">{notice}</p>}

            {(last.player || last.npc) && (
              <div className="committee-response">
                <div className="committee-table-head">
                  <h4>The room responds</h4>
                  <span className="committee-hint">Reasons come from the actor's agenda.</span>
                </div>
                <div className="committee-entries">
                  {last.player && <Entry entry={last.player} labels={labels} />}
                  {last.npc && <Entry entry={last.npc} labels={labels} npc />}
                </div>
              </div>
            )}

            <p className="committee-rule">{rule}</p>

            {world.log.length > 0 && (
              <details className="committee-log">
                <summary>Path log · {world.log.length} moves</summary>
                <ol>
                  {world.log.map((entry) => {
                    const delta = deltaText(entry.delta, labels);
                    return (
                      <li key={`${entry.turn}-${entry.actionId}`}>
                        <span>DAY {entry.day}</span> {entry.actorName}: {entry.title}
                        {delta && <em> ({delta})</em>}
                      </li>
                    );
                  })}
                </ol>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  );
}
