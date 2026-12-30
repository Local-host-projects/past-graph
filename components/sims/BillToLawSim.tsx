"use client";

import Link from "next/link";

/**
 * Bill to law — a role-play through the Nigerian National Assembly.
 * You are the sponsor. At each stage one move is constitutionally sound;
 * the others are the shortcuts students actually try in exams. A wrong move
 * stays visible and explains why the process refuses it.
 */
import { useState } from "react";
import { sfx } from "@/lib/sfx";
import { celebrate } from "@/lib/celebrate";

type Choice = { text: string; ok: boolean; why: string };
type Stage = {
  key: string;
  short: string;
  title: string;
  brief: string;
  choices: Choice[];
};

const STAGES: Stage[] = [
  {
    key: "draft", short: "DRAFT", title: "Draft and gazette",
    brief: "You have a policy idea: a National Youth Skills Fund. Before Parliament can touch it, the bill needs a legal form and a public birth record.",
    choices: [
      { text: "Publish the bill in the Federal Gazette, then present it for First Reading", ok: true, why: "Gazetting gives the bill a public, dated existence. Only then can it be introduced and read for the first time." },
      { text: "Send it straight to the President for signature", ok: false, why: "The President does not make law alone. A bill must pass through the National Assembly before it reaches the President." },
      { text: "Ask INEC to run a referendum on it", ok: false, why: "Nigeria's constitution does not make referendums the ordinary route for legislation. The National Assembly is the law-making body." },
    ],
  },
  {
    key: "first", short: "1R", title: "First Reading",
    brief: "The Clerk reads the long title. There is no debate and no vote on the merits — the bill has simply entered the chamber.",
    choices: [
      { text: "Accept the First Reading and refer the bill to the relevant committee", ok: true, why: "First Reading is formal introduction. The substantive work begins in committee, where the clauses are scrutinised." },
      { text: "Force a full debate and vote on the clauses now", ok: false, why: "First Reading is not the debate stage. Clause-by-clause argument belongs to the committee stage and Second Reading." },
      { text: "Withdraw the bill because nobody debated it", ok: false, why: "Silence at First Reading is normal. The bill is now before the House and proceeds to committee." },
    ],
  },
  {
    key: "committee", short: "CTTE", title: "Committee stage",
    brief: "The committee examines the bill clause by clause, hears evidence and proposes amendments. This is where a good bill is made technical.",
    choices: [
      { text: "Attend the public hearing, supply evidence, accept sound technical amendments", ok: true, why: "The committee stage is evidence-led. Sponsors who engage with it get a cleaner bill and fewer surprises at Second Reading." },
      { text: "Ignore the committee and lobby the whole chamber instead", ok: false, why: "The committee's report frames the House debate. Bypassing it leaves the bill exposed and the clauses unexamined." },
      { text: "Ask the committee to delete the finance clause without a hearing", ok: false, why: "A clause with fiscal consequences needs scrutiny. Deleting it without evidence undermines the bill's own purpose." },
    ],
  },
  {
    key: "second", short: "2R", title: "Second Reading",
    brief: "The House debates the general principles of the bill. Detailed wording is not the issue here — the question is whether the idea should proceed.",
    choices: [
      { text: "Lead the debate on the general principles, then allow detailed amendments later", ok: true, why: "Second Reading is about the principle, not the commas. detailed drafting is for committee stage." },
      { text: "Move detailed clause amendments during the Second Reading debate", ok: false, why: "That confuses the stages. Second Reading decides the principle; clause-level changes belong to committee." },
      { text: "Skip the debate because the committee already approved the bill", ok: false, why: "The committee report does not replace the House's debate. Second Reading is the chamber's own decision on the principle." },
    ],
  },
  {
    key: "third", short: "3R", title: "Third Reading",
    brief: "The bill as amended is read a third time and voted on. If it passes, it crosses to the other chamber.",
    choices: [
      { text: "Take the vote; if it passes, send the bill to the other chamber", ok: true, why: "Third Reading is the final vote in that chamber. Bicameralism means the other chamber must also pass it." },
      { text: "Send it to the President before the final vote", ok: false, why: "A bill cannot go for assent before it has passed both chambers. The vote comes first." },
      { text: "Dissolve the House and call a fresh election", ok: false, why: "A disputed bill is not a reason to dissolve Parliament. The constitutional process continues." },
    ],
  },
  {
    key: "other", short: "2C", title: "The other chamber",
    brief: "The Senate (or House, depending on where the bill started) repeats the process. It may pass the bill, amend it, or reject it.",
    choices: [
      { text: "Accept the other chamber's amendments, or convene a conference committee if they disagree", ok: true, why: "Both chambers must agree on the same text. A conference committee reconciles differences; neither chamber can simply ignore the other." },
      { text: "Ignore the other chamber because the first chamber is supreme", ok: false, why: "Nigeria's National Assembly is bicameral. The first chamber is not supreme over the second." },
      { text: "Send two different versions to the President and let him choose", ok: false, why: "The President receives one bill, not a menu. The chambers must settle the text first." },
    ],
  },
  {
    key: "assent", short: "ASSENT", title: "Presidential assent",
    brief: "The clean bill goes to the President. He may sign it, withhold assent, or return it with observations. The Assembly can override a veto by two-thirds.",
    choices: [
      { text: "Present the clean bill for assent; if vetoed, consider a two-thirds override", ok: true, why: "Assent turns the bill into an Act. A veto is not the end: the constitution provides a two-thirds override in each chamber." },
      { text: "Declare it law without assent because Parliament passed it", ok: false, why: "Parliamentary passage is necessary but not sufficient. Assent (or a valid override) is the final step." },
      { text: "Ask the Supreme Court to sign it instead", ok: false, why: "The courts interpret law; they do not sign bills. Assent is an executive act." },
    ],
  },
];

export default function BillToLawSim() {
  const [stage, setStage] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const [slips, setSlips] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const current = STAGES[stage];

  function pick(i: number) {
    const choice = current.choices[i];
    if (choice.ok) {
      setTried([]);
      setLog((l) => [...l, current.short]);
      sfx("tick");
      if (stage === STAGES.length - 1) {
        setDone(true);
        sfx("complete");
        celebrate({ count: 90 });
      } else {
        setStage((s) => s + 1);
      }
    } else {
      sfx("wrong");
      setSlips((s) => s + 1);
      setTried((t) => (t.includes(i) ? t : [...t, i]));
    }
  }

  function reset() {
    setStage(0);
    setTried([]);
    setSlips(0);
    setLog([]);
    setDone(false);
  }

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-2)" }}>
      {/* chamber */}
      <div className="relative px-4 pt-3 pb-2" style={{ background: "linear-gradient(180deg, #1d2418, #2b3323)" }}>
        <svg viewBox="0 0 640 150" className="w-full h-[110px] sm:h-[130px]" aria-hidden="true">
          <path d="M40 128 Q320 -14 600 128" fill="none" stroke="rgba(200,245,91,0.28)" strokeWidth="2" />
          <path d="M92 128 Q320 18 548 128" fill="none" stroke="rgba(245,240,228,0.16)" strokeWidth="2" />
          {Array.from({ length: 14 }).map((_, i) => {
            const t = i / 13;
            const x = 62 + t * 516;
            const y = 122 - Math.sin(t * Math.PI) * 74;
            const on = stage >= Math.min(6, Math.floor((i / 14) * 7));
            return <circle key={i} cx={x} cy={y} r="5.5" fill={on ? "#c8f55b" : "rgba(245,240,228,0.28)"} />;
          })}
          <rect x="314" y="62" width="12" height="52" rx="4" fill="#e8722a" />
          <circle cx="320" cy="57" r="7" fill="#f5b13d" />
          <text x="320" y="142" textAnchor="middle" fill="rgba(245,240,228,0.6)" fontSize="11" fontFamily="ui-monospace, monospace" letterSpacing="2">THE CHAMBER</text>
        </svg>
        <div className="absolute left-3 top-2.5 flex items-center gap-2">
          <span className="mono text-[10px] tracking-[0.14em] px-2 py-1 rounded-full" style={{ background: "rgba(200,245,91,0.16)", color: "#c8f55b" }}>
            YOU ARE THE SPONSOR
          </span>
        </div>
        <div className="absolute right-3 top-2.5 mono text-[10px] tracking-[0.12em]" style={{ color: "rgba(245,240,228,0.55)" }}>
          STAGE {Math.min(stage + 1, STAGES.length)} / {STAGES.length}
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {done ? (
          <div className="rise">
            <p className="mono text-[10.5px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>BILL ASSENTED</p>
            <h3 className="display text-[24px] mt-1">It is now an Act.</h3>
            <p className="text-[14px] leading-relaxed mt-2 max-w-[58ch]">
              The bill passed both chambers, survived committee scrutiny and received presidential assent. That is the ordinary route —
              and every stage you just took is a place where a bill can die.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {log.map((l) => (
                <span key={l} className="chip !py-1 !px-2.5 !text-[10.5px] chip-leaf">{l}</span>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <button type="button" className="btn btn-secondary !py-2 !px-4 !text-[13px]" onClick={reset}>Run it again</button>
              <Link href="/articles/bill-to-law-nigeria" className="text-[13px] underline underline-offset-2">Read the full process →</Link>
              <span className="text-[12.5px] muted">{slips === 0 ? "Clean run — no slips." : `${slips} slip${slips === 1 ? "" : "s"} along the way.`}</span>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="mono text-[10px] tracking-[0.14em] px-2 py-1 rounded-full" style={{ background: "var(--ink)", color: "var(--paper)" }}>
                {current.short}
              </span>
              <h3 className="text-[16px] font-semibold tracking-tight">{current.title}</h3>
            </div>
            <p className="text-[13.5px] leading-relaxed mt-2 max-w-[62ch]">{current.brief}</p>

            <div className="mt-4 grid gap-2">
              {current.choices.map((c, i) => (
                <button
                  key={c.text}
                  type="button"
                  disabled={tried.includes(i)}
                  onClick={() => pick(i)}
                  className={`text-left rounded-xl p-3 border transition-all ${tried.includes(i) ? "opacity-70" : "hover:-translate-y-0.5"}`}
                  style={{
                    background: tried.includes(i) ? "rgba(229,72,77,0.07)" : "var(--card-bg)",
                    borderColor: tried.includes(i) ? "rgba(229,72,77,0.45)" : "rgba(32,26,17,0.22)",
                    cursor: tried.includes(i) ? "default" : "pointer",
                  }}
                >
                  <span className="text-[13.5px] leading-relaxed">{c.text}</span>
                  {tried.includes(i) && (
                    <span className="block text-[12.5px] leading-relaxed mt-1.5" style={{ color: "var(--red)" }}>
                      {c.why}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {STAGES.map((s, i) => (
                <span
                  key={s.key}
                  className={`mono text-[9.5px] tracking-[0.08em] px-2 py-1 rounded-full ${i < stage ? "chip-leaf" : i === stage ? "" : "opacity-40"}`}
                  style={i === stage ? { background: "var(--ink)", color: "var(--paper)" } : undefined}
                >
                  {s.short}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
