"use client";

import Link from "next/link";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { useAuthState } from "@/components/AuthProvider";
import { youtubeIdFromUrl } from "@/lib/features";
import { fmtShareTime, MAX_ANCHORS, MAX_QUESTIONS_PER_ANCHOR, MAX_TOTAL_QUESTIONS } from "@/lib/collab-v2";
import type { CollabQuestion } from "@/lib/collab";
import MathText from "./MathText";

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: any;
  }
}

function loadYouTubeAPI(): Promise<any> {
  return new Promise((resolve) => {
    if (window.YT?.Player) return resolve(window.YT);
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(script);
    }
    const poll = () => {
      if (window.YT?.Player) return resolve(window.YT);
      window.setTimeout(poll, 120);
    };
    poll();
  });
}

type VideoRow = {
  id: string;
  title: string;
  channel: string;
  youtube_id: string;
  topic_slug?: string;
};

type DraftAnchor = {
  key: string;
  label: string;
  tStart: number;
  tEnd?: number;
  questionIds: string[];
};

type PendingMoment = {
  time: number;
  editKey?: string;
};

type PlayerApi = {
  seek: (seconds: number, final?: boolean) => void;
  pause: () => void;
};

/* Hold the timeline still for this long (mouse, pen or finger) and the
   "Attach question" popover appears under that spot. */
const HOLD_MS = 460;
const SEEK_THROTTLE_MS = 120;

const roundTime = (seconds: number) => Math.round(Math.max(0, seconds) * 10) / 10;

function newKey() {
  try {
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    if (id) return id;
  } catch {
    /* fall through */
  }
  return `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function parseTimeInput(raw: string): number | null {
  const value = raw.trim();
  if (!value) return null;
  if (/^\d+(\.\d+)?$/.test(value)) return Math.max(0, Number(value));
  const parts = value.split(":").map((part) => Number(part));
  if (parts.some((part) => !Number.isFinite(part) || part < 0)) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function useSheetLock(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
}

export default function ShareSetComposer() {
  const sp = useSearchParams();
  const { signedIn } = useAuthState();
  const supabase = useMemo(() => createClient(), []);
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<VideoRow | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState(sp.get("youtube") ?? sp.get("url") ?? "");
  const [youtubeTitle, setYoutubeTitle] = useState("");
  const [questions, setQuestions] = useState<CollabQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [questionError, setQuestionError] = useState("");
  const [anchors, setAnchors] = useState<DraftAnchor[]>([]);
  const [note, setNote] = useState("");
  const [recipient, setRecipient] = useState("");
  const [visibility, setVisibility] = useState<"shared" | "private">("shared");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ url: string; token: string; title: string; visibility?: "shared" | "private" } | null>(null);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(0);
  const [duration, setDuration] = useState(0);
  const [manualTime, setManualTime] = useState("");
  const [playerFailed, setPlayerFailed] = useState(false);
  const [pending, setPending] = useState<PendingMoment | null>(null);
  const [questionTick, setQuestionTick] = useState(0);

  const playerApiRef = useRef<PlayerApi | null>(null);
  const scrubbingRef = useRef(false);

  const videoParam = sp.get("video");
  const youtubeId = useMemo(
    () => selectedVideo?.youtube_id ?? youtubeIdFromUrl(youtubeUrl) ?? "",
    [selectedVideo, youtubeUrl]
  );
  const targetTopic = selectedVideo?.topic_slug ?? "";

  const loginNext = sp.toString() ? `/shares/new?${sp.toString()}` : "/shares/new";
  const loginHref = `/login?next=${encodeURIComponent(loginNext)}`;
  const signupHref = `/signup?next=${encodeURIComponent(loginNext)}`;

  useEffect(() => {
    if (signedIn !== true) return;
    supabase
      .from("videos")
      .select("id,title,channel,youtube_id,topic_slug")
      .order("created_at", { ascending: false })
      .limit(60)
      .then(({ data, error: loadError }) => {
        if (loadError) return;
        setVideos((data as VideoRow[]) ?? []);
      });
  }, [signedIn, supabase]);

  useEffect(() => {
    if (!videoParam || selectedVideo || !videos.length) return;
    const found = videos.find((video) => video.id === videoParam);
    if (found) setSelectedVideo(found);
  }, [videoParam, videos, selectedVideo]);

  useEffect(() => {
    if (!videoParam || selectedVideo) return;
    if (videos.some((video) => video.id === videoParam)) return;
    supabase
      .from("videos")
      .select("id,title,channel,youtube_id,topic_slug")
      .eq("id", videoParam)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setSelectedVideo(data as VideoRow);
      });
  }, [videoParam, videos, selectedVideo, supabase]);

  useEffect(() => {
    if (signedIn !== true) return;
    let dead = false;
    setLoadingQuestions(true);
    setQuestionError("");
    let query = supabase
      .from("questions")
      .select("id,stem,options,year,qnum,topic_slug,is_free")
      .eq("is_free", true)
      .order("year", { ascending: false })
      .limit(240);
    if (targetTopic) query = query.eq("topic_slug", targetTopic);
    query.then(({ data, error: loadError }) => {
      if (dead) return;
      if (loadError) {
        setQuestions([]);
        setQuestionError("The free questions could not be loaded. Check your connection and try again.");
      } else {
        setQuestions((data as CollabQuestion[]) ?? []);
      }
      setLoadingQuestions(false);
    });
    return () => {
      dead = true;
    };
  }, [signedIn, supabase, targetTopic, questionTick]);

  useEffect(() => {
    setNow(0);
    setDuration(0);
    setPlayerFailed(false);
    setPending(null);
    setNotice("");
    scrubbingRef.current = false;
  }, [youtubeId]);

  const handleTime = useCallback((time: number, length: number) => {
    if (!scrubbingRef.current) setNow(time);
    if (length > 0) setDuration(length);
  }, []);
  const handlePlayerFail = useCallback(() => setPlayerFailed(true), []);

  const totalQuestions = anchors.reduce((total, anchor) => total + anchor.questionIds.length, 0);
  const videoTargetTitle = selectedVideo?.title || youtubeTitle || (youtubeId ? "A shared YouTube video" : "");
  const questionById = useMemo(() => new Map(questions.map((question) => [question.id, question])), [questions]);

  const editingAnchor = pending
    ? pending.editKey
      ? anchors.find((anchor) => anchor.key === pending.editKey)
      : anchors.find((anchor) => Math.abs(anchor.tStart - pending.time) < 0.05)
    : undefined;
  const otherQuestions = anchors.reduce(
    (total, anchor) => (anchor.key === editingAnchor?.key ? total : total + anchor.questionIds.length),
    0
  );
  const maxPick = pending
    ? Math.min(MAX_QUESTIONS_PER_ANCHOR, Math.max(0, MAX_TOTAL_QUESTIONS - otherQuestions))
    : MAX_QUESTIONS_PER_ANCHOR;

  /* ------------------------- timeline interactions ------------------------ */

  function scrubTo(time: number, final = false) {
    setNow(time);
    playerApiRef.current?.seek(time, final);
    if (final) scrubbingRef.current = false;
  }

  function beginScrub() {
    scrubbingRef.current = true;
    playerApiRef.current?.pause();
  }

  function finishScrub() {
    scrubbingRef.current = false;
  }

  function openMoment(time: number, editKey?: string) {
    const t = roundTime(time);
    const existing = editKey ? anchors.find((anchor) => anchor.key === editKey) : anchors.find((anchor) => Math.abs(anchor.tStart - t) < 0.05);
    if (!existing && anchors.length >= MAX_ANCHORS) {
      setNotice(`A share can carry at most ${MAX_ANCHORS} moments. Remove one before adding another.`);
      return;
    }
    setError("");
    setNotice("");
    setPending({ time: existing?.tStart ?? t, editKey: existing?.key ?? editKey });
    playerApiRef.current?.pause();
    playerApiRef.current?.seek(existing?.tStart ?? t, true);
    setNow(existing?.tStart ?? t);
    scrubbingRef.current = false;
  }

  function attachAt(time: number) {
    const t = Math.min(duration > 0 ? duration : time, roundTime(time));
    openMoment(t);
  }

  function editMoment(anchor: DraftAnchor) {
    openMoment(anchor.tStart, anchor.key);
  }

  function commitPicker(ids: string[]) {
    if (!pending || !ids.length) return;
    const picked = [...new Set(ids)].slice(0, Math.max(1, maxPick));
    const targetKey = editingAnchor?.key;
    if (targetKey) {
      setAnchors((current) =>
        current.map((anchor) => (anchor.key === targetKey ? { ...anchor, questionIds: picked } : anchor))
      );
    } else {
      if (anchors.length >= MAX_ANCHORS) {
        setPending(null);
        setNotice(`A share can carry at most ${MAX_ANCHORS} moments. Remove one before adding another.`);
        return;
      }
      const time = roundTime(pending.time);
      setAnchors((current) => [
        ...current,
        { key: newKey(), label: fmtShareTime(time), tStart: time, questionIds: picked },
      ]);
    }
    setPending(null);
    setNotice("");
  }

  function removeAnchor(key: string) {
    setAnchors((current) => current.filter((anchor) => anchor.key !== key));
    setNotice("");
  }

  /* Fallback only: shown when the YouTube player API could not load at all. */
  function addManualTime() {
    const seconds = parseTimeInput(manualTime);
    if (seconds == null) {
      setError("That time is not readable. Use m:ss or h:mm:ss.");
      return;
    }
    setManualTime("");
    openMoment(seconds);
  }

  async function create() {
    setError("");
    if (!anchors.length) {
      setError("Press and hold on the timeline to attach a question to a moment first.");
      return;
    }
    if (anchors.some((anchor) => anchor.questionIds.length === 0)) {
      setError("Attach at least one question to every moment.");
      return;
    }
    if (totalQuestions > MAX_TOTAL_QUESTIONS) {
      setError(`A share can carry at most ${MAX_TOTAL_QUESTIONS} questions.`);
      return;
    }
    let target:
      | { kind: "video"; id: string }
      | { kind: "youtube"; youtubeId: string; title: string }
      | null = null;
    if (selectedVideo) {
      target = { kind: "video", id: selectedVideo.id };
    } else if (youtubeId) {
      target = { kind: "youtube", youtubeId, title: youtubeTitle.trim() || "A shared YouTube video" };
    }
    if (!target) {
      setError("Paste a YouTube link or choose a video first.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/collab/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target,
          anchors: anchors.map((anchor) => ({
            kind: "video",
            label: anchor.label,
            tStart: anchor.tStart,
            tEnd: anchor.tEnd,
            questionIds: anchor.questionIds,
          })),
          note: note.trim(),
          recipient: recipient.trim(),
          visibility,
        }),
      });
      const data = (await res.json()) as {
        url?: string;
        error?: string;
        share?: { token?: string; target?: { title?: string } };
      };
      if (!res.ok || !data.url || !data.share?.token) {
        setError(data.error ?? "The share could not be created.");
        return;
      }
      setCreated({
        url: data.url,
        token: data.share.token,
        title: data.share.target?.title ?? (videoTargetTitle || "Share"),
        visibility,
      });
    } catch {
      setError("The share could not be created. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the input remains selectable */
    }
  }

  if (created) {
    return (
      <div className="share2-page">
        <header className="share2-head">
          <p className="share2-kicker">{created.visibility === "private" ? "PRIVATE SHARE · SAVED" : "SHARE · LINK READY"}</p>
          <h1 className="display">
            {created.visibility === "private" ? "Saved for your eyes only." : "One link. Every question on the moment."}
          </h1>
          <p className="share2-sub">
            {created.visibility === "private"
              ? "Only you can open this share while signed in. Your tagged moments and questions stay attached."
              : `${recipient.trim() ? `${recipient.trim()} can` : "They can"} open the link without an account. The video
            pauses at each moment with its questions beside it; every perspective joins the wall.`}
          </p>
        </header>
        <section className="share2-done card">
          <p className="share2-kicker">ATTACHED</p>
          <h2 className="display text-[24px]">{created.title}</h2>
          <p className="share2-muted">
            {anchors.length} {anchors.length === 1 ? "moment" : "moments"} · {totalQuestions} questions
          </p>
          <div className="share2-linkbox">
            <input readOnly value={created.url} aria-label="Share link" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn btn-primary !py-2.5 !px-4 !text-[13.5px]" onClick={() => void copy()}>
              {copied ? "Copied ✓" : "Copy link"}
            </button>
          </div>
          <div className="share2-actions">
            <a href={created.url} target="_blank" rel="noreferrer" className="watch-tool">◉ Open as recipient</a>
            <a href={`/shares/${created.token}`} className="watch-tool">▤ See the answers</a>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${created.title} — share: ${created.url}`)}`}
              target="_blank"
              rel="noreferrer"
              className="watch-tool"
            >
              WhatsApp
            </a>
            <button
              type="button"
              className="watch-tool"
              onClick={() => {
                setCreated(null);
                setAnchors([]);
                setNote("");
                setRecipient("");
                setVisibility("shared");
                setError("");
                setNotice("");
              }}
            >
              ＋ Build another
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (signedIn === null) {
    return (
      <div className="share2-page">
        <p className="share2-muted">Checking your session…</p>
      </div>
    );
  }

  if (signedIn === false) {
    return (
      <div className="share2-page">
        <header className="share2-head">
          <p className="share2-kicker">SHARE · VIDEO MOMENTS</p>
          <h1 className="display">Send a lecture, with questions on the moments.</h1>
          <p className="share2-sub">
            Scrub or play to a moment, press and hold on the timeline to attach a question, and send one link. Every
            perspective joins the wall beside the moment.
          </p>
        </header>
        <section className="share2-card card">
          <p className="share2-kicker">ONE STEP BEFORE BUILDING</p>
          <h2 className="display text-[24px] mt-1">Sign in to keep the answers.</h2>
          <p className="share2-muted mt-2">
            A share needs an owner so perspectives have somewhere to gather. Reading and answering a shared link
            stays account-free. Building from an article? Open any article and choose Build a share.
          </p>
          <div className="share2-actions">
            <Link href={loginHref} className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Sign in</Link>
            <Link href={signupHref} className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Create an account</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="share2-page">
      <header className="share2-head">
        <p className="share2-kicker">SHARE · VIDEO MOMENTS</p>
        <h1 className="display">Send a lecture, with the questions in place.</h1>
        <p className="share2-sub">
          Paste a YouTube link or choose a video from the hall, scrub to a moment, then press and hold on the timeline
          to attach free questions there. The recipient gets one link; every perspective joins the wall beside the
          moment. For an article, open it and choose Build a share to tag a passage or section.
        </p>
      </header>

      <div className="share2-grid">
        <section className="share2-card card" aria-label="Choose the video">
          <div className="share2-card-head">
            <div>
              <p className="share2-kicker">01 · THE VIDEO</p>
              <h2 className="display text-[23px]">Paste a link or choose a video.</h2>
            </div>
            <span className="share2-count">{youtubeId ? "link ready" : "no link"}</span>
          </div>
          <label className="share2-field">
            <span>YOUTUBE URL</span>
            <input
              value={youtubeUrl}
              onChange={(event) => {
                setYoutubeUrl(event.target.value);
                setSelectedVideo(null);
                setAnchors([]);
                setPending(null);
                setNotice("");
                setError("");
              }}
              placeholder="https://www.youtube.com/watch?v=…"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label className="share2-field">
            <span>OR A VIDEO FROM THE HALL</span>
            <select
              value={selectedVideo?.id ?? ""}
              onChange={(event) => {
                const next = videos.find((video) => video.id === event.target.value) ?? null;
                setSelectedVideo(next);
                setYoutubeUrl("");
                setAnchors([]);
                setPending(null);
                setNotice("");
                setError("");
              }}
            >
              <option value="">Choose a video…</option>
              {videos.map((video) => (
                <option key={video.id} value={video.id}>
                  {video.title} · {video.channel}
                </option>
              ))}
            </select>
          </label>
          {selectedVideo && <p className="share2-source-title">{selectedVideo.title}</p>}
          {youtubeId ? (
            <>
              <BuilderPlayer
                youtubeId={youtubeId}
                onTime={handleTime}
                apiRef={playerApiRef}
                onFail={handlePlayerFail}
              />
              <div className="share2-player-bar">
                <span className="mono text-[10px]">AT {fmtShareTime(now)}</span>
                <span className="mono text-[10px] muted">
                  {duration ? `OF ${fmtShareTime(duration)}` : "TIMELINE LOADS WITH THE VIDEO"}
                </span>
              </div>
              <TimelineTrack
                key={youtubeId}
                duration={duration}
                current={now}
                anchors={anchors}
                onScrubStart={beginScrub}
                onScrub={scrubTo}
                onScrubEnd={finishScrub}
                onAttach={attachAt}
                onEditAnchor={editMoment}
              />
              <p className="share2-tl-hint">
                <span className="share2-tl-hint-mark" aria-hidden>✎</span>
                <span>
                  Drag to seek. Press and hold on the timeline to attach a question at that moment
                  {anchors.length ? "; tap a numbered marker to edit its questions." : "."}
                </span>
              </p>
              {playerFailed && (
                <div className="share2-manual">
                  <label className="share2-field">
                    <span>PLAYER UNAVAILABLE · ADD A TIME MANUALLY</span>
                    <input
                      value={manualTime}
                      onChange={(event) => setManualTime(event.target.value)}
                      placeholder="e.g. 2:30"
                      inputMode="text"
                    />
                  </label>
                  <button type="button" className="btn btn-secondary !py-2 !px-4 !text-[13px]" onClick={addManualTime}>
                    Attach questions
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="share2-empty">Paste a public YouTube link or choose a video from the hall.</p>
          )}
          {!selectedVideo && youtubeId && (
            <label className="share2-field">
              <span>WHAT SHOULD WE CALL IT? <em>(optional)</em></span>
              <input
                value={youtubeTitle}
                onChange={(event) => setYoutubeTitle(event.target.value)}
                placeholder="e.g. Osmosis in 8 minutes"
                maxLength={140}
              />
            </label>
          )}
        </section>

        <section className="share2-card card" aria-label="Moments and questions">
          <div className="share2-card-head">
            <div>
              <p className="share2-kicker">02 · THE MOMENTS</p>
              <h2 className="display text-[23px]">Attach questions where they belong.</h2>
            </div>
            <span className={`share2-count ${totalQuestions > MAX_TOTAL_QUESTIONS ? "is-warn" : ""}`}>
              {anchors.length}/{MAX_ANCHORS} moments · {totalQuestions}/{MAX_TOTAL_QUESTIONS} questions
            </span>
          </div>

          {anchors.length === 0 ? (
            <p className="share2-empty">
              Scrub to a spot in the video, then press and hold on the timeline (or right-click it) and choose{" "}
              <strong>Attach question</strong>. Pick up to {MAX_QUESTIONS_PER_ANCHOR} free questions for that moment.
            </p>
          ) : (
            <div className="share2-anchor-list">
              {anchors.map((anchor, index) => (
                <article className="share2-anchor" key={anchor.key}>
                  <header className="share2-anchor-head">
                    <div className="min-w-0">
                      <p className="share2-kicker">MOMENT {String(index + 1).padStart(2, "0")}</p>
                      <h3 className="share2-anchor-title">{anchor.label}</h3>
                    </div>
                    <button
                      type="button"
                      className="share2-remove"
                      onClick={() => removeAnchor(anchor.key)}
                      aria-label="Remove this moment"
                    >
                      ✕
                    </button>
                  </header>
                  {anchor.questionIds.length > 0 && (
                    <ul className="share2-anchor-qs">
                      {anchor.questionIds.map((id) => {
                        const question = questionById.get(id);
                        return (
                          <li key={id}>
                            {question ? <MathText text={question.stem} /> : <span className="share2-muted">Attached question</span>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <div className="share2-anchor-actions">
                    <p className="share2-muted">
                      {anchor.questionIds.length}/{MAX_QUESTIONS_PER_ANCHOR} questions attached
                    </p>
                    <button type="button" className="watch-tool" onClick={() => editMoment(anchor)}>
                      Edit questions
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {notice && (
            <p className="share2-notice" role="status">
              {notice}
            </p>
          )}

          <div className="share2-meta">
            <label className="share2-field">
              <span>WHO IS IT FOR? <em>(optional)</em></span>
              <input value={recipient} onChange={(event) => setRecipient(event.target.value)} maxLength={120} placeholder="e.g. my study group" />
            </label>
            <label className="share2-field">
              <span>WHY THESE QUESTIONS? <em>(optional)</em></span>
              <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={500} placeholder="A sentence of context." />
            </label>
            <div className="share2-field" role="radiogroup" aria-label="Who can open this share">
              <span>WHO CAN OPEN IT?</span>
              <div className="share2-visibility">
                <button
                  type="button"
                  role="radio"
                  aria-checked={visibility === "shared"}
                  data-on={visibility === "shared" ? "1" : "0"}
                  onClick={() => setVisibility("shared")}
                >
                  Anyone with the link
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={visibility === "private"}
                  data-on={visibility === "private" ? "1" : "0"}
                  onClick={() => setVisibility("private")}
                >
                  Private · only me
                </button>
              </div>
            </div>
          </div>

          {error && <p className="share2-error" role="alert">{error}</p>}

          <div className="share2-submit">
            <div>
              <p className="share2-kicker">03 · SEND IT</p>
              <p className="share2-muted">One link. Every moment, every question, every answer.</p>
            </div>
            <button
              type="button"
              className="btn btn-primary !py-3 !px-6 !text-[14.5px]"
              disabled={busy || !anchors.length || totalQuestions === 0}
              onClick={() => void create()}
            >
              {busy ? "Creating the link…" : visibility === "private" ? "Save private share →" : "Create the share link →"}
            </button>
          </div>
        </section>
      </div>

      {pending && (
        <VideoQuestionSheet
          key={pending.editKey ?? String(pending.time)}
          pending={pending}
          editing={Boolean(editingAnchor)}
          existingIds={editingAnchor?.questionIds ?? []}
          questions={questions}
          loading={loadingQuestions}
          error={questionError}
          maxPick={maxPick}
          videoTitle={videoTargetTitle}
          onRetry={() => setQuestionTick((tick) => tick + 1)}
          onClose={() => setPending(null)}
          onCommit={commitPicker}
        />
      )}
    </div>
  );
}

/* ----------------------- interactive timeline rail ----------------------- */

type TimelineTrackProps = {
  duration: number;
  current: number;
  anchors: DraftAnchor[];
  onScrubStart: () => void;
  onScrub: (time: number, final?: boolean) => void;
  onScrubEnd: () => void;
  onAttach: (time: number) => void;
  onEditAnchor: (anchor: DraftAnchor) => void;
};

function TimelineTrack({
  duration,
  current,
  anchors,
  onScrubStart,
  onScrub,
  onScrubEnd,
  onAttach,
  onEditAnchor,
}: TimelineTrackProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const holdTimer = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const longFiredRef = useRef(false);
  const lastTimeRef = useRef(0);
  const pressureBaseRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [holding, setHolding] = useState(false);
  const [dragTime, setDragTime] = useState<number | null>(null);
  const [pop, setPop] = useState<{ time: number; pct: number } | null>(null);

  const disabled = duration <= 0;

  const pctOf = useCallback(
    (time: number) => (duration > 0 ? Math.min(100, Math.max(0, (time / duration) * 100)) : 0),
    [duration]
  );

  const timeFromClientX = useCallback(
    (clientX: number) => {
      const el = railRef.current;
      if (!el || duration <= 0) return 0;
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
      return roundTime(ratio * duration);
    },
    [duration]
  );

  const clearHold = useCallback(() => {
    if (holdTimer.current != null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }, []);

  const openHoldPop = useCallback(() => {
    longFiredRef.current = true;
    setHolding(false);
    const time = lastTimeRef.current;
    setPop({ time, pct: pctOf(time) });
    setDragTime(time);
    onScrub(time, false);
    try {
      navigator.vibrate?.(12);
    } catch {
      /* vibrate not supported */
    }
  }, [onScrub, pctOf]);

  const armHold = useCallback(() => {
    clearHold();
    if (disabled) return;
    setHolding(true);
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      if (!draggingRef.current) return;
      openHoldPop();
    }, HOLD_MS);
  }, [clearHold, disabled, openHoldPop]);

  useEffect(() => () => clearHold(), [clearHold]);

  useEffect(() => {
    if (disabled) setPop(null);
  }, [disabled]);

  useEffect(() => {
    if (!pop) return;
    const onDocDown = (event: PointerEvent) => {
      if (railRef.current && event.target instanceof Node && railRef.current.contains(event.target)) return;
      setPop(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPop(null);
    };
    document.addEventListener("pointerdown", onDocDown, true);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDocDown, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [pop]);

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (disabled) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    setPop(null);
    try {
      railRef.current?.setPointerCapture(event.pointerId);
    } catch {
      /* older browsers */
    }
    pointerIdRef.current = event.pointerId;
    draggingRef.current = true;
    longFiredRef.current = false;
    pressureBaseRef.current = event.pressure || 0;
    setDragging(true);
    onScrubStart();
    const time = timeFromClientX(event.clientX);
    lastTimeRef.current = time;
    setDragTime(time);
    onScrub(time, false);
    armHold();
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    if (longFiredRef.current) return;
    const time = timeFromClientX(event.clientX);
    lastTimeRef.current = time;
    setDragTime(time);
    onScrub(time, false);
    /* A harder press (force/pressure-sensitive pen or touch) fires straight away. */
    if (
      event.pointerType !== "mouse" &&
      event.pressure > 0 &&
      event.pressure >= 0.85 &&
      event.pressure > pressureBaseRef.current + 0.25
    ) {
      clearHold();
      openHoldPop();
      return;
    }
    /* Keep holding still after scrubbing: the popover appears at this spot. */
    armHold();
  }

  function endPointer(event: ReactPointerEvent<HTMLDivElement>, cancelled = false) {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    clearHold();
    setHolding(false);
    draggingRef.current = false;
    pointerIdRef.current = null;
    try {
      railRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
    const time = lastTimeRef.current;
    if (!cancelled) onScrub(time, true);
    onScrubEnd();
    setDragging(false);
    setDragTime(null);
    if (!longFiredRef.current) setPop(null);
  }

  function handleContextMenu(event: ReactMouseEvent<HTMLDivElement>) {
    if (disabled) return;
    event.preventDefault();
    const time = timeFromClientX(event.clientX);
    lastTimeRef.current = time;
    onScrubStart();
    onScrub(time, true);
    onScrubEnd();
    setPop({ time, pct: pctOf(time) });
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const step = event.shiftKey ? 30 : 5;
      const base = dragTime ?? current;
      const time = roundTime(Math.min(duration, Math.max(0, base + (event.key === "ArrowRight" ? step : -step))));
      lastTimeRef.current = time;
      onScrubStart();
      onScrub(time, true);
      onScrubEnd();
      setPop(null);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const time = roundTime(Math.min(duration, Math.max(0, dragTime ?? current)));
      onScrubStart();
      onScrub(time, true);
      onScrubEnd();
      onAttach(time);
    }
  }

  const displayTime = dragTime ?? current;
  const pct = pctOf(displayTime);

  return (
    <div className="share2-tl">
      <div
        ref={railRef}
        className={`share2-tl-rail${dragging ? " is-dragging" : ""}${holding ? " is-holding" : ""}${disabled ? " is-loading" : ""}`}
        role="slider"
        tabIndex={0}
        aria-label="Video timeline. Drag to seek; press and hold or right-click to attach a question."
        aria-valuemin={0}
        aria-valuemax={Math.max(0, Math.round(duration))}
        aria-valuenow={Math.max(0, Math.round(displayTime))}
        aria-valuetext={`${fmtShareTime(displayTime)} of ${fmtShareTime(duration)}`}
        aria-disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => endPointer(event)}
        onPointerCancel={(event) => endPointer(event, true)}
        onContextMenu={handleContextMenu}
        onKeyDown={handleKeyDown}
      >
        <div className="share2-tl-track" aria-hidden="true">
          <span className="share2-tl-fill" style={{ width: `${pct}%` }} />
        </div>
        {anchors.map((anchor, index) => (
          <button
            key={anchor.key}
            type="button"
            className="share2-tl-marker"
            style={{ left: `${pctOf(anchor.tStart)}%` }}
            title={`Moment ${index + 1} at ${fmtShareTime(anchor.tStart)} · edit questions`}
            aria-label={`Edit questions at moment ${index + 1}, ${fmtShareTime(anchor.tStart)}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              setPop(null);
              onEditAnchor(anchor);
            }}
          >
            {index + 1}
          </button>
        ))}
        <span className="share2-tl-thumb" style={{ left: `${pct}%` }} aria-hidden="true" />
        {pop && (
          <div
            className="share2-tl-pop"
            style={{ left: `clamp(100px, ${pop.pct}%, calc(100% - 100px))` }}
            role="dialog"
            aria-label={`Attach a question at ${fmtShareTime(pop.time)}`}
            onPointerDown={(event) => event.stopPropagation()}
            onContextMenu={(event) => event.preventDefault()}
          >
            <span className="share2-tl-pop-time mono">{fmtShareTime(pop.time)}</span>
            <button
              type="button"
              className="share2-tl-pop-btn"
              onClick={() => {
                const time = pop.time;
                setPop(null);
                onAttach(time);
              }}
            >
              <span aria-hidden>＋</span> Attach question
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------- question picker sheet ------------------------- */

function VideoQuestionSheet({
  pending,
  editing,
  existingIds,
  questions,
  loading,
  error,
  maxPick,
  videoTitle,
  onRetry,
  onClose,
  onCommit,
}: {
  pending: PendingMoment;
  editing: boolean;
  existingIds: string[];
  questions: CollabQuestion[];
  loading: boolean;
  error: string;
  maxPick: number;
  videoTitle: string;
  onRetry: () => void;
  onClose: () => void;
  onCommit: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>(() => existingIds.slice(0, MAX_QUESTIONS_PER_ANCHOR));
  const searchRef = useRef<HTMLInputElement>(null);
  useSheetLock(true, onClose);

  useEffect(() => {
    const id = window.setTimeout(() => searchRef.current?.focus(), 80);
    return () => window.clearTimeout(id);
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return questions;
    return questions.filter((question) => {
      const hay = [
        question.stem,
        question.topic_slug.replace(/-/g, " "),
        String(question.year),
        String(question.qnum),
      ]
        .join(" ")
        .toLowerCase();
      return needle.split(/\s+/).every((token) => hay.includes(token));
    });
  }, [questions, query]);

  function toggle(id: string) {
    setPicked((current) => {
      if (current.includes(id)) return current.filter((entry) => entry !== id);
      if (current.length >= maxPick) return current;
      return [...current, id];
    });
  }

  const atLimit = picked.length >= maxPick;

  return (
    <div
      className="study-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="study-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Edit the questions at this moment" : "Attach a question at this moment"}
      >
        <header className="study-sheet-head">
          <div>
            <p className="study-kicker">{editing ? "EDIT MOMENT" : "VIDEO MOMENT"}</p>
            <h2 className="display">{editing ? "Questions at this moment" : "Attach a question"}</h2>
          </div>
          <button type="button" className="study-x" onClick={onClose} aria-label="Close question picker">✕</button>
        </header>
        <div className="study-sheet-body">
          <blockquote className="study-quote">
            <span className="study-quote-heading">MOMENT AT {fmtShareTime(pending.time)}</span>
            <p>{videoTitle || "This video moment"}</p>
          </blockquote>
          <label className="study-search">
            <span className="sr-only">Search free questions for this moment</span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search free questions by wording, topic or year…"
              aria-label="Search free questions for this moment"
            />
          </label>
          {loading ? (
            <p className="study-empty">Loading free questions…</p>
          ) : error ? (
            <div className="study-empty">
              <p>{error}</p>
              <button type="button" className="watch-tool" onClick={onRetry}>Try again</button>
            </div>
          ) : filtered.length === 0 ? (
            <p className="study-empty">
              {questions.length
                ? "No question matches that search. Try a shorter phrase."
                : "There are no free-shelf questions loaded for this video's topic yet, so this moment cannot carry a question."}
            </p>
          ) : (
            <div className="study-qlist">
              {filtered.slice(0, 80).map((question) => {
                const active = picked.includes(question.id);
                const blocked = !active && atLimit;
                return (
                  <button
                    key={question.id}
                    type="button"
                    className="study-qrow"
                    data-picked={active ? "1" : "0"}
                    data-blocked={blocked ? "1" : "0"}
                    aria-pressed={active}
                    onClick={() => toggle(question.id)}
                  >
                    <span className="study-qcheck" aria-hidden>{active ? "✓" : "+"}</span>
                    <span className="min-w-0">
                      <span className="study-qstem"><MathText text={question.stem} /></span>
                      <span className="study-qmeta">
                        {question.topic_slug.replace(/-/g, " ")} · {question.year} · Q{question.qnum}
                      </span>
                    </span>
                  </button>
                );
              })}
              {filtered.length > 80 && (
                <p className="study-muted">Showing the first 80 matches. Search to narrow.</p>
              )}
            </div>
          )}
        </div>
        <footer className="study-sheet-foot">
          <span className="study-count">
            {picked.length}/{maxPick} selected{atLimit ? " · limit reached" : ""}
          </span>
          <button
            type="button"
            className="btn btn-primary !py-2.5 !px-5 !text-[14px]"
            disabled={!picked.length || maxPick === 0}
            onClick={() => onCommit(picked)}
          >
            {editing
              ? "Save questions"
              : picked.length === 1
                ? "Attach 1 question"
                : `Attach ${picked.length} questions`}
          </button>
        </footer>
      </div>
    </div>
  );
}

/* ----------------------------- YouTube player ---------------------------- */

function BuilderPlayer({
  youtubeId,
  onTime,
  apiRef,
  onFail,
}: {
  youtubeId: string;
  onTime: (time: number, duration: number) => void;
  apiRef: { current: PlayerApi | null };
  onFail: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const timer = useRef<number | null>(null);
  const onTimeRef = useRef(onTime);
  const onFailRef = useRef(onFail);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onTimeRef.current = onTime;
  }, [onTime]);

  useEffect(() => {
    onFailRef.current = onFail;
  }, [onFail]);

  useEffect(() => {
    let dead = false;
    setReady(false);
    setFailed(false);
    apiRef.current = null;
    let seekTimer: number | null = null;
    let lastSeek = 0;
    let pendingSeconds = 0;
    let desired: number | null = null;
    let attempts = 0;
    let lastAttempt = 0;

    const runSeek = () => {
      lastSeek = Date.now();
      lastAttempt = Date.now();
      attempts += 1;
      try {
        player.current?.seekTo?.(desired ?? pendingSeconds, true);
      } catch {
        /* player not ready */
      }
    };

    const fail = () => {
      if (dead) return;
      setFailed(true);
      onFailRef.current();
    };

    const failTimer = window.setTimeout(() => {
      if (!dead && !player.current) fail();
    }, 9000);

    loadYouTubeAPI().then((YT) => {
      if (dead || !host.current) return;
      window.clearTimeout(failTimer);
      host.current.replaceChildren();
      const target = document.createElement("div");
      host.current.appendChild(target);
      /* Recover if the API arrived after the fallback appeared. */
      setFailed(false);
      player.current = new YT.Player(target, {
        videoId: youtubeId,
        playerVars: { autoplay: 0, rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: () => {
            if (dead) return;
            setReady(true);
            try {
              onTimeRef.current(player.current.getCurrentTime() ?? 0, player.current.getDuration() ?? 0);
            } catch {
              /* player warming up */
            }
            apiRef.current = {
              seek: (seconds, final) => {
                pendingSeconds = Math.max(0, seconds);
                desired = pendingSeconds;
                if (final) {
                  attempts = 0;
                  if (seekTimer != null) {
                    window.clearTimeout(seekTimer);
                    seekTimer = null;
                  }
                  runSeek();
                  return;
                }
                const wait = SEEK_THROTTLE_MS - (Date.now() - lastSeek);
                if (wait <= 0) runSeek();
                else if (seekTimer == null) {
                  seekTimer = window.setTimeout(() => {
                    seekTimer = null;
                    runSeek();
                  }, wait);
                }
              },
              pause: () => {
                try {
                  player.current?.pauseVideo?.();
                } catch {
                  /* player not ready */
                }
              },
            };
            timer.current = window.setInterval(() => {
              try {
                const time = player.current.getCurrentTime() ?? 0;
                const length = player.current.getDuration() ?? 0;
                if (desired != null) {
                  if (Math.abs(time - desired) <= 1.2) {
                    desired = null;
                    if (seekTimer != null) {
                      window.clearTimeout(seekTimer);
                      seekTimer = null;
                    }
                  } else if (Date.now() - lastAttempt >= 520) {
                    if (attempts < 10) {
                      runSeek();
                    } else {
                      desired = null;
                    }
                    /* While the player catches up, keep the UI on the target. */
                    onTimeRef.current(desired ?? time, length);
                    return;
                  } else {
                    onTimeRef.current(desired, length);
                    return;
                  }
                }
                onTimeRef.current(time, length);
              } catch {
                /* player not ready */
              }
            }, 320);
          },
          onError: fail,
        },
      });
    });

    return () => {
      dead = true;
      window.clearTimeout(failTimer);
      if (seekTimer != null) window.clearTimeout(seekTimer);
      if (timer.current) window.clearInterval(timer.current);
      apiRef.current = null;
      try {
        player.current?.destroy?.();
      } catch {
        /* already gone */
      }
      player.current = null;
    };
  }, [youtubeId, apiRef]);

  return (
    <div className="share2-preview">
      <div
        ref={host}
        className="share2-player-host"
        style={failed ? { display: "none" } : undefined}
      />
      {!ready && !failed && <p className="share2-builder-loading">Loading the player…</p>}
      {failed && (
        <>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
            title="YouTube preview"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
            allowFullScreen
          />
          <p className="share2-muted">
            The player API did not load. Reload to use the hold-on-timeline interaction; you can add a time manually
            below in the meantime.
          </p>
        </>
      )}
    </div>
  );
}
