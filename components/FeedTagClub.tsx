"use client";

import Link from "next/link";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SUBJECT_NAMES, type ClubGroup } from "@/lib/clubs";
import styles from "./FeedTagClub.module.css";

/**
 * "Tag to club" on a feed question: pick a topic group and tag the question
 * into it through /api/clubs/group. Tagged questions rise to the top of that
 * group's race feed, and the question gets a shortcut back into the group.
 */

type Tagged = { slug: string; name: string };

const MEM_KEY = "pg_feed_club_tags";

function readTags(): Record<string, Tagged> {
  if (typeof window === "undefined") return {};
  try {
    const raw = JSON.parse(window.localStorage.getItem(MEM_KEY) ?? "{}") as Record<
      string,
      Tagged
    >;
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function errText(code: string) {
  switch (code) {
    case "rate_limited":
      return "You are tagging quickly — give it a minute and try again.";
    case "unknown_question":
      return "That question is no longer in the bank.";
    case "bad_group":
    case "unknown_group":
      return "That group is not available.";
    default:
      return "Could not tag that question. Try again.";
  }
}

export default function FeedTagClub({
  questionId,
  subject,
  topic,
  stem,
}: {
  questionId: string;
  subject: string;
  topic: string;
  stem?: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState<ClubGroup[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [tagging, setTagging] = useState(false);
  const [error, setError] = useState("");
  const [needAuth, setNeedAuth] = useState(false);
  const [done, setDone] = useState<Tagged | null>(null);
  const [tagged, setTagged] = useState<Tagged | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    setMounted(true);
    setTagged(readTags()[questionId] ?? null);
  }, [questionId]);

  const close = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => closeRef.current?.focus(), 30);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, [open, close]);

  async function openSheet() {
    setOpen(true);
    setDone(null);
    setError("");
    setNeedAuth(false);
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch(
        `/api/clubs/groups?subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("groups");
      const data = (await res.json()) as { ok?: boolean; groups?: ClubGroup[] };
      const list = Array.isArray(data.groups) ? data.groups : [];
      setGroups(list);
      const exact = list.find((g) => g.subject === subject && g.topic === topic) ?? list[0];
      setSelected(exact?.slug ?? "");
      if (!list.length) setLoadError("No topic groups came back. Open Clubs to see every group.");
    } catch {
      setGroups([]);
      setLoadError("Could not load the topic groups. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function tag() {
    if (!selected || tagging) return;
    setTagging(true);
    setError("");
    setNeedAuth(false);
    try {
      const res = await fetch("/api/clubs/group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "tag", group: selected, questionId }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.status === 401) {
        setNeedAuth(true);
        setError("Sign in to tag questions into a group.");
        return;
      }
      if (!res.ok || !data.ok) {
        setError(errText(data.error ?? ""));
        return;
      }
      const g = groups.find((x) => x.slug === selected);
      const entry: Tagged = { slug: selected, name: g?.topicName ?? selected };
      setDone(entry);
      setTagged(entry);
      try {
        const all = { ...readTags(), [questionId]: entry };
        window.localStorage.setItem(MEM_KEY, JSON.stringify(all));
      } catch {
        /* private mode */
      }
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setTagging(false);
    }
  }

  const subjectName = SUBJECT_NAMES[subject] ?? subject;
  const selectedGroup = groups.find((g) => g.slug === selected);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`feed-pill feed-pill-soft ${styles.trigger}`}
        style={{ fontSize: 12, padding: "5px 10px", minHeight: 30, lineHeight: 1.2 }}
        onClick={() => void openSheet()}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {tagged ? `Tagged to ${tagged.name} ✓` : "Tag to club"}
      </button>

      {open && mounted
        ? createPortal(
            <div
              className={styles.backdrop}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) close();
              }}
            >
              <div
                className={styles.sheet}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
              >
                <header className={styles.head}>
                  <div>
                    <p className={styles.kicker}>
                      TAG QUESTION · {subjectName.toUpperCase()}
                    </p>
                    <h2 id={titleId} className={styles.title}>
                      {done ? "Question tagged" : "Pick the group for this question"}
                    </h2>
                  </div>
                  <button
                    ref={closeRef}
                    type="button"
                    className={styles.x}
                    onClick={close}
                    aria-label="Close tag panel"
                  >
                    ✕
                  </button>
                </header>

                <div className={styles.body}>
                  {stem ? (
                    <p className={styles.stem}>
                      {stem.replace(/\s+/g, " ").slice(0, 190)}
                      {stem.length > 190 ? "…" : ""}
                    </p>
                  ) : null}

                  {done ? (
                    <div className={styles.success} role="status">
                      <p className={styles.successTitle}>Tagged to {done.name}</p>
                      <p className={styles.successText}>
                        It now sits at the top of that group’s race feed. Open the group to solve it,
                        talk it through in the thread, or sketch it on the whiteboard.
                      </p>
                      <div className={styles.successActions}>
                        <a
                          className={styles.primary}
                          href={`/clubs/${done.slug}?q=${encodeURIComponent(questionId)}#race`}
                        >
                          Open group race →
                        </a>
                        <a className={styles.ghost} href={`/clubs/${done.slug}`}>
                          Open group thread
                        </a>
                      </div>
                    </div>
                  ) : loading ? (
                    <p className={styles.note} role="status">
                      Loading topic groups…
                    </p>
                  ) : loadError ? (
                    <div className={styles.errBox} role="alert">
                      <p>{loadError}</p>
                      <button type="button" className={styles.ghost} onClick={() => void openSheet()}>
                        Try again
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className={styles.hint}>
                        Pick a topic group from {subjectName}. The group for this question’s topic is
                        first; joining a group is free with an account.
                      </p>
                      <div className={styles.list} role="radiogroup" aria-label="Topic groups">
                        {groups.map((g) => {
                          const on = selected === g.slug;
                          return (
                            <button
                              key={g.slug}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              className={`${styles.option}${on ? " " + styles.optionOn : ""}`}
                              onClick={() => {
                                setSelected(g.slug);
                                setError("");
                                setNeedAuth(false);
                              }}
                            >
                              <span className={styles.optionMain}>
                                <span className={styles.optionName}>{g.topicName}</span>
                                {g.subject === subject && g.topic === topic ? (
                                  <span className={styles.badge}>This topic</span>
                                ) : null}
                              </span>
                              <span className={styles.optionMeta}>
                                {g.count} question{g.count === 1 ? "" : "s"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {error ? (
                    <p className={styles.err} role="alert">
                      {error}{" "}
                      {needAuth ? <Link href="/login">Sign in →</Link> : null}
                    </p>
                  ) : null}
                </div>

                <footer className={styles.foot}>
                  {done ? (
                    <button type="button" className={styles.primary} onClick={close}>
                      Done
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={styles.primary}
                        disabled={!selected || tagging || loading}
                        onClick={() => void tag()}
                      >
                        {tagging
                          ? "Tagging…"
                          : selectedGroup
                            ? `Tag to ${selectedGroup.topicName}`
                            : "Tag question"}
                      </button>
                      <button type="button" className={styles.ghost} onClick={close}>
                        Cancel
                      </button>
                    </>
                  )}
                </footer>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
