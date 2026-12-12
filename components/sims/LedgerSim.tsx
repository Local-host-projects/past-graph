"use client";

/**
 * Ledger lab — six real transactions, one year-end adjustment, and a trial
 * balance built from the learner's own entries.
 *
 * This is deliberately a consequence machine, not a quiz with a hint:
 *  - a wrong but balanced entry can be posted anyway, shows up in the trial
 *    balance, and can be repaired with a correcting entry;
 *  - deferring depreciation still balances, but the final accounts reveal the
 *    overstated profit and assets;
 *  - a one-sided entry makes the trial balance disagree and stops the final
 *    accounts with a buzz until the missing side is posted.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "@/lib/sfx";
import { celebrate } from "@/lib/celebrate";

const ACCOUNTS = [
  "Bank",
  "Capital",
  "Purchases",
  "Rent",
  "Equipment",
  "Sales",
  "Ada (payable)",
  "Bola (receivable)",
  "Depreciation",
  "Accum. dep'n",
] as const;
type Account = (typeof ACCOUNTS)[number];

/** Accounts whose normal balance is a debit; the rest are credit-normal. */
const DEBIT_NORMAL = new Set<Account>([
  "Bank",
  "Purchases",
  "Rent",
  "Equipment",
  "Bola (receivable)",
  "Depreciation",
]);

type Side = "dr" | "cr";
type Line = { account: Account; side: Side; amount: number };

type Tx = {
  id: number;
  text: string;
  short: string;
  amount: number;
  debit: Account;
  credit: Account;
  hint: string;
  why: string;
};

const TX: Tx[] = [
  {
    id: 1,
    text: "The owner pays ₦50,000 capital into the business bank account.",
    short: "Capital paid in",
    amount: 50000,
    debit: "Bank",
    credit: "Capital",
    hint: "The bank received the money. What did it give in return? A claim by the owner.",
    why: "Bank receives value, so debit Bank. Capital is the owner's claim on the business, so credit Capital.",
  },
  {
    id: 2,
    text: "Buy goods on credit from Ada, ₦20,000.",
    short: "Credit purchase",
    amount: 20000,
    debit: "Purchases",
    credit: "Ada (payable)",
    hint: "Goods came in. The business now owes Ada.",
    why: "Purchases receives the goods, so debit Purchases. Ada is a creditor, so credit Ada (payable).",
  },
  {
    id: 3,
    text: "Pay rent by cheque, ₦5,000.",
    short: "Rent paid",
    amount: 5000,
    debit: "Rent",
    credit: "Bank",
    hint: "Rent is the expense. The bank account is what gave the money.",
    why: "Rent is the expense incurred, so debit Rent. The bank paid out, so credit Bank.",
  },
  {
    id: 4,
    text: "Sell goods on credit to Bola, ₦28,000.",
    short: "Credit sale",
    amount: 28000,
    debit: "Bola (receivable)",
    credit: "Sales",
    hint: "Bola owes the business. Sales is the income earned.",
    why: "Bola, a debtor, receives the goods, so debit Bola (receivable). Sales is the income, so credit Sales.",
  },
  {
    id: 5,
    text: "Buy equipment by cheque, ₦12,000.",
    short: "Equipment bought",
    amount: 12000,
    debit: "Equipment",
    credit: "Bank",
    hint: "Equipment is the asset acquired. The bank gave the money.",
    why: "Equipment receives value, so debit Equipment. The bank paid out, so credit Bank.",
  },
  {
    id: 6,
    text: "Receive a cheque from Bola, ₦10,000.",
    short: "Receipt from debtor",
    amount: 10000,
    debit: "Bank",
    credit: "Bola (receivable)",
    hint: "The bank received money; Bola's debt is being reduced.",
    why: "Bank receives value, so debit Bank. Bola's receivable, an asset, is reduced, so credit Bola (receivable).",
  },
];

const ADJ: Tx = {
  id: 7,
  text: "Year-end adjustment: depreciate the equipment by 10% straight line. It cost ₦12,000, so the charge for the year is ₦1,200.",
  short: "Depreciation",
  amount: 1200,
  debit: "Depreciation",
  credit: "Accum. dep'n",
  hint: "Depreciation is the expense. Accumulated depreciation is the contra-asset account, not the equipment account itself.",
  why: "Debit the depreciation expense; credit accumulated depreciation. Crediting Equipment directly hides the asset's original cost.",
};

type Phase = "transaction" | "adjustment" | "final";
type Status = "open" | "imbalanced" | "closed";

type JournalEntry = {
  id: number;
  label: string;
  lines: Line[];
  wrong?: boolean;
  correction?: boolean;
};

type LedgerError = {
  id: number;
  txId: number | null;
  kind: "mispost" | "deferred" | "single";
  title: string;
  detail: string;
  correction: Line[];
  corrected: boolean;
};

function netCorrection(wrong: Line[], correctDebit: Account, correctCredit: Account, amount: number): Line[] {
  const net = new Map<Account, number>();
  const add = (account: Account, value: number) =>
    net.set(account, (net.get(account) ?? 0) + value);

  /* reverse the posted entry, then post the correct one */
  for (const line of wrong) add(line.account, line.side === "dr" ? -line.amount : line.amount);
  add(correctDebit, amount);
  add(correctCredit, -amount);

  const lines: Line[] = [];
  for (const [account, value] of net) {
    if (value > 0) lines.push({ account, side: "dr", amount: value });
    else if (value < 0) lines.push({ account, side: "cr", amount: -value });
  }
  return lines;
}

export default function LedgerSim() {
  const [phase, setPhase] = useState<Phase>("transaction");
  const [idx, setIdx] = useState(0);
  const [active, setActive] = useState<"debit" | "credit">("debit");
  const [debit, setDebit] = useState<Account | null>(null);
  const [credit, setCredit] = useState<Account | null>(null);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [errors, setErrors] = useState<LedgerError[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<"info" | "error">("info");
  const [afterPost, setAfterPost] = useState<{ entryId: number; errorId: number | null } | null>(null);

  const seq = useRef(1);
  const takeId = () => seq.current++;
  const postGuard = useRef(false);
  const buzzed = useRef(false);
  const celebrated = useRef(false);

  const tx = phase === "transaction" ? TX[idx] : phase === "adjustment" ? ADJ : null;

  const tally = useMemo(() => {
    const rows = new Map<Account, { dr: number; cr: number }>();
    for (const account of ACCOUNTS) rows.set(account, { dr: 0, cr: 0 });
    for (const entry of entries) {
      for (const line of entry.lines) {
        const row = rows.get(line.account)!;
        if (line.side === "dr") row.dr += line.amount;
        else row.cr += line.amount;
      }
    }
    let dr = 0;
    let cr = 0;
    for (const row of rows.values()) {
      dr += row.dr;
      cr += row.cr;
    }
    return { rows, dr, cr, diff: dr - cr, balanced: dr === cr };
  }, [entries]);

  const status: Status =
    phase === "final"
      ? tally.balanced ? "closed" : "imbalanced"
      : tally.balanced ? "open" : "imbalanced";

  const deferred = errors.find((e) => e.kind === "deferred" && !e.corrected) ?? null;
  const uncorrected = errors.filter((e) => !e.corrected);
  const uncorrectedMisposts = uncorrected.filter((e) => e.kind !== "deferred");
  const postedEntry = afterPost ? entries.find((e) => e.id === afterPost.entryId) ?? null : null;
  const postedError = afterPost?.errorId
    ? errors.find((e) => e.id === afterPost.errorId) ?? null
    : null;

  /* One buzz when the terminal state first appears, one celebration when the
     ledger first closes. Refs keep both from firing on every render. */
  useEffect(() => {
    if (status === "imbalanced" && phase === "final" && !buzzed.current) {
      buzzed.current = true;
      sfx("wrong");
    }
  }, [status, phase]);

  useEffect(() => {
    if (status === "closed" && phase === "final" && !celebrated.current) {
      celebrated.current = true;
      sfx("complete");
      celebrate({ count: 80 });
    }
  }, [status, phase]);

  /* Reset the synchronous double-click guard once the UI has caught up. */
  useEffect(() => {
    postGuard.current = false;
  }, [idx, phase, afterPost, entries.length, errors]);

  function balanceOf(account: Account) {
    const row = tally.rows.get(account)!;
    return DEBIT_NORMAL.has(account) ? row.dr - row.cr : row.cr - row.dr;
  }

  const sales = balanceOf("Sales");
  const purchases = balanceOf("Purchases");
  const rent = balanceOf("Rent");
  const depreciation = balanceOf("Depreciation");
  const profit = sales - purchases - rent - depreciation;

  const assets =
    balanceOf("Bank") +
    balanceOf("Bola (receivable)") +
    balanceOf("Equipment") -
    balanceOf("Accum. dep'n");
  const liabilities = balanceOf("Ada (payable)");
  const closingCapital = balanceOf("Capital") + profit;

  const restatedProfit = profit - (deferred ? ADJ.amount : 0);
  const restatedAssets = assets - (deferred ? ADJ.amount : 0);

  function choose(name: Account) {
    if (afterPost || phase === "final") return;
    if (active === "debit") {
      if (name === credit) {
        setNotice("Debit and credit cannot be the same account in this entry.");
        setNoticeTone("error");
        return;
      }
      setDebit(name);
      setActive("credit");
      setNotice(null);
      sfx("tick");
    } else {
      if (name === debit) {
        setNotice("Debit and credit cannot be the same account in this entry.");
        setNoticeTone("error");
        return;
      }
      setCredit(name);
      setNotice(null);
      sfx("tick");
    }
  }

  function goNext(keepNotice = false) {
    setAfterPost(null);
    if (!keepNotice) setNotice(null);
    if (phase === "transaction") {
      if (idx < TX.length - 1) setIdx((i) => i + 1);
      else setPhase("adjustment");
    } else if (phase === "adjustment") {
      setPhase("final");
    }
  }

  function post() {
    if (postGuard.current || afterPost || phase === "final" || !tx || !debit || !credit) return;
    if (debit === credit) {
      setNotice("Debit and credit cannot be the same account in this entry.");
      setNoticeTone("error");
      return;
    }
    postGuard.current = true;

    const lines: Line[] = [
      { account: debit, side: "dr", amount: tx.amount },
      { account: credit, side: "cr", amount: tx.amount },
    ];
    const correct = debit === tx.debit && credit === tx.credit;
    const entry: JournalEntry = {
      id: takeId(),
      label:
        phase === "transaction"
          ? `Transaction ${tx.id} — ${tx.short}`
          : "Year-end adjustment — depreciation",
      lines,
      wrong: !correct,
    };

    setEntries((current) => [...current, entry]);
    setDebit(null);
    setCredit(null);
    setActive("debit");

    if (correct) {
      setNotice(`Posted: Dr ${debit} / Cr ${credit}. The trial balance updated.`);
      setNoticeTone("info");
      sfx("correct");
      goNext(true);
      return;
    }

    const error: LedgerError = {
      id: takeId(),
      txId: tx.id,
      kind: "mispost",
      title:
        phase === "transaction"
          ? `Transaction ${tx.id}: ${tx.short}`
          : "Depreciation adjustment",
      detail: `You posted Dr ${debit} / Cr ${credit} instead of Dr ${tx.debit} / Cr ${tx.credit}. ${tx.why}`,
      correction: netCorrection(lines, tx.debit, tx.credit, tx.amount),
      corrected: false,
    };
    setErrors((current) => [...current, error]);
    setAfterPost({ entryId: entry.id, errorId: error.id });
    setNotice(null);
    sfx("wrong");
  }

  function deferAdjustment() {
    if (postGuard.current || phase !== "adjustment" || afterPost) return;
    postGuard.current = true;
    const error: LedgerError = {
      id: takeId(),
      txId: ADJ.id,
      kind: "deferred",
      title: "Depreciation deferred",
      detail:
        "The ₦1,200 depreciation adjustment was skipped. The ledger still balances, but profit and assets are overstated until it is posted.",
      correction: [
        { account: ADJ.debit, side: "dr", amount: ADJ.amount },
        { account: ADJ.credit, side: "cr", amount: ADJ.amount },
      ],
      corrected: false,
    };
    setErrors((current) => [...current, error]);
    setPhase("final");
    setNotice("Depreciation deferred. The final accounts below reveal the effect.");
    setNoticeTone("info");
    sfx("open");
  }

  function postSingleEntry() {
    if (postGuard.current || phase !== "transaction" || afterPost || TX[idx].id !== 6) return;
    postGuard.current = true;
    const entry: JournalEntry = {
      id: takeId(),
      label: "Transaction 6 — receipt entered one side only",
      lines: [{ account: "Bank", side: "dr", amount: TX[idx].amount }],
      wrong: true,
    };
    const error: LedgerError = {
      id: takeId(),
      txId: 6,
      kind: "single",
      title: "One-sided entry",
      detail:
        "Only the debit side of the ₦10,000 receipt was posted. The debit column is now ₦10,000 larger than the credit column, so the trial balance cannot agree.",
      correction: [{ account: "Bola (receivable)", side: "cr", amount: TX[idx].amount }],
      corrected: false,
    };
    setEntries((current) => [...current, entry]);
    setErrors((current) => [...current, error]);
    setAfterPost({ entryId: entry.id, errorId: error.id });
    setNotice(null);
    sfx("wrong");
  }

  function postCorrection(errorId: number) {
    if (postGuard.current) return;
    const error = errors.find((e) => e.id === errorId);
    if (!error || error.corrected || !error.correction.length) return;
    postGuard.current = true;
    const entry: JournalEntry = {
      id: takeId(),
      label: `Correcting entry — ${error.title}`,
      lines: error.correction,
      correction: true,
    };
    setEntries((current) => [...current, entry]);
    setErrors((current) =>
      current.map((e) => (e.id === errorId ? { ...e, corrected: true } : e))
    );
    setNotice("Correcting entry posted. The trial balance has been repaired.");
    setNoticeTone("info");
    sfx("correct");
  }

  function reset() {
    setPhase("transaction");
    setIdx(0);
    setActive("debit");
    setDebit(null);
    setCredit(null);
    setEntries([]);
    setErrors([]);
    setNotice(null);
    setAfterPost(null);
    seq.current = 1;
    postGuard.current = false;
    buzzed.current = false;
    celebrated.current = false;
    setNotice(null);
    sfx("tick");
  }

  function correctionLabel(error: LedgerError) {
    if (error.kind === "deferred") return "Post the deferred depreciation";
    if (error.kind === "single") return "Post the missing credit side";
    return "Post the correcting entry";
  }

  /** Money as it is read in a set of accounts: negatives in brackets. */
  const money = (value: number) =>
    value < 0 ? `(₦${Math.abs(value).toLocaleString()})` : `₦${value.toLocaleString()}`;
  /** An expense line: a positive expense is shown as a deduction. */
  const deduction = (value: number) =>
    value >= 0 ? `(₦${value.toLocaleString()})` : `₦${Math.abs(value).toLocaleString()}`;

  function renderLines(lines: Line[]) {
    return lines.map((line, i) => (
      <div key={i} className="flex items-baseline justify-between gap-3">
        <span>
          <span className="mono text-[10px] mr-1.5" style={{ color: line.side === "dr" ? "var(--zest-deep)" : "var(--accent)" }}>
            {line.side === "dr" ? "DR" : "CR"}
          </span>
          {line.account}
        </span>
        <span className="mono">₦{line.amount.toLocaleString()}</span>
      </div>
    ));
  }

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: "var(--bg-2)" }}>
      <div className="px-4 pt-3.5 pb-3" style={{ background: "var(--ink)", color: "var(--paper)" }}>
        <div className="flex items-center justify-between gap-3">
          <span className="mono text-[10px] tracking-[0.14em]" style={{ color: "#c8f55b" }}>
            {phase === "transaction" && `GENERAL LEDGER · ENTRY ${idx + 1} / ${TX.length}`}
            {phase === "adjustment" && "YEAR-END ADJUSTMENT · 1 / 1"}
            {phase === "final" && "FINAL ACCOUNTS · CLOSING THE LEDGER"}
          </span>
          <span
            className="mono text-[9.5px] tracking-[0.12em] px-2 py-0.5 rounded-full"
            style={{
              background:
                status === "closed"
                  ? "rgba(200,245,91,0.18)"
                  : status === "imbalanced"
                    ? "rgba(229,72,77,0.28)"
                    : "rgba(245,240,228,0.12)",
              color: status === "imbalanced" ? "#ffb4b6" : status === "closed" ? "#c8f55b" : "rgba(245,240,228,0.7)",
            }}
          >
            {status.toUpperCase()}
          </span>
        </div>
        <p className="text-[14px] leading-relaxed mt-2 max-w-[60ch]">
          {tx
            ? tx.text
            : status === "imbalanced"
              ? "The trial balance does not agree. Final accounts cannot be prepared from a ledger that does not balance."
              : "The ledger is closed. The trial balance, profit and position below are built entirely from your entries."}
        </p>
      </div>

      <div className="p-4 sm:p-5">
        {phase !== "final" && !afterPost && tx && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => { setActive("debit"); setNotice(null); }}
                className="text-left rounded-xl p-3 border"
                style={{
                  background: active === "debit" ? "rgba(232,114,42,0.1)" : "var(--card-bg)",
                  borderColor: active === "debit" ? "var(--zest)" : "rgba(32,26,17,0.2)",
                  borderWidth: 1.5,
                }}
              >
                <span className="mono text-[9.5px] tracking-[0.13em] block" style={{ color: "var(--zest-deep)" }}>DEBIT</span>
                <span className="text-[14px] font-semibold mt-0.5 block">{debit ?? "Tap an account"}</span>
              </button>
              <button
                type="button"
                onClick={() => { setActive("credit"); setNotice(null); }}
                className="text-left rounded-xl p-3 border"
                style={{
                  background: active === "credit" ? "rgba(0,113,227,0.08)" : "var(--card-bg)",
                  borderColor: active === "credit" ? "var(--accent)" : "rgba(32,26,17,0.2)",
                  borderWidth: 1.5,
                }}
              >
                <span className="mono text-[9.5px] tracking-[0.13em] block" style={{ color: "var(--accent)" }}>CREDIT</span>
                <span className="text-[14px] font-semibold mt-0.5 block">{credit ?? "Tap an account"}</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {ACCOUNTS.map((a) => {
                const on = a === debit || a === credit;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => choose(a)}
                    className={`chip !text-[12px] !py-1.5 !px-3 ${on ? "chip-leaf" : ""}`}
                    style={{ cursor: "pointer" }}
                  >
                    {a}
                  </button>
                );
              })}
            </div>

            {debit && credit && (debit !== tx.debit || credit !== tx.credit) && (
              <p className="mt-3 text-[12.5px] leading-relaxed rounded-xl p-2.5" style={{ background: "rgba(232,114,42,0.09)", color: "var(--zest-deep)" }} role="status">
                This is not the entry the transaction calls for. Posting it will show the consequence in the trial
                balance; you can repair it with a correcting entry afterwards.
              </p>
            )}

            {notice && (
              <p
                className="mt-3 text-[12.5px] leading-relaxed rounded-xl p-2.5"
                style={
                  noticeTone === "error"
                    ? { background: "rgba(229,72,77,0.07)", color: "var(--red)" }
                    : { background: "rgba(34,139,34,0.08)", color: "var(--leaf-deep)" }
                }
                role="status"
              >
                {notice}
              </p>
            )}

            <div className="mt-3 flex items-center gap-2.5 flex-wrap">
              <button type="button" className="btn btn-primary !py-2 !px-4 !text-[13px]" disabled={!debit || !credit} onClick={post}>
                {debit && credit && (debit !== tx.debit || credit !== tx.credit)
                  ? `Post anyway · ₦${tx.amount.toLocaleString()}`
                  : `Post entry · ₦${tx.amount.toLocaleString()}`}
              </button>
              <span className="text-[12px] muted">Debit the receiver, credit the giver.</span>
            </div>

            {phase === "adjustment" && (
              <div className="mt-3 rounded-xl border p-3" style={{ borderColor: "rgba(232,114,42,0.35)" }}>
                <p className="text-[12.5px] leading-relaxed">
                  A common shortcut is to skip depreciation and “deal with it at the end”. Take it deliberately and
                  watch the final accounts carry the error.
                </p>
                <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px] mt-2" onClick={deferAdjustment}>
                  Defer this adjustment →
                </button>
              </div>
            )}

            {phase === "transaction" && TX[idx].id === 6 && (
              <p className="mt-3 text-[11.5px] muted leading-relaxed">
                Deliberate mistake:{" "}
                <button type="button" className="underline" style={{ color: "var(--red)" }} onClick={postSingleEntry}>
                  post only the debit side (single entry)
                </button>{" "}
                and watch the trial balance stop agreeing.
              </p>
            )}
          </>
        )}

        {postedEntry && (
          <div
            className="rounded-xl border p-3.5"
            style={{
              borderColor: postedError && !postedError.corrected ? "rgba(229,72,77,0.45)" : "rgba(32,26,17,0.2)",
              background: postedError && !postedError.corrected ? "rgba(229,72,77,0.05)" : "var(--card-bg)",
            }}
          >
            <p className="mono text-[10px] tracking-[0.13em]" style={{ color: "var(--muted)" }}>
              POSTED TO THE LEDGER
            </p>
            <div className="mt-1.5 text-[12.5px] leading-relaxed space-y-0.5">{renderLines(postedEntry.lines)}</div>

            {postedError && (
              <div className="mt-3">
                <p className="text-[13px] font-semibold" style={{ color: postedError.corrected ? "var(--leaf-deep)" : "var(--red)" }}>
                  {postedError.corrected ? "Corrected ✓" : postedError.title}
                </p>
                <p className="text-[12.5px] leading-relaxed mt-1">{postedError.detail}</p>
                {!postedError.corrected && (
                  <>
                    <p className="mono text-[10px] tracking-[0.12em] mt-3" style={{ color: "var(--muted)" }}>
                      CORRECTING ENTRY
                    </p>
                    <div className="mt-1 text-[12.5px] leading-relaxed space-y-0.5">{renderLines(postedError.correction)}</div>
                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                      <button type="button" className="btn btn-primary !py-1.5 !px-3 !text-[12px]" onClick={() => postCorrection(postedError.id)}>
                        {correctionLabel(postedError)}
                      </button>
                      <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px]" onClick={() => goNext()}>
                        Continue with the error →
                      </button>
                    </div>
                  </>
                )}
                {postedError.corrected && (
                  <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px] mt-3" onClick={() => goNext()}>
                    Continue →
                  </button>
                )}
              </div>
            )}

            {!postedError && (
              <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px] mt-3" onClick={() => goNext()}>
                Continue →
              </button>
            )}
          </div>
        )}

        {phase === "final" && status === "imbalanced" && (
          <div className="rounded-xl border p-3.5" style={{ borderColor: "rgba(229,72,77,0.5)", background: "rgba(229,72,77,0.07)" }} role="alert">
            <p className="mono text-[10px] tracking-[0.13em]" style={{ color: "var(--red)" }}>FINAL ACCOUNTS STOPPED</p>
            <p className="text-[15px] font-semibold mt-1">
              The trial balance is out by ₦{Math.abs(tally.diff).toLocaleString()}.
            </p>
            <p className="text-[12.5px] leading-relaxed mt-1.5">
              A one-sided entry posts only one half of a transaction. The debit and credit columns no longer agree, so
              no profit figure or statement of position can be trusted. Repair the missing side, then close the ledger.
            </p>
            {uncorrected.map((error) => (
              <div key={error.id} className="mt-3 rounded-lg p-2.5" style={{ background: "var(--card-bg)" }}>
                <p className="text-[12.5px] font-semibold">{error.title}</p>
                <div className="mt-1 text-[12px] leading-relaxed space-y-0.5">{renderLines(error.correction)}</div>
                <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px] mt-2" onClick={() => postCorrection(error.id)}>
                  {correctionLabel(error)}
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px] mt-3" onClick={reset}>
              Start over
            </button>
          </div>
        )}

        {phase === "final" && status === "closed" && (
          <div className="space-y-4">
            {uncorrectedMisposts.length > 0 && (
              <div className="rounded-xl border p-3" style={{ borderColor: "rgba(229,72,77,0.45)", background: "rgba(229,72,77,0.05)" }}>
                <p className="text-[12.5px] leading-relaxed">
                  <strong>This ledger closed with {uncorrectedMisposts.length} uncorrected {uncorrectedMisposts.length === 1 ? "error" : "errors"}.</strong>{" "}
                  The figures below are what the ledger actually says, not what the transactions meant. Repair an entry
                  to see the intended accounts.
                </p>
                <div className="mt-2.5 space-y-2.5">
                  {uncorrectedMisposts.map((error) => (
                    <div key={error.id} className="rounded-lg p-2.5" style={{ background: "var(--card-bg)" }}>
                      <p className="text-[12.5px] font-semibold">{error.title}</p>
                      <p className="text-[12px] leading-relaxed mt-0.5">{error.detail}</p>
                      <div className="mt-1 text-[12px] leading-relaxed space-y-0.5">{renderLines(error.correction)}</div>
                      <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px] mt-2" onClick={() => postCorrection(error.id)}>
                        {correctionLabel(error)}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {deferred && (
              <div className="rounded-xl border p-3" style={{ borderColor: "rgba(232,114,42,0.45)", background: "rgba(232,114,42,0.07)" }}>
                <p className="text-[12.5px] font-semibold">Deferred depreciation, revealed</p>
                <p className="text-[12.5px] leading-relaxed mt-1">
                  You skipped the ₦1,200 depreciation adjustment. As posted, profit is ₦{profit.toLocaleString()} and
                  assets are ₦{assets.toLocaleString()}. With depreciation, profit would be ₦{restatedProfit.toLocaleString()}
                  {" "}and assets ₦{restatedAssets.toLocaleString()}. That is the deferred effect, not a rounding error.
                </p>
                <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px] mt-2" onClick={() => postCorrection(deferred.id)}>
                  Post the deferred depreciation
                </button>
              </div>
            )}

            <div>
              <p className="mono text-[10px] tracking-[0.13em] mb-1.5" style={{ color: "var(--muted)" }}>
                PROFIT OR LOSS (AS POSTED)
              </p>
              <div className="rounded-xl overflow-hidden border" style={{ borderColor: "rgba(32,26,17,0.18)" }}>
                <table className="w-full text-[12px]">
                  <tbody>
                    <tr><td className="px-3 py-1.5">Sales</td><td className="px-3 py-1.5 text-right mono">{money(sales)}</td></tr>
                    <tr style={{ borderTop: "1px solid rgba(32,26,17,0.11)" }}><td className="px-3 py-1.5">Less purchases</td><td className="px-3 py-1.5 text-right mono">{deduction(purchases)}</td></tr>
                    <tr style={{ borderTop: "1px solid rgba(32,26,17,0.11)" }}><td className="px-3 py-1.5">Less rent</td><td className="px-3 py-1.5 text-right mono">{deduction(rent)}</td></tr>
                    <tr style={{ borderTop: "1px solid rgba(32,26,17,0.11)" }}><td className="px-3 py-1.5">Less depreciation</td><td className="px-3 py-1.5 text-right mono">{deduction(depreciation)}</td></tr>
                    <tr style={{ borderTop: "1.5px solid rgba(32,26,17,0.4)", background: "var(--paper-2)" }}>
                      <td className="px-3 py-1.5 font-semibold">{profit >= 0 ? "Profit for the year" : "Loss for the year"}</td>
                      <td className="px-3 py-1.5 text-right mono font-semibold">₦{Math.abs(profit).toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <p className="mono text-[10px] tracking-[0.13em] mb-1.5" style={{ color: "var(--muted)" }}>
                STATEMENT OF POSITION (AS POSTED)
              </p>
              <div className="rounded-xl overflow-hidden border" style={{ borderColor: "rgba(32,26,17,0.18)" }}>
                <table className="w-full text-[12px]">
                  <tbody>
                    <tr><td className="px-3 py-1.5">Bank</td><td className="px-3 py-1.5 text-right mono">{money(balanceOf("Bank"))}</td></tr>
                    <tr style={{ borderTop: "1px solid rgba(32,26,17,0.11)" }}><td className="px-3 py-1.5">Bola (receivable)</td><td className="px-3 py-1.5 text-right mono">{money(balanceOf("Bola (receivable)"))}</td></tr>
                    <tr style={{ borderTop: "1px solid rgba(32,26,17,0.11)" }}><td className="px-3 py-1.5">Equipment at cost</td><td className="px-3 py-1.5 text-right mono">{money(balanceOf("Equipment"))}</td></tr>
                    <tr style={{ borderTop: "1px solid rgba(32,26,17,0.11)" }}><td className="px-3 py-1.5">Less accumulated depreciation</td><td className="px-3 py-1.5 text-right mono">{deduction(balanceOf("Accum. dep'n"))}</td></tr>
                    <tr style={{ borderTop: "1.5px solid rgba(32,26,17,0.4)", background: "var(--paper-2)" }}><td className="px-3 py-1.5 font-semibold">Total assets</td><td className="px-3 py-1.5 text-right mono font-semibold">{money(assets)}</td></tr>
                    <tr><td className="px-3 py-1.5 pt-2.5">Ada (payable)</td><td className="px-3 py-1.5 pt-2.5 text-right mono">{money(liabilities)}</td></tr>
                    <tr style={{ borderTop: "1px solid rgba(32,26,17,0.11)" }}><td className="px-3 py-1.5">Capital</td><td className="px-3 py-1.5 text-right mono">{money(balanceOf("Capital"))}</td></tr>
                    <tr style={{ borderTop: "1px solid rgba(32,26,17,0.11)" }}><td className="px-3 py-1.5">{profit >= 0 ? "Add profit" : "Less loss"}</td><td className="px-3 py-1.5 text-right mono">{profit >= 0 ? `₦${profit.toLocaleString()}` : `(₦${Math.abs(profit).toLocaleString()})`}</td></tr>
                    <tr style={{ borderTop: "1.5px solid rgba(32,26,17,0.4)", background: "var(--paper-2)" }}><td className="px-3 py-1.5 font-semibold">Capital + liabilities</td><td className="px-3 py-1.5 text-right mono font-semibold">{money(closingCapital + liabilities)}</td></tr>
                  </tbody>
                </table>
              </div>
              <p className="text-[11.5px] muted mt-1.5">
                {assets === closingCapital + liabilities
                  ? "Assets equal capital plus liabilities — the ledger agrees with itself."
                  : "Assets and capital plus liabilities do not agree. Repair the ledger before trusting either figure."}
              </p>
            </div>
          </div>
        )}
      </div>

      {entries.length > 0 && (
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <p className="mono text-[10px] tracking-[0.13em] mb-1.5" style={{ color: "var(--muted)" }}>TRIAL BALANCE (LIVE)</p>
          <div className="rounded-xl overflow-hidden border" style={{ borderColor: "rgba(32,26,17,0.18)" }}>
            <table className="w-full text-[12px]">
              <thead>
                <tr style={{ background: "var(--paper-2)" }}>
                  <th className="text-left px-3 py-1.5 font-semibold">Account</th>
                  <th className="text-right px-3 py-1.5 font-semibold">Debit</th>
                  <th className="text-right px-3 py-1.5 font-semibold">Credit</th>
                </tr>
              </thead>
              <tbody>
                {ACCOUNTS.filter((a) => {
                  const row = tally.rows.get(a)!;
                  return row.dr !== 0 || row.cr !== 0;
                }).map((a) => {
                  const row = tally.rows.get(a)!;
                  return (
                    <tr key={a} style={{ borderTop: "1px solid rgba(32,26,17,0.11)" }}>
                      <td className="px-3 py-1.5">{a}</td>
                      <td className="px-3 py-1.5 text-right mono">{row.dr ? `₦${row.dr.toLocaleString()}` : "—"}</td>
                      <td className="px-3 py-1.5 text-right mono">{row.cr ? `₦${row.cr.toLocaleString()}` : "—"}</td>
                    </tr>
                  );
                })}
                <tr style={{ borderTop: "1.5px solid rgba(32,26,17,0.4)", background: "var(--paper-2)" }}>
                  <td className="px-3 py-1.5 font-semibold">Totals</td>
                  <td className="px-3 py-1.5 text-right mono font-semibold">₦{tally.dr.toLocaleString()}</td>
                  <td className="px-3 py-1.5 text-right mono font-semibold">₦{tally.cr.toLocaleString()}</td>
                </tr>
                {!tally.balanced && (
                  <tr style={{ borderTop: "1px solid rgba(229,72,77,0.35)", background: "rgba(229,72,77,0.06)" }}>
                    <td className="px-3 py-1.5 font-semibold" style={{ color: "var(--red)" }}>Out of balance</td>
                    <td className="px-3 py-1.5 text-right mono font-semibold" style={{ color: "var(--red)" }}>₦{Math.abs(Math.min(0, tally.diff)).toLocaleString()}</td>
                    <td className="px-3 py-1.5 text-right mono font-semibold" style={{ color: "var(--red)" }}>₦{Math.abs(Math.max(0, tally.diff)).toLocaleString()}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <details className="mt-3">
            <summary className="mono text-[10px] tracking-[0.13em] cursor-pointer" style={{ color: "var(--muted)" }}>
              JOURNAL · {entries.length} {entries.length === 1 ? "ENTRY" : "ENTRIES"}
            </summary>
            <div className="mt-1.5 space-y-2">
              {entries.map((entry) => (
                <div key={entry.id} className="rounded-lg p-2.5" style={{ background: "var(--card-bg)", border: "1px solid rgba(32,26,17,0.12)" }}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="mono text-[9.5px] tracking-[0.1em]" style={{ color: "var(--muted)" }}>{entry.label}</p>
                    {entry.wrong && <span className="mono text-[9px] px-1.5 py-0.5 rounded" style={{ background: "rgba(229,72,77,0.1)", color: "var(--red)" }}>ERROR</span>}
                    {entry.correction && <span className="mono text-[9px] px-1.5 py-0.5 rounded" style={{ background: "rgba(34,139,34,0.1)", color: "var(--leaf-deep)" }}>CORRECTION</span>}
                  </div>
                  <div className="mt-1 text-[12px] leading-relaxed space-y-0.5">{renderLines(entry.lines)}</div>
                </div>
              ))}
            </div>
          </details>

          {phase === "final" && status === "closed" && (
            <div className="mt-3 rise flex items-center gap-3 flex-wrap">
              <span className="chip chip-leaf !text-[11.5px]">Balanced ✓</span>
              <span className="text-[12.5px] muted">
                {uncorrected.length === 0
                  ? "No uncorrected entries. Every posting obeyed the rule."
                  : `${uncorrected.length} uncorrected ${uncorrected.length === 1 ? "entry" : "entries"} carried into the accounts.`}
              </span>
              <button type="button" className="btn btn-secondary !py-1.5 !px-3 !text-[12px] ml-auto" onClick={reset}>Try again</button>
            </div>
          )}

          {phase !== "final" && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <span className="text-[11px] muted">Status: {status}. Reset any time.</span>
              <button type="button" className="btn btn-secondary !py-1 !px-2.5 !text-[11px] ml-auto" onClick={reset}>Reset</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
