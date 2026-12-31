"use client";

import { useRef, useState } from "react";
import RoleplayStage3D from "@/components/RoleplayStage3D";
import {
  createRoleState,
  currentNode,
  partyMoods,
  roleChoices,
  roleLogLine,
  roleOutcome,
  rolePrompt,
  roleScore,
  takeRoleChoice,
  type RoleChoice,
  type RoleMood,
  type RoleOutcome,
  type RoleQuality,
  type RoleScenario,
  type RoleState,
  type RoleTraceEntry,
} from "@/lib/roleplay-feed";

type Props = {
  scenario: RoleScenario;
  onComplete: (score: number, log: string) => void;
};

const MOOD_META: Record<RoleMood, { emoji: string; label: string }> = {
  pleased: { emoji: "🙂", label: "pleased" },
  uneasy: { emoji: "😐", label: "uneasy" },
  angry: { emoji: "😠", label: "angry" },
};

const QUALITY_META: Record<RoleQuality, { long: string; short: string }> = {
  sound: { long: "Sound move", short: "sound" },
  costly: { long: "Costly move", short: "–5" },
  wrong: { long: "Wrong move", short: "–10" },
};

const SETTING_LABEL: Record<RoleScenario["setting"], string> = {
  farm: "Maize farm & market",
  market: "Market street & stalls",
  chamber: "Legislative chamber",
};

function meterTone(value: number): "good" | "mid" | "low" {
  if (value >= 60) return "good";
  if (value >= 35) return "mid";
  return "low";
}

function signed(delta: number): string {
  return delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`;
}

function Consequence({ entry, scenario }: { entry: RoleTraceEntry; scenario: RoleScenario }) {
  const q = QUALITY_META[entry.quality];
  return (
    <div className="rps-consequence" data-quality={entry.quality} role="status">
      <div className="rps-consequence-top">
        <span className="rps-quality" data-quality={entry.quality}>
          {q.long}
        </span>
        <span className="rps-consequence-label mono">THE WORLD REACTS</span>
      </div>
      <p className="rps-world">{entry.world}</p>

      {entry.reactions.length > 0 && (
        <ul className="rps-reactions">
          {entry.reactions.map((reaction) => {
            const party = scenario.parties.find((p) => p.id === reaction.partyId);
            const mood = MOOD_META[reaction.mood];
            return (
              <li
                key={reaction.partyId}
                className="rps-reaction"
                style={{ borderLeftColor: party?.color ?? "#201a11" }}
              >
                <span className="rps-reaction-who">
                  <span aria-hidden="true">{mood.emoji}</span> <strong>{party?.name ?? reaction.partyId}</strong>{" "}
                  <span className="muted">{party?.role}</span>
                </span>
                <span className="rps-reaction-line">“{reaction.line}”</span>
              </li>
            );
          })}
        </ul>
      )}

      {entry.effects.length > 0 && (
        <ul className="rps-effects" aria-label="Effects of this move">
          {entry.effects.map((fx) => (
            <li key={`${fx.kind}-${fx.key}`} className="rps-effect" data-dir={fx.delta > 0 ? "up" : "down"}>
              <span className="mono">{signed(fx.delta)}</span> {fx.label}
            </li>
          ))}
        </ul>
      )}

      <p className="rps-feedback">
        <span className="mono">WHY →</span> {entry.feedback}
      </p>
    </div>
  );
}

function OutcomeView({
  scenario,
  state,
  outcome,
  score,
  onReplay,
}: {
  scenario: RoleScenario;
  state: RoleState;
  outcome: RoleOutcome;
  score: number;
  onReplay: () => void;
}) {
  const badge =
    outcome.status === "won" ? "TARGET ACHIEVED" : outcome.status === "partial" ? "PARTIAL OUTCOME" : "TARGET MISSED";
  return (
    <div className="rps-outcome" data-status={outcome.status} role="status">
      <span className="rps-outcome-badge mono">
        {badge} · {score}/100
      </span>
      <h3>{outcome.heading}</h3>
      <p className="rps-outcome-body">{outcome.body}</p>
      <p className="rps-outcome-target">
        <span className="mono">TARGET</span> {scenario.target}
      </p>

      <div className="rps-trace">
        <p className="rps-trace-head mono">
          WHAT YOU DID · {state.trace.length} MOVE{state.trace.length === 1 ? "" : "S"}
        </p>
        <ol>
          {state.trace.map((entry, i) => (
            <li key={i}>
              <div className="rps-trace-top">
                <span className="rps-trace-n mono">{String(i + 1).padStart(2, "0")}</span>
                <strong>{entry.label}</strong>
                <span className="rps-quality" data-quality={entry.quality}>
                  {QUALITY_META[entry.quality].short}
                </span>
              </div>
              <p className="rps-trace-world">{entry.world}</p>
              {entry.effects.length > 0 && (
                <p className="rps-trace-fx mono">
                  {entry.effects.map((fx) => `${fx.label} ${signed(fx.delta)}`).join(" · ")}
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="rps-outcome-actions">
        <button type="button" className="btn btn-secondary rps-replay" onClick={onReplay}>
          ↺ Replay this world
        </button>
        <span className="rps-outcome-note">Replay to try the other branches — your best score for this slide counts.</span>
      </div>
    </div>
  );
}

type StageAction = {
  key: number;
  tone: RoleQuality;
  actorId: string | null;
  who: string;
  line: string;
  world: string;
};

export default function RoleplaySlide({ scenario, onComplete }: Props) {
  const [state, setState] = useState<RoleState>(() => createRoleState(scenario));
  const [pulse, setPulse] = useState<{ key: number; tone: RoleQuality }>({ key: 0, tone: "sound" });
  const [action, setAction] = useState<StageAction | null>(null);
  const actionSeq = useRef(0);
  const reported = useRef(false);

  const moods = partyMoods(scenario, state);
  const node = currentNode(scenario, state);
  const prompt = rolePrompt(scenario, state);
  const choices = roleChoices(scenario, state);
  const outcome = roleOutcome(scenario, state);
  const score = roleScore(state);
  const latest = state.trace[state.trace.length - 1];
  const open = state.status === "open";

  const stageParties = scenario.parties.map((party) => ({
    id: party.id,
    name: party.name,
    color: party.color,
    mood: moods[party.id] ?? "uneasy",
  }));

  const stageLabel = `${SETTING_LABEL[scenario.setting]}. You stand in the centre as ${scenario.protagonist.role}. ${stageParties
    .map((p) => `${p.name} is ${p.mood}`)
    .join(", ")}.`;

  function choose(choice: RoleChoice) {
    const advance = takeRoleChoice(scenario, state, choice.id);
    if (advance.error || !advance.entry) return;
    const entry = advance.entry;
    const firstReaction = entry.reactions[0];
    const actor = firstReaction ? scenario.parties.find((p) => p.id === firstReaction.partyId) : null;
    actionSeq.current += 1;
    setAction({
      key: actionSeq.current,
      tone: entry.quality,
      actorId: actor?.id ?? null,
      who: actor?.name ?? "",
      line: firstReaction?.line ?? "",
      world: entry.world,
    });
    setState(advance.state);
    setPulse((prev) => ({ key: prev.key + 1, tone: entry.quality }));
    if (advance.state.status !== "open" && !reported.current) {
      reported.current = true;
      onComplete(roleScore(advance.state), roleLogLine(scenario, advance.state));
    }
  }

  function replay() {
    reported.current = false;
    setAction(null);
    setState(createRoleState(scenario));
    setPulse({ key: 0, tone: "sound" });
  }

  const stageSubtitle =
    action !== null
      ? {
          tone: action.tone,
          tag: QUALITY_META[action.tone].long,
          text: action.line
            ? { who: action.who, line: action.line }
            : { who: "", line: action.world },
        }
      : {
          tone: "idle" as const,
          tag: "YOUR MOVE",
          text: {
            who: `You · ${scenario.protagonist.role}`,
            line: open ? `${node.title} — choose what you do next.` : "Scene complete.",
          },
        };

  return (
    <section
      className="steps-slide rps-slide"
      data-setting={scenario.setting}
      data-done={open ? "0" : "1"}
      aria-label={`${scenario.kicker}: ${scenario.title}`}
    >
      <div className="steps-slide-inner">
        <header className="ts-head">
          <div className="ts-head-main">
            <p className="ts-kicker">
              {scenario.kicker} <span className="ts-tag rps-tag mono">ROLE-PLAY · BRANCHING WORLD</span>
            </p>
            <h2 className="ts-title">{scenario.title}</h2>
            <p className="rps-premise">{scenario.premise}</p>
            <p className="ts-goal">
              <span className="mono ts-goal-tag">TARGET</span>
              {scenario.target}
            </p>
          </div>
          <div className="ts-score" data-low={score < 80 ? "1" : "0"} aria-label={`Score ${score} out of 100`}>
            <strong>{score}</strong>
            <span>/100</span>
          </div>
        </header>

        <div className="rps-stage-wrap" data-tone={stageSubtitle.tone}>
          <RoleplayStage3D
            setting={scenario.setting}
            parties={stageParties}
            label={stageLabel}
            pulseKey={pulse.key}
            pulseTone={pulse.tone}
            actionKey={action?.key ?? 0}
            actionTone={action?.tone ?? "sound"}
            actionActorId={action?.actorId ?? null}
          />
          <span className="rps-stage-hint mono" aria-hidden="true">
            drag to look
          </span>
          <div className="rps-subtitle" role="status" aria-live="polite" data-tone={stageSubtitle.tone}>
            <span className="rps-subtitle-tag mono">{stageSubtitle.tag}</span>
            <span className="rps-subtitle-text">
              {stageSubtitle.text.who && <strong>{stageSubtitle.text.who}: </strong>}
              {stageSubtitle.text.line}
            </span>
          </div>
        </div>

        <div className="rps-role-line">
          <span className="rps-you-dot" aria-hidden="true" />
          <span>
            <strong>You</strong> · {scenario.protagonist.role}
          </span>
          <span className="rps-role-sep" aria-hidden="true">
            ·
          </span>
          <span className="muted">{SETTING_LABEL[scenario.setting]}</span>
          <span className="rps-move-count mono">
            MOVE {Math.min(state.step, state.trace.length + 1)}
          </span>
        </div>

        <div className="rps-grid">
          <details className="rps-fold">
            <summary className="rps-fold-sum">
              <span className="rps-fold-title mono">STATE OF PLAY</span>
              <span className="rps-fold-meters">
                {scenario.meters.map((meter) => {
                  const value = state.meters[meter.key] ?? meter.start;
                  return (
                    <span key={meter.key} className="rps-fold-meter" data-tone={meterTone(value)}>
                      {meter.label} <strong>{value}</strong>
                    </span>
                  );
                })}
              </span>
              <span className="rps-fold-parties">
                {scenario.parties.map((party) => {
                  const mood = moods[party.id] ?? "uneasy";
                  return (
                    <span key={party.id} className="rps-fold-party" style={{ borderLeftColor: party.color }}>
                      <span aria-hidden="true">{MOOD_META[mood].emoji}</span> {party.name}
                    </span>
                  );
                })}
              </span>
              <span className="rps-fold-toggle mono" aria-hidden="true">
                full board ▾
              </span>
            </summary>
            <aside className="rps-side" aria-label="State of play">
            <div className="rps-card">
              <h3 className="rps-card-title">
                <span className="mono">STATE OF PLAY</span>
              </h3>
              <div className="rps-meters">
                {scenario.meters.map((meter) => {
                  const value = state.meters[meter.key] ?? meter.start;
                  const tone = meterTone(value);
                  return (
                    <div key={meter.key} className="rps-meter">
                      <div className="rps-meter-top">
                        <span className="rps-meter-label">{meter.label}</span>
                        <span className="rps-meter-val mono">{value}</span>
                      </div>
                      <div
                        className="rps-meter-track"
                        role="meter"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={value}
                        aria-label={meter.label}
                      >
                        <i data-tone={tone} style={{ width: `${value}%` }} />
                      </div>
                      {meter.hint && <p className="rps-meter-hint">{meter.hint}</p>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rps-card">
              <h3 className="rps-card-title">
                <span className="mono">OTHER PARTIES &amp; THEIR AGENDAS</span>
              </h3>
              <ul className="rps-parties">
                {scenario.parties.map((party) => {
                  const standing = state.parties[party.id] ?? party.start;
                  const mood = moods[party.id] ?? "uneasy";
                  const meta = MOOD_META[mood];
                  return (
                    <li key={party.id} className="rps-party" style={{ borderLeftColor: party.color }}>
                      <div className="rps-party-top">
                        <span className="rps-party-name">{party.name}</span>
                        <span className="rps-mood" data-mood={mood}>
                          <span aria-hidden="true">{meta.emoji}</span> {meta.label}
                        </span>
                      </div>
                      <span className="rps-party-role">{party.role}</span>
                      <p className="rps-party-agenda">{party.agenda}</p>
                      <div className="rps-party-track" aria-hidden="true">
                        <i style={{ width: `${standing}%`, background: party.color }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
            </aside>
          </details>

          <div className="rps-main">
            {open ? (
              <>
                <div className="rps-step-head">
                  <h3 className="rps-node-title">{node.title}</h3>
                </div>

                {latest && <Consequence entry={latest} scenario={scenario} />}

                <div className="rps-prompt" key={`${state.nodeId}-${state.step}`}>
                  <p>{prompt}</p>
                </div>

                <div className="rps-choices" role="group" aria-label="Your move">
                  {choices.map((choice) => (
                    <button key={choice.id} type="button" className="rps-choice" onClick={() => choose(choice)}>
                      <span className="rps-choice-body">
                        <span className="rps-choice-label">{choice.label}</span>
                        {choice.hint && <span className="rps-choice-hint">{choice.hint}</span>}
                      </span>
                      <span className="rps-choice-go" aria-hidden="true">
                        →
                      </span>
                    </button>
                  ))}
                </div>

                <p className="rps-rule-note">
                  Every choice changes the world: the prompt, the options and the other parties react to what you did. Sound moves
                  keep 100; a costly move costs 5; a wrong move costs 10.
                </p>
              </>
            ) : (
              outcome && <OutcomeView scenario={scenario} state={state} outcome={outcome} score={score} onReplay={replay} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
