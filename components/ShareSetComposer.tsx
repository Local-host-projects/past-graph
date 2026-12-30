"use client";

import Link from "next/link";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { useAuthState } from "@/components/AuthProvider";
import { youtubeIdFromUrl } from "@/lib/features";
import { fmtShareTime, MAX_ANCHORS, MAX_QUESTIONS_PER_ANCHOR, MAX_TOTAL_QUESTIONS } from "@/lib/collab-v2";
import { parseArticleBlocks, type ArticleBlock } from "@/lib/connections";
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

type ArticleRow = {
  slug: string;
  title: string;
  subject_slug?: string;
  topic_slug?: string;
  body: string;
};

type VideoRow = {
  id: string;
  title: string;
  channel: string;
  youtube_id: string;
  topic_slug?: string;
};

type DraftAnchor = {
  key: string;
  kind: "article" | "video";
  label: string;
  quote?: string;
  heading?: string;
  blockIndex?: number;
  tStart?: number;
  tEnd?: number;
  questionIds: string[];
};

type Passage = {
  key: string;
  heading: string;
  quote?: string;
  blockIndex: number;
  preview: string;
};

function newKey() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 16);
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

function passagesFor(article: ArticleRow): Passage[] {
  const blocks = parseArticleBlocks(article.body);
  const out: Passage[] = [];
  let heading = "";
  blocks.forEach((block: ArticleBlock, index) => {
    if (block.kind === "h2") {
      heading = block.text;
      out.push({
        key: `h-${index}`,
        heading,
        blockIndex: index,
        preview: heading,
      });
      return;
    }
    if (block.kind === "ul") {
      block.items.forEach((item, itemIndex) => {
        out.push({
          key: `l-${index}-${itemIndex}`,
          heading,
          quote: item,
          blockIndex: index,
          preview: item,
        });
      });
      return;
    }
    out.push({
      key: `p-${index}`,
      heading,
      quote: block.text,
      blockIndex: index,
      preview: block.text,
    });
  });
  return out;
}

export default function ShareSetComposer() {
  const sp = useSearchParams();
  const { signedIn } = useAuthState();
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<"article" | "video">("article");
  const [articles, setArticles] = useState<ArticleRow[]>([]);
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<ArticleRow | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<VideoRow | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState(sp.get("youtube") ?? "");
  const [youtubeTitle, setYoutubeTitle] = useState("");
  const [questions, setQuestions] = useState<CollabQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [anchors, setAnchors] = useState<DraftAnchor[]>([]);
  const [note, setNote] = useState("");
  const [recipient, setRecipient] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ url: string; title: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(0);
  const [duration, setDuration] = useState(0);
  const [manualTime, setManualTime] = useState("");
  const [rangeStart, setRangeStart] = useState<number | null>(null);
  const preseeded = useRef(false);

  const articleParam = sp.get("article");
  const quoteParam = sp.get("quote");
  const headingParam = sp.get("heading");
  const videoParam = sp.get("video");
  const youtubeId = useMemo(
    () => selectedVideo?.youtube_id ?? youtubeIdFromUrl(youtubeUrl) ?? "",
    [selectedVideo, youtubeUrl]
  );
  const targetTopic = tab === "article" ? selectedArticle?.topic_slug ?? "" : selectedVideo?.topic_slug ?? "";

  useEffect(() => {
    if (signedIn !== true) return;
    supabase
      .from("articles")
      .select("slug,title,subject_slug,topic_slug,body")
      .order("title", { ascending: true })
      .limit(80)
      .then(({ data, error: loadError }) => {
        if (loadError) return;
        setArticles(
          ((data as ArticleRow[]) ?? []).map((article) => ({ ...article, body: article.body ?? "" }))
        );
      });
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

  /* Deep links from an article passage or a video page. */
  useEffect(() => {
    if (!articleParam || selectedArticle || !articles.length) return;
    const found = articles.find((article) => article.slug === articleParam);
    if (found) {
      setSelectedArticle(found);
      setTab("article");
    }
  }, [articleParam, articles, selectedArticle]);

  useEffect(() => {
    if (!articleParam || selectedArticle || !articles.length) return;
    const found = articles.find((article) => article.slug === articleParam);
    if (found) return;
    supabase
      .from("articles")
      .select("slug,title,subject_slug,topic_slug,body")
      .eq("slug", articleParam)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setSelectedArticle({ ...(data as ArticleRow), body: (data as ArticleRow).body ?? "" });
          setTab("article");
        }
      });
  }, [articleParam, articles, selectedArticle, supabase]);

  useEffect(() => {
    if (!videoParam || selectedVideo || !videos.length) return;
    const found = videos.find((video) => video.id === videoParam);
    if (found) {
      setSelectedVideo(found);
      setTab("video");
    }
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
        if (data) {
          setSelectedVideo(data as VideoRow);
          setTab("video");
        }
      });
  }, [videoParam, videos, selectedVideo, supabase]);

  useEffect(() => {
    if (preseeded.current || !selectedArticle) return;
    if (!articleParam || (!quoteParam && !headingParam)) return;
    preseeded.current = true;
    setAnchors([
      {
        key: newKey(),
        kind: "article",
        label: quoteParam ? `“${quoteParam.slice(0, 100)}”` : headingParam || selectedArticle.title,
        quote: quoteParam || undefined,
        heading: headingParam || undefined,
        questionIds: [],
      },
    ]);
  }, [articleParam, headingParam, quoteParam, selectedArticle]);

  useEffect(() => {
    if (signedIn !== true) return;
    let dead = false;
    setLoadingQuestions(true);
    let query = supabase
      .from("questions")
      .select("id,stem,options,year,qnum,topic_slug,is_free")
      .eq("is_free", true)
      .order("year", { ascending: false })
      .limit(240);
    if (targetTopic) query = query.eq("topic_slug", targetTopic);
    query.then(({ data, error: loadError }) => {
      if (dead) return;
      if (!loadError) setQuestions((data as CollabQuestion[]) ?? []);
      setLoadingQuestions(false);
    });
    return () => {
      dead = true;
    };
  }, [signedIn, supabase, targetTopic]);

  const passages = useMemo(() => (selectedArticle ? passagesFor(selectedArticle) : []), [selectedArticle]);
  const totalQuestions = anchors.reduce((total, anchor) => total + anchor.questionIds.length, 0);
  const videoTargetTitle = selectedVideo?.title || youtubeTitle || (youtubeId ? "A shared YouTube video" : "");

  function addAnchor(next: Omit<DraftAnchor, "key" | "questionIds">) {
    setError("");
    if (anchors.length >= MAX_ANCHORS) {
      setError(`A study set can carry at most ${MAX_ANCHORS} passages or moments.`);
      return;
    }
    setAnchors((current) => {
      const duplicate = current.some(
        (anchor) =>
          anchor.kind === next.kind &&
          anchor.quote === next.quote &&
          anchor.heading === next.heading &&
          anchor.tStart === next.tStart &&
          anchor.tEnd === next.tEnd
      );
      if (duplicate) return current;
      return [...current, { ...next, key: newKey(), questionIds: [] }];
    });
  }

  function addPassage(passage: Passage) {
    addAnchor({
      kind: "article",
      label: passage.quote
        ? `“${passage.preview.length > 100 ? `${passage.preview.slice(0, 99)}…` : passage.preview}”`
        : passage.heading || selectedArticle?.title || "Article section",
      quote: passage.quote,
      heading: passage.heading || undefined,
      blockIndex: passage.blockIndex,
    });
  }

  function addMoment(start: number, end?: number) {
    if (!Number.isFinite(start) || start < 0) {
      setError("Enter a valid time, for example 2:30.");
      return;
    }
    const safeEnd = end != null && end > start ? Math.round(end * 10) / 10 : undefined;
    addAnchor({
      kind: "video",
      label: safeEnd != null ? `${fmtShareTime(start)}–${fmtShareTime(safeEnd)}` : fmtShareTime(start),
      tStart: Math.round(start * 10) / 10,
      tEnd: safeEnd,
    });
  }

  function addManualTime() {
    const seconds = parseTimeInput(manualTime);
    if (seconds == null) {
      setError("That time is not readable. Use m:ss or h:mm:ss.");
      return;
    }
    addMoment(seconds);
    setManualTime("");
  }

  function addCurrentMoment() {
    if (!youtubeId) {
      setError("Paste a YouTube link or choose a video first.");
      return;
    }
    addMoment(now);
  }

  function addCurrentRange() {
    if (rangeStart == null) {
      setRangeStart(now);
      return;
    }
    if (now <= rangeStart) {
      setError("Play a little further before ending the range.");
      return;
    }
    addMoment(rangeStart, now);
    setRangeStart(null);
  }

  function toggleQuestion(anchorKey: string, questionId: string) {
    setError("");
    setAnchors((current) =>
      current.map((anchor) => {
        if (anchor.key !== anchorKey) return anchor;
        if (anchor.questionIds.includes(questionId)) {
          return { ...anchor, questionIds: anchor.questionIds.filter((id) => id !== questionId) };
        }
        if (anchor.questionIds.length >= MAX_QUESTIONS_PER_ANCHOR) return anchor;
        if (totalQuestions >= MAX_TOTAL_QUESTIONS) return anchor;
        return { ...anchor, questionIds: [...anchor.questionIds, questionId] };
      })
    );
  }

  function removeAnchor(key: string) {
    setAnchors((current) => current.filter((anchor) => anchor.key !== key));
  }

  async function create() {
    setError("");
    if (!anchors.length) {
      setError("Add at least one passage or moment.");
      return;
    }
    if (anchors.some((anchor) => anchor.questionIds.length === 0)) {
      setError("Attach at least one question to every passage or moment.");
      return;
    }
    if (totalQuestions > MAX_TOTAL_QUESTIONS) {
      setError(`A study set can carry at most ${MAX_TOTAL_QUESTIONS} questions.`);
      return;
    }
    let target:
      | { kind: "article"; id: string }
      | { kind: "video"; id: string }
      | { kind: "youtube"; youtubeId: string; title: string }
      | null = null;
    if (tab === "article" && selectedArticle) {
      target = { kind: "article", id: selectedArticle.slug };
    } else if (selectedVideo) {
      target = { kind: "video", id: selectedVideo.id };
    } else if (youtubeId) {
      target = { kind: "youtube", youtubeId, title: youtubeTitle.trim() || "A shared YouTube video" };
    }
    if (!target) {
      setError(tab === "article" ? "Choose an article first." : "Paste a YouTube link or choose a video first.");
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
            kind: anchor.kind,
            label: anchor.label,
            quote: anchor.quote,
            heading: anchor.heading,
            blockIndex: anchor.blockIndex,
            tStart: anchor.tStart,
            tEnd: anchor.tEnd,
            questionIds: anchor.questionIds,
          })),
          note: note.trim(),
          recipient: recipient.trim(),
        }),
      });
      const data = (await res.json()) as { url?: string; error?: string; share?: { target?: { title?: string } } };
      if (!res.ok || !data.url) {
        setError(data.error ?? "The study set could not be created.");
        return;
      }
      setCreated({ url: data.url, title: data.share?.target?.title ?? (videoTargetTitle || selectedArticle?.title || "Study set") });
    } catch {
      setError("The study set could not be created. Check your connection and try again.");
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
          <p className="share2-kicker">STUDY SET · LINK READY</p>
          <h1 className="display">One link. Every passage and moment.</h1>
          <p className="share2-sub">
            {recipient.trim() ? `${recipient.trim()} can` : "They can"} open the link without an account. The
            questions wait beside each passage or pause at each timestamp; every answer comes back to you.
          </p>
        </header>
        <section className="share2-done card">
          <p className="share2-kicker">ATTACHED</p>
          <h2 className="display text-[24px]">{created.title}</h2>
          <p className="share2-muted">
            {anchors.length} {anchors.length === 1 ? "anchor" : "anchors"} · {totalQuestions} questions
          </p>
          <div className="share2-linkbox">
            <input readOnly value={created.url} aria-label="Study-set link" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn btn-primary !py-2.5 !px-4 !text-[13.5px]" onClick={() => void copy()}>
              {copied ? "Copied ✓" : "Copy link"}
            </button>
          </div>
          <div className="share2-actions">
            <a href={created.url} target="_blank" rel="noreferrer" className="watch-tool">◉ Open as recipient</a>
            <a href={`/shares/${created.url.split("/s/")[1] ?? ""}`} className="watch-tool">▤ See the answers</a>
            <button
              type="button"
              className="watch-tool"
              onClick={() => {
                setCreated(null);
                setAnchors([]);
                setNote("");
                setRecipient("");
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
          <p className="share2-kicker">STUDY SETS</p>
          <h1 className="display">Build a reading or a lecture, not a single message.</h1>
          <p className="share2-sub">
            Add several passages from one article or several timestamps from one video. Each anchor carries its
            own questions. One link comes back with every answer.
          </p>
        </header>
        <section className="share2-card card">
          <p className="share2-kicker">ONE STEP BEFORE BUILDING</p>
          <h2 className="display text-[24px] mt-1">Sign in to keep the answers.</h2>
          <p className="share2-muted mt-2">
            A study set needs an owner so replies have somewhere to return. Reading and answering a shared link
            stays account-free.
          </p>
          <div className="share2-actions">
            <Link href="/login?next=/shares/new" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Sign in</Link>
            <Link href="/signup" className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Create an account</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="share2-page">
      <header className="share2-head">
        <p className="share2-kicker">STUDY SETS · MULTI-ANCHOR SHARE</p>
        <h1 className="display">Send a reading or a lecture, with the questions in place.</h1>
        <p className="share2-sub">
          Choose an article or a video, add up to {MAX_ANCHORS} passages or moments, and attach free questions to
          each. The recipient gets one link; you get every answer.
        </p>
      </header>

      <div className="share2-tabs" role="tablist" aria-label="Study-set source">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "article"}
          className="share2-tab"
          onClick={() => setTab("article")}
        >
          Article passages
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "video"}
          className="share2-tab"
          onClick={() => setTab("video")}
        >
          Video moments
        </button>
      </div>

      <div className="share2-grid">
        <section className="share2-card card" aria-label="Choose the source">
          {tab === "article" ? (
            <>
              <div className="share2-card-head">
                <div>
                  <p className="share2-kicker">01 · THE ARTICLE</p>
                  <h2 className="display text-[23px]">Choose a piece.</h2>
                </div>
                <span className="share2-count">{selectedArticle ? "selected" : "none"}</span>
              </div>
              <label className="share2-field">
                <span>ARTICLE</span>
                <select
                  value={selectedArticle?.slug ?? ""}
                  onChange={(event) => {
                    const next = articles.find((article) => article.slug === event.target.value) ?? null;
                    setSelectedArticle(next);
                    setAnchors([]);
                  }}
                >
                  <option value="">Choose an article…</option>
                  {articles.map((article) => (
                    <option key={article.slug} value={article.slug}>
                      {article.title} · {article.subject_slug ?? "article"}
                    </option>
                  ))}
                </select>
              </label>
              {selectedArticle ? (
                <>
                  <p className="share2-source-title">{selectedArticle.title}</p>
                  <p className="share2-muted">
                    Pick a section heading or a paragraph. Each becomes one anchor with its own questions.
                  </p>
                  <div className="share2-source-list" role="list" aria-label="Article passages">
                    {passages.map((passage) => {
                      const added = anchors.some(
                        (anchor) =>
                          anchor.kind === "article" &&
                          anchor.quote === passage.quote &&
                          anchor.heading === (passage.heading || undefined)
                      );
                      return (
                        <div className="share2-source-row" key={passage.key}>
                          <div className="min-w-0">
                            <span className="share2-source-kind">
                              {passage.quote ? "PASSAGE" : "SECTION"}
                            </span>
                            <p className="share2-source-preview">{passage.quote ?? passage.heading}</p>
                            {passage.quote && passage.heading && (
                              <p className="share2-source-context">{passage.heading}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            className="watch-tool"
                            data-added={added ? "1" : "0"}
                            onClick={() => addPassage(passage)}
                          >
                            {added ? "Added ✓" : "+ Add"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="share2-empty">Choose an article to see its sections and passages.</p>
              )}
            </>
          ) : (
            <>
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
                    onTime={(time, length) => {
                      setNow(time);
                      setDuration(length);
                    }}
                  />
                  <div className="share2-player-bar">
                    <span className="mono text-[10px]">AT {fmtShareTime(now)}</span>
                    <span className="mono text-[10px] muted">{duration ? `OF ${fmtShareTime(duration)}` : "LIVE"}</span>
                  </div>
                  <div className="share2-actions">
                    <button type="button" className="btn btn-primary !py-2 !px-4 !text-[13px]" onClick={addCurrentMoment}>
                      ＋ Add moment at {fmtShareTime(now)}
                    </button>
                    <button type="button" className="btn btn-secondary !py-2 !px-4 !text-[13px]" onClick={addCurrentRange}>
                      {rangeStart == null ? "Mark range start" : `End range at ${fmtShareTime(now)}`}
                    </button>
                  </div>
                  {rangeStart != null && (
                    <p className="share2-muted">Range starts at {fmtShareTime(rangeStart)}. Play on, then press end.</p>
                  )}
                </>
              ) : (
                <p className="share2-empty">Paste a public YouTube link or choose a video from the hall.</p>
              )}
              <div className="share2-manual">
                <label className="share2-field">
                  <span>ADD A TIME MANUALLY</span>
                  <input
                    value={manualTime}
                    onChange={(event) => setManualTime(event.target.value)}
                    placeholder="e.g. 2:30"
                    inputMode="text"
                  />
                </label>
                <button type="button" className="btn btn-secondary !py-2 !px-4 !text-[13px]" onClick={addManualTime}>
                  Add time
                </button>
              </div>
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
            </>
          )}
        </section>

        <section className="share2-card card" aria-label="Anchors and questions">
          <div className="share2-card-head">
            <div>
              <p className="share2-kicker">02 · THE ANCHORS</p>
              <h2 className="display text-[23px]">Attach questions where they belong.</h2>
            </div>
            <span className={`share2-count ${totalQuestions > MAX_TOTAL_QUESTIONS ? "is-warn" : ""}`}>
              {anchors.length}/{MAX_ANCHORS} anchors · {totalQuestions}/{MAX_TOTAL_QUESTIONS} questions
            </span>
          </div>

          {anchors.length === 0 ? (
            <p className="share2-empty">
              Add a passage or timestamp on the left. Then choose up to {MAX_QUESTIONS_PER_ANCHOR} free questions
              for each anchor.
            </p>
          ) : (
            <div className="share2-anchor-list">
              {anchors.map((anchor, index) => (
                <article className="share2-anchor" key={anchor.key}>
                  <header className="share2-anchor-head">
                    <div className="min-w-0">
                      <p className="share2-kicker">
                        {anchor.kind === "article" ? "PASSAGE" : "MOMENT"} {String(index + 1).padStart(2, "0")}
                      </p>
                      <h3 className="share2-anchor-title">{anchor.label}</h3>
                      {anchor.heading && anchor.kind === "article" && (
                        <p className="share2-anchor-context">{anchor.heading}</p>
                      )}
                    </div>
                    <button type="button" className="share2-remove" onClick={() => removeAnchor(anchor.key)} aria-label="Remove this anchor">
                      ✕
                    </button>
                  </header>
                  <p className="share2-muted">
                    {anchor.questionIds.length}/{MAX_QUESTIONS_PER_ANCHOR} questions attached
                  </p>
                  <QuestionPicker
                    questions={questions}
                    picked={anchor.questionIds}
                    loading={loadingQuestions}
                    onToggle={(id) => toggleQuestion(anchor.key, id)}
                    emptyHint={
                      targetTopic
                        ? "No free question on this topic yet. Pick another anchor or ask the owner to seed this topic."
                        : "No free questions loaded yet."
                    }
                  />
                </article>
              ))}
            </div>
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
          </div>

          {error && <p className="share2-error" role="alert">{error}</p>}

          <div className="share2-submit">
            <div>
              <p className="share2-kicker">03 · SEND IT</p>
              <p className="share2-muted">One link. Every anchor, every question, every answer.</p>
            </div>
            <button
              type="button"
              className="btn btn-primary !py-3 !px-6 !text-[14.5px]"
              disabled={busy || !anchors.length || totalQuestions === 0}
              onClick={() => void create()}
            >
              {busy ? "Creating the link…" : "Create the study-set link →"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function QuestionPicker({
  questions,
  picked,
  loading,
  onToggle,
  emptyHint,
}: {
  questions: CollabQuestion[];
  picked: string[];
  loading: boolean;
  onToggle: (id: string) => void;
  emptyHint: string;
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return questions;
    return questions.filter(
      (question) =>
        question.stem.toLowerCase().includes(needle) ||
        question.topic_slug.replace(/-/g, " ").includes(needle) ||
        String(question.year).includes(needle)
    );
  }, [questions, query]);

  return (
    <div className="share2-qpicker">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search free questions by wording, topic or year…"
        aria-label="Search free questions for this anchor"
      />
      {loading ? (
        <p className="share2-empty">Loading free questions…</p>
      ) : filtered.length === 0 ? (
        <p className="share2-empty">{emptyHint}</p>
      ) : (
        <div className="share2-qlist">
          {filtered.slice(0, 40).map((question) => {
            const active = picked.includes(question.id);
            return (
              <button
                key={question.id}
                type="button"
                className="share2-qrow"
                data-picked={active ? "1" : "0"}
                aria-pressed={active}
                onClick={() => onToggle(question.id)}
              >
                <span className="share2-qcheck" aria-hidden>{active ? "✓" : "+"}</span>
                <span className="min-w-0">
                  <span className="share2-qstem"><MathText text={question.stem} /></span>
                  <span className="share2-qmeta">
                    {question.topic_slug.replace(/-/g, " ")} · {question.year} · Q{question.qnum}
                  </span>
                </span>
              </button>
            );
          })}
          {filtered.length > 40 && <p className="share2-muted">Showing the first 40. Search to narrow.</p>}
        </div>
      )}
    </div>
  );
}

function BuilderPlayer({ youtubeId, onTime }: { youtubeId: string; onTime: (time: number, duration: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const timer = useRef<number | null>(null);
  const onTimeRef = useRef(onTime);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onTimeRef.current = onTime;
  }, [onTime]);

  useEffect(() => {
    let dead = false;
    setReady(false);
    setFailed(false);
    const failTimer = window.setTimeout(() => {
      if (!dead && !player.current) setFailed(true);
    }, 4500);

    loadYouTubeAPI().then((YT) => {
      if (dead || !host.current) return;
      window.clearTimeout(failTimer);
      const target = document.createElement("div");
      host.current.innerHTML = "";
      host.current.appendChild(target);
      player.current = new YT.Player(target, {
        videoId: youtubeId,
        playerVars: { autoplay: 0, rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: () => {
            if (dead) return;
            setReady(true);
            timer.current = window.setInterval(() => {
              try {
                onTimeRef.current(player.current.getCurrentTime() ?? 0, player.current.getDuration() ?? 0);
              } catch {
                /* player not ready */
              }
            }, 350);
          },
          onError: () => setFailed(true),
        },
      });
    });

    return () => {
      dead = true;
      window.clearTimeout(failTimer);
      if (timer.current) window.clearInterval(timer.current);
      try {
        player.current?.destroy?.();
      } catch {
        /* already gone */
      }
      player.current = null;
    };
  }, [youtubeId]);

  if (failed) {
    return (
      <div className="share2-preview">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
          title="YouTube preview"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
          allowFullScreen
        />
        <p className="share2-muted">
          The player API did not load. The embed still opens the video; add times manually below.
        </p>
      </div>
    );
  }

  return (
    <div className="share2-preview">
      <div ref={host} className="share2-player-host">
        {!ready && <p className="share2-empty">Loading the player…</p>}
      </div>
    </div>
  );
}
