"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { useAuthState } from "@/components/AuthProvider";
import type { Article, Sim, Video } from "@/lib/types";
import { isPremiumArticle } from "@/lib/premium-content";
import { parseArticleBlocks, type ArticleBlock } from "@/lib/connections";
import {
  MAX_ANCHORS,
  MAX_ARTICLE_QUOTE,
  MAX_QUESTIONS_PER_ANCHOR,
  MAX_TOTAL_QUESTIONS,
} from "@/lib/collab-v2";
import type { CollabQuestion } from "@/lib/collab";
import SimView from "./Sim";
import MathText from "./MathText";
import ActivityBeacon from "./ActivityBeacon";

/* ---------------------------------------------------------------------------
   Article study sets.

   The article is the builder: highlight a passage, tap the popup, attach one
   or more free-shelf questions from the article's topic, repeat, then save
   and share the link. Recipients open /s/<token>, read the same article with
   each passage marked, and answer the questions; the owner sees the answers
   in /shares/<token>. No separate passage-list composer.
--------------------------------------------------------------------------- */

const DRAFT_PREFIX = "pg_study_draft_";
const MIN_QUOTE = 8;

type DraftAnchor = {
  key: string;
  quote: string;
  heading?: string;
  blockIndex?: number;
  questionIds: string[];
};

type PendingSelection = {
  quote: string;
  heading?: string;
  blockIndex?: number;
  editKey?: string;
};

type ShareResult = {
  token: string;
  url: string;
  title: string;
  anchorCount: number;
  questionCount: number;
};

type LiveSelection = {
  quote: string;
  heading?: string;
  blockIndex?: number;
  top: number;
  left: number;
  below: boolean;
};

const norm = (s: string) => s.toLowerCase().replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();

function newKey() {
  try {
    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    if (id) return id;
  } catch {
    /* fall through */
  }
  return `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function quoteLabel(quote: string) {
  const text = quote.trim();
  return `“${text.length > 96 ? `${text.slice(0, 95)}…` : text}”`;
}

function shortText(text: string, max = 74) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function blockText(block: ArticleBlock) {
  return block.kind === "ul" ? block.items.join(" ") : block.text;
}

function blockMatches(anchor: DraftAnchor, block: ArticleBlock, index: number) {
  if (anchor.blockIndex === index) return true;
  const quote = norm(anchor.quote);
  if (!quote) return false;
  if (block.kind === "ul") {
    return block.items.some((item) => norm(item).includes(quote) || (quote.length > 60 && quote.includes(norm(item))));
  }
  const text = norm(block.text);
  return text.includes(quote) || (quote.length > 60 && quote.includes(text));
}

function itemMatches(anchor: DraftAnchor, item: string) {
  const quote = norm(anchor.quote);
  const text = norm(item);
  return Boolean(text && quote && (text.includes(quote) || (quote.length > 60 && quote.includes(text))));
}

function validDraftAnchor(value: unknown): value is DraftAnchor {
  if (!value || typeof value !== "object") return false;
  const anchor = value as Partial<DraftAnchor>;
  if (typeof anchor.key !== "string" || !anchor.key) return false;
  if (typeof anchor.quote !== "string" || !anchor.quote.trim() || anchor.quote.length > MAX_ARTICLE_QUOTE) return false;
  if (!Array.isArray(anchor.questionIds) || anchor.questionIds.length < 1) return false;
  if (anchor.questionIds.length > MAX_QUESTIONS_PER_ANCHOR) return false;
  if (!anchor.questionIds.every((id) => typeof id === "string" && id.length > 0)) return false;
  if (anchor.heading !== undefined && typeof anchor.heading !== "string") return false;
  if (anchor.blockIndex !== undefined && !Number.isFinite(Number(anchor.blockIndex))) return false;
  return true;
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

export default function ArticleView() {
  const params = useParams<{ slug: string }>();
  const sp = useSearchParams();
  const section = sp.get("section");
  const quote = sp.get("quote");
  const study = sp.get("study") === "1";
  const { signedIn } = useAuthState();
  const supabase = useMemo(() => createClient(), []);

  const [article, setArticle] = useState<Article | null>(null);
  const [sims, setSims] = useState<Sim[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [qCount, setQCount] = useState<number | null>(null);
  const [premium, setPremium] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  const proseRef = useRef<HTMLDivElement>(null);
  const [liveSelection, setLiveSelection] = useState<LiveSelection | null>(null);
  const [pending, setPending] = useState<PendingSelection | null>(null);
  const [questions, setQuestions] = useState<CollabQuestion[]>([]);
  const [qStatus, setQStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [qError, setQError] = useState("");
  const qTopicRef = useRef("");

  const [anchors, setAnchors] = useState<DraftAnchor[]>([]);
  const [note, setNote] = useState("");
  const [recipient, setRecipient] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState("");
  const [lastShare, setLastShare] = useState<ShareResult | null>(null);
  const [shareResult, setShareResult] = useState<ShareResult | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const autoSeededRef = useRef<string>("");
  const rafRef = useRef<number | null>(null);

  const articleSlug = params.slug ?? "";
  const draftKey = `${DRAFT_PREFIX}${articleSlug}`;

  /* ---------------- load the article and its shelf ---------------- */
  useEffect(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      const { data: a } = await supabase.from("articles").select("*").eq("slug", articleSlug).maybeSingle();
      if (!alive) return;
      setArticle(a as Article);
      const me = await fetch("/api/me").then((r) => r.json()).catch(() => ({ premium: false }));
      if (!alive) return;
      setPremium(Boolean((me as { premium?: boolean }).premium));
      if (a) {
        const { count } = await supabase
          .from("questions")
          .select("id", { count: "exact", head: true })
          .eq("topic_slug", a.topic_slug);
        if (!alive) return;
        setQCount(count ?? 0);
        const [s, v] = await Promise.all([
          supabase.from("sims").select("*").eq("topic_slug", a.topic_slug),
          supabase.from("videos").select("*").eq("topic_slug", a.topic_slug).limit(2),
        ]);
        if (!alive) return;
        setSims((s.data as Sim[]) ?? []);
        setVideos((v.data as Video[]) ?? []);
      }
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [articleSlug, supabase]);

  /* ---------------- reset per-article state + restore draft -------- */
  useEffect(() => {
    setDraftLoaded(false);
    setAnchors([]);
    setNote("");
    setRecipient("");
    setNotice("");
    setShareError("");
    setLastShare(null);
    setShareResult(null);
    setAuthOpen(false);
    setDockOpen(false);
    setPending(null);
    setLiveSelection(null);
    autoSeededRef.current = "";
    try {
      const raw = window.localStorage.getItem(`${DRAFT_PREFIX}${articleSlug}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { anchors?: unknown; note?: unknown; recipient?: unknown };
        const restored = Array.isArray(parsed.anchors)
          ? parsed.anchors.filter(validDraftAnchor).slice(0, MAX_ANCHORS).map((anchor) => ({
              key: anchor.key,
              quote: anchor.quote,
              heading: anchor.heading || undefined,
              blockIndex: anchor.blockIndex !== undefined ? Number(anchor.blockIndex) : undefined,
              questionIds: [...new Set(anchor.questionIds)].slice(0, MAX_QUESTIONS_PER_ANCHOR),
            }))
          : [];
        let total = 0;
        const capped = restored.filter((anchor) => {
          if (total + anchor.questionIds.length > MAX_TOTAL_QUESTIONS) return false;
          total += anchor.questionIds.length;
          return true;
        });
        setAnchors(capped);
        setNote(typeof parsed.note === "string" ? parsed.note.slice(0, 500) : "");
        setRecipient(typeof parsed.recipient === "string" ? parsed.recipient.slice(0, 120) : "");
      }
    } catch {
      /* private mode or malformed draft */
    }
    setDraftLoaded(true);
  }, [articleSlug]);

  /* Persist the draft so a sign-in round trip never loses it. */
  useEffect(() => {
    if (!draftLoaded) return;
    try {
      if (anchors.length) {
        window.localStorage.setItem(
          draftKey,
          JSON.stringify({ anchors, note: note.slice(0, 500), recipient: recipient.slice(0, 120) })
        );
      } else {
        window.localStorage.removeItem(draftKey);
      }
    } catch {
      /* private mode */
    }
  }, [anchors, note, recipient, draftLoaded, draftKey]);

  const body = article?.body ?? "";
  const blocks = useMemo(() => parseArticleBlocks(body), [body]);
  const gated = Boolean(article && isPremiumArticle(article.slug) && premium === false);
  const topicSlug = article?.topic_slug ?? "";

  /* Question bank for the article's topic (loaded when the picker opens). */
  useEffect(() => {
    qTopicRef.current = topicSlug;
    setQuestions([]);
    setQStatus("idle");
    setQError("");
  }, [topicSlug]);

  const loadQuestions = useCallback(async () => {
    if (!article) return;
    const topicAtCall = topicSlug;
    setQStatus("loading");
    setQError("");
    let query = supabase
      .from("questions")
      .select("id,stem,options,year,qnum,topic_slug,is_free")
      .eq("is_free", true)
      .order("year", { ascending: false })
      .limit(400);
    if (topicAtCall) query = query.eq("topic_slug", topicAtCall);
    const { data, error } = await query;
    if (qTopicRef.current !== topicAtCall) return;
    if (error) {
      setQError("The questions for this topic could not be loaded. Check your connection and try again.");
      setQStatus("error");
      return;
    }
    setQuestions((data as CollabQuestion[]) ?? []);
    setQStatus("ready");
  }, [article, supabase, topicSlug]);

  useEffect(() => {
    if (pending && qStatus === "idle") void loadQuestions();
  }, [pending, qStatus, loadQuestions]);

  /* Connected deep link: land on the exact section or quote the graph sent. */
  useEffect(() => {
    if (loading || !body) return;
    const t = window.setTimeout(() => {
      if (section) {
        const wanted = norm(section);
        const headings = body.split(/\r?\n/).filter((line) => line.startsWith("## "));
        const i = headings.findIndex((line) => {
          const heading = norm(line.slice(3));
          return heading === wanted || (wanted !== "" && heading.includes(wanted));
        });
        if (i >= 0) document.getElementById(`sec-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (quote) {
        document.getElementById("connected-quote")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 140);
    return () => window.clearTimeout(t);
  }, [loading, body, section, quote]);

  /* Legacy /shares/new?article=… links land on ?study=1&quote=…; open the
     picker once for the carried quote, then leave a clean study URL. */
  useEffect(() => {
    if (loading || !article || gated || !study || !quote) return;
    const stamp = `${article.slug}::${quote}`;
    if (autoSeededRef.current === stamp) return;
    autoSeededRef.current = stamp;
    const text = quote.replace(/\s+/g, " ").trim().slice(0, MAX_ARTICLE_QUOTE);
    if (text.length < MIN_QUOTE) return;
    const wanted = norm(text);
    const heading = sp.get("heading") || headingBeforeQuote(blocks, wanted) || undefined;
    const blockIndex = blocks.findIndex((block) => norm(blockText(block)).includes(wanted));
    const existing = anchors.find((anchor) => norm(anchor.quote) === wanted);
    setPending({
      quote: existing?.quote ?? text,
      heading: existing?.heading ?? heading,
      blockIndex: existing?.blockIndex ?? (blockIndex >= 0 ? blockIndex : undefined),
      editKey: existing?.key,
    });
    try {
      window.history.replaceState(null, "", `/articles/${encodeURIComponent(article.slug)}?study=1`);
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, article, gated, study, quote]);

  const overlayOpen = Boolean(pending || authOpen || shareResult);
  const overlayRef = useRef(overlayOpen);
  overlayRef.current = overlayOpen;

  /* Read the prose selection and float the "Ask a question" popup. */
  useEffect(() => {
    if (loading || !article || gated) return;

    const clear = () => setLiveSelection(null);
    const place = (range: Range) => {
      const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
      let rect = range.getBoundingClientRect();
      const visible = rects.find((r) => r.top >= 48 && r.bottom <= window.innerHeight - 24);
      if (visible) rect = visible;
      const below = !(rect.top > 96);
      const rawTop = below ? rect.bottom + 10 : rect.top - 10;
      const top = below
        ? Math.min(Math.max(rawTop, 64), Math.max(64, window.innerHeight - 64))
        : Math.max(rawTop, 64);
      const half = 112;
      const left = Math.min(Math.max(rect.left + rect.width / 2, half + 8), Math.max(half + 8, window.innerWidth - half - 8));
      return { below, top, left };
    };

    const read = () => {
      if (overlayRef.current || !proseRef.current) {
        clear();
        return;
      }
      const sel = window.getSelection();
      const root = proseRef.current;
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
        clear();
        return;
      }
      const range = sel.getRangeAt(0);
      const anchorNode = sel.anchorNode;
      const focusNode = sel.focusNode;
      if (!anchorNode || !focusNode || !root.contains(anchorNode) || !root.contains(focusNode)) {
        clear();
        return;
      }
      const rawText = sel.toString().replace(/\s+/g, " ").trim();
      if (rawText.length < MIN_QUOTE) {
        clear();
        return;
      }
      const quoteText = rawText.slice(0, MAX_ARTICLE_QUOTE).trim();
      let heading: string | undefined;
      root.querySelectorAll("h2").forEach((h) => {
        if (h.compareDocumentPosition(range.startContainer) & Node.DOCUMENT_POSITION_FOLLOWING) {
          heading = h.textContent?.trim() || heading;
        }
      });
      const common = range.commonAncestorContainer;
      const commonEl = common.nodeType === 1 ? (common as Element) : common.parentElement;
      const blockEl = (commonEl?.closest("[data-block-index]") ?? commonEl?.closest("h2,p,li")) as HTMLElement | null;
      const indexed = blockEl?.getAttribute("data-block-index");
      const pos = place(range);
      setLiveSelection({
        quote: quoteText,
        heading,
        blockIndex: indexed != null && indexed !== "" ? Number(indexed) : undefined,
        ...pos,
      });
    };

    const schedule = () => {
      if (rafRef.current != null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        read();
      });
    };

    document.addEventListener("selectionchange", schedule);
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    return () => {
      document.removeEventListener("selectionchange", schedule);
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [loading, article, gated]);

  const closePicker = useCallback(() => setPending(null), []);
  const closeAuth = useCallback(() => setAuthOpen(false), []);
  const closeResult = useCallback(() => setShareResult(null), []);
  useSheetLock(authOpen, closeAuth);
  useSheetLock(Boolean(shareResult), closeResult);

  /* ------------------------------ drafts ------------------------------ */

  const totalQuestions = useMemo(
    () => anchors.reduce((sum, anchor) => sum + anchor.questionIds.length, 0),
    [anchors]
  );
  const editingAnchor = pending?.editKey ? anchors.find((anchor) => anchor.key === pending.editKey) : undefined;
  const otherQuestions = useMemo(
    () => anchors.reduce((sum, anchor) => (pending?.editKey === anchor.key ? sum : sum + anchor.questionIds.length), 0),
    [anchors, pending?.editKey]
  );
  const maxPick = Math.min(MAX_QUESTIONS_PER_ANCHOR, Math.max(0, MAX_TOTAL_QUESTIONS - otherQuestions));

  function openPicker(next: PendingSelection) {
    setNotice("");
    setShareError("");
    const existing = next.editKey
      ? anchors.find((anchor) => anchor.key === next.editKey)
      : anchors.find((anchor) => norm(anchor.quote) === norm(next.quote));
    if (!existing && anchors.length >= MAX_ANCHORS) {
      setNotice(`A study set can carry at most ${MAX_ANCHORS} highlights. Remove one before adding another.`);
      setDockOpen(true);
      return;
    }
    if (existing && otherQuestions + existing.questionIds.length > MAX_TOTAL_QUESTIONS) {
      setNotice(`A study set can carry at most ${MAX_TOTAL_QUESTIONS} questions. Remove a question first.`);
      setDockOpen(true);
      return;
    }
    setPending({
      quote: existing?.quote ?? next.quote,
      heading: existing?.heading ?? next.heading,
      blockIndex: existing?.blockIndex ?? next.blockIndex,
      editKey: existing?.key ?? next.editKey,
    });
  }

  function askFromSelection() {
    if (!liveSelection) return;
    const next = liveSelection;
    window.getSelection()?.removeAllRanges();
    setLiveSelection(null);
    openPicker({ quote: next.quote, heading: next.heading, blockIndex: next.blockIndex });
  }

  function seedFromQuery() {
    const raw = (quote || section || "").trim();
    if (!raw || raw.length < 3) return;
    const text = raw.replace(/\s+/g, " ").slice(0, MAX_ARTICLE_QUOTE);
    const wanted = norm(text);
    const heading = sp.get("heading") || section || headingBeforeQuote(blocks, wanted) || undefined;
    const blockIndex = blocks.findIndex((block) => norm(blockText(block)).includes(wanted));
    setLiveSelection(null);
    window.getSelection()?.removeAllRanges();
    openPicker({ quote: text, heading, blockIndex: blockIndex >= 0 ? blockIndex : undefined });
  }

  function commitPicker(ids: string[]) {
    if (!pending || !ids.length) return;
    const picked = [...new Set(ids)].slice(0, Math.max(1, maxPick));
    if (pending.editKey) {
      const key = pending.editKey;
      setAnchors((current) => current.map((anchor) => (anchor.key === key ? { ...anchor, questionIds: picked } : anchor)));
    } else {
      const existing = anchors.find((anchor) => norm(anchor.quote) === norm(pending.quote));
      if (existing) {
        setAnchors((current) =>
          current.map((anchor) => (anchor.key === existing.key ? { ...anchor, questionIds: picked } : anchor))
        );
      } else {
        if (anchors.length >= MAX_ANCHORS) {
          setNotice(`A study set can carry at most ${MAX_ANCHORS} highlights.`);
          setPending(null);
          return;
        }
        setAnchors((current) => [
          ...current,
          {
            key: newKey(),
            quote: pending.quote,
            heading: pending.heading || undefined,
            blockIndex: pending.blockIndex,
            questionIds: picked,
          },
        ]);
      }
    }
    setPending(null);
    setNotice("");
  }

  function removeAnchor(key: string) {
    setAnchors((current) => current.filter((anchor) => anchor.key !== key));
    setNotice("");
  }

  /* ------------------------------ sharing ----------------------------- */

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* the input stays selectable */
    }
  }

  async function createShare() {
    if (!article || shareBusy) return;
    if (!anchors.length) {
      setNotice("Highlight a passage and attach a question first.");
      return;
    }
    if (anchors.some((anchor) => anchor.questionIds.length === 0)) {
      setNotice("Every highlight needs at least one question.");
      return;
    }
    if (signedIn !== true) {
      setShareError("");
      setAuthOpen(true);
      return;
    }
    setShareError("");
    setShareBusy(true);
    try {
      const res = await fetch("/api/collab/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: { kind: "article", id: article.slug },
          anchors: anchors.map((anchor) => ({
            kind: "article",
            label: quoteLabel(anchor.quote),
            quote: anchor.quote,
            heading: anchor.heading,
            blockIndex: anchor.blockIndex,
            questionIds: anchor.questionIds,
          })),
          note: note.trim(),
          recipient: recipient.trim(),
        }),
      });
      const data = (await res.json()) as {
        url?: string;
        error?: string;
        share?: { token?: string; target?: { title?: string } };
      };
      if (!res.ok || !data.url || !data.share?.token) {
        setShareError(data.error ?? "The study set could not be saved.");
        setDockOpen(true);
        return;
      }
      const result: ShareResult = {
        token: data.share.token,
        url: data.url,
        title: data.share.target?.title ?? article.title,
        anchorCount: anchors.length,
        questionCount: totalQuestions,
      };
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        /* private mode */
      }
      setLastShare(result);
      setShareResult(result);
      setDockOpen(false);
      setAnchors([]);
      setNote("");
      setRecipient("");
      setNotice("");
      setShareError("");
    } catch {
      setShareError("The study set could not be saved. Check your connection and try again.");
      setDockOpen(true);
    } finally {
      setShareBusy(false);
    }
  }

  async function nativeShare(result: ShareResult) {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: result.title,
          text: `Study set: ${result.title} — ${result.questionCount} question${result.questionCount === 1 ? "" : "s"}`,
          url: result.url,
        });
      }
    } catch {
      /* cancelled or unsupported: the link stays on screen */
    }
  }

  if (loading) return <p className="max-w-3xl mx-auto px-6 py-16 muted text-[14px]">Loading…</p>;
  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16">
        <p className="text-[20px] font-semibold">Article not found</p>
        <Link href="/articles" className="text-[var(--accent)] text-[14px]">← Back to articles</Link>
      </div>
    );
  }

  const wantedQuote = quote ? norm(quote) : "";
  const quoteBlock = wantedQuote
    ? blocks.findIndex((block) => norm(blockText(block)).includes(wantedQuote))
    : -1;
  const showQuoteHit = study ? false : quoteBlock >= 0;
  let headingIndex = -1;
  const authNext = `/articles/${encodeURIComponent(article.slug)}?study=1`;
  const loginHref = `/login?next=${encodeURIComponent(authNext)}`;
  const signupHref = `/signup?next=${encodeURIComponent(authNext)}`;

  const anchorsForBlock = (block: ArticleBlock, index: number) =>
    anchors.filter((anchor) => blockMatches(anchor, block, index));

  const chipsFor = (hits: DraftAnchor[]) => {
    if (!hits.length) return null;
    return (
      <span className="study-chips">
        {hits.map((anchor) => {
          const n = anchors.findIndex((entry) => entry.key === anchor.key) + 1;
          return (
            <button
              key={anchor.key}
              type="button"
              className="study-chip"
              title={`Edit questions for ${quoteLabel(shortText(anchor.quote, 60))}`}
              aria-label={`Edit highlight ${n}: ${shortText(anchor.quote, 48)}`}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                window.getSelection()?.removeAllRanges();
                setLiveSelection(null);
                openPicker({
                  quote: anchor.quote,
                  heading: anchor.heading,
                  blockIndex: anchor.blockIndex,
                  editKey: anchor.key,
                });
              }}
            >
              {n > 0 ? n : "?"}
            </button>
          );
        })}
      </span>
    );
  };

  return (
    <div className={`max-w-5xl mx-auto px-5 sm:px-8 py-8${anchors.length ? " has-study-dock" : ""}`}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link href="/articles" className="text-[13px] muted hover:text-[var(--ink)]">← Articles</Link>
        <Link href="/shares" className="text-[13px] muted hover:text-[var(--ink)]">Your study sets →</Link>
      </div>
      <div className="mt-3 grid lg:grid-cols-[1fr_320px] gap-10 items-start">
        <article>
          <ActivityBeacon
            type="article"
            refId={article.slug}
            subject={article.subject_slug}
            topic={article.topic_slug}
            active={!gated}
          />
          <h1 className="display text-[30px] sm:text-[38px]">{article.title}</h1>
          <p className="muted text-[13px] mt-1.5">{article.read_min} min read · {article.subject_slug}</p>
          {!gated && (
            <div className="study-hint" role="note">
              <span className="study-hint-mark" aria-hidden>✎</span>
              <span>
                Highlight any passage to ask a question. Add as many highlights as you need, then save and share one link.
              </span>
            </div>
          )}
          {lastShare && (
            <div className="study-saved-banner" role="status">
              <div className="min-w-0">
                <p className="study-kicker">STUDY SET SAVED</p>
                <p className="study-saved-title">
                  {lastShare.anchorCount} highlight{lastShare.anchorCount === 1 ? "" : "s"} · {lastShare.questionCount} question{lastShare.questionCount === 1 ? "" : "s"}
                </p>
                <p className="study-saved-url">{lastShare.url}</p>
              </div>
              <div className="study-saved-actions">
                <button type="button" className="btn btn-primary !py-2 !px-4 !text-[13px]" onClick={() => void copyText(lastShare.url)}>
                  {copied ? "Copied ✓" : "Copy link"}
                </button>
                <a href={`/s/${lastShare.token}`} target="_blank" rel="noreferrer" className="watch-tool">Open as recipient ↗</a>
                <a href={`/shares/${lastShare.token}`} className="watch-tool">See answers →</a>
                <button type="button" className="study-x" aria-label="Dismiss saved study set" onClick={() => setLastShare(null)}>✕</button>
              </div>
            </div>
          )}
          {(section || quote) && (
            <div className="study-slice">
              <span className="mono text-[10.5px] tracking-[0.12em]" style={{ color: "var(--zest-deep)" }}>
                CONNECTED SLICE
              </span>
              <span className="text-[12.5px] muted truncate max-w-[46ch]">
                {section ? `Section: ${section}` : `Quote: “${quote}”`}
              </span>
              {!gated && (
                <button type="button" className="watch-tool" onClick={seedFromQuery}>
                  Ask a question about this {quote ? "quote" : "section"}
                </button>
              )}
              <a href={`/articles/${article.slug}${study ? "?study=1" : ""}`} className="text-[12px] font-semibold underline underline-offset-2 ml-auto">
                Read from the top
              </a>
            </div>
          )}
          {qCount !== null && (
            <a
              href={`/practice?mode=wander&subject=${article.subject_slug}&topic=${article.topic_slug}&enter=1`}
              className="chip chip-leaf !text-[12px] mt-3"
              style={{ cursor: "pointer" }}
            >
              Practice this topic · {qCount} questions →
            </a>
          )}
          {gated ? (
            <div className="card p-6 mt-6">
              <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>PREMIUM · ★</p>
              <p className="text-[15px] mt-2 leading-relaxed max-w-[55ch]">
                The opening is free — the full piece, its worked examples and the linked questions live on the premium shelf.
                ₦1,500 covers a three-month term; ₦3,000 covers the full six-month season.
              </p>
              <div className="flex items-center gap-3 mt-4 flex-wrap">
                <Link href="/pricing" className="btn btn-primary !py-2 !px-5 !text-[14px]">Get Premium · from ₦1,500</Link>
                <Link href="/articles" className="text-[13.5px] muted underline">Free shelf</Link>
              </div>
            </div>
          ) : (
            <div className="mt-5 max-w-[68ch] study-prose" ref={proseRef}>
              {blocks.map((b, i) => {
                if (b.kind === "h2") {
                  headingIndex += 1;
                  const hits = anchorsForBlock(b, i);
                  return (
                    <div className="study-block" key={i}>
                      <h2
                        id={i === quoteBlock ? "connected-quote" : `sec-${headingIndex}`}
                        data-block-index={i}
                        className={`text-[21px] font-semibold tracking-tight mt-7 mb-1.5 scroll-mt-24${showQuoteHit && i === quoteBlock ? " quote-hit" : ""}${hits.length ? " is-study-hit" : ""}`}
                      >
                        <MathText text={b.text} />
                        {chipsFor(hits)}
                      </h2>
                    </div>
                  );
                }
                if (b.kind === "ul") {
                  const hits = anchorsForBlock(b, i);
                  const itemHits = anchors.filter((anchor) => b.items.some((item) => itemMatches(anchor, item)));
                  return (
                    <div className="study-block" key={i} data-block-index={i}>
                      <ul className={`ml-5 list-disc text-[16px] leading-relaxed mt-2${hits.length ? " is-study-hit" : ""}`}>
                        {b.items.map((li, j) => {
                          const hit = showQuoteHit && i === quoteBlock && norm(li).includes(wantedQuote);
                          const liHit = itemHits.some((anchor) => itemMatches(anchor, li));
                          return (
                            <li
                              key={j}
                              id={hit ? "connected-quote" : undefined}
                              data-block-index={i}
                              className={`mt-1 scroll-mt-24${hit ? " quote-hit" : ""}${liHit ? " is-study-hit-item" : ""}`}
                            >
                              <MathText text={li} />
                            </li>
                          );
                        })}
                      </ul>
                      {chipsFor(hits)}
                    </div>
                  );
                }
                const hits = anchorsForBlock(b, i);
                return (
                  <p
                    key={i}
                    id={showQuoteHit && i === quoteBlock ? "connected-quote" : undefined}
                    data-block-index={i}
                    className={`text-[16px] leading-[1.65] mt-3 scroll-mt-24${showQuoteHit && i === quoteBlock ? " quote-hit" : ""}${hits.length ? " is-study-hit" : ""}`}
                  >
                    <MathText text={b.text} />
                    {chipsFor(hits)}
                  </p>
                );
              })}
            </div>
          )}
        </article>
        <aside className="lg:sticky lg:top-16 grid gap-4">
          {sims[0] && <SimView sim={sims[0]} topicSlug={sims[0].topic_slug} />}
          {videos.map((v) => (
            <a key={v.id} href={`/videos/${v.id}`} className="card-flat p-3.5 hover:shadow-md transition-shadow">
              <span className="block text-[13.5px] font-medium leading-snug">{v.title}</span>
              <span className="block text-[12px] muted mt-0.5">Watch with timestamp pop-ups →</span>
            </a>
          ))}
        </aside>
      </div>

      {liveSelection && !gated && !overlayOpen && (
        <div
          className={`study-select-pop${liveSelection.below ? " is-below" : ""}`}
          style={{ left: liveSelection.left, top: liveSelection.top }}
          role="dialog"
          aria-label="Selected passage"
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={(event) => event.preventDefault()}
        >
          <span className="study-select-text">
            “{shortText(liveSelection.quote, 64)}”
          </span>
          <button type="button" className="study-select-btn" onClick={askFromSelection}>
            <span aria-hidden>＋</span> Ask a question
          </button>
        </div>
      )}

      {!gated && anchors.length > 0 && (
        <aside className={`study-dock${dockOpen ? " is-open" : ""}`} aria-label="Study set draft">
          <div className="study-dock-bar">
            <div className="study-dock-info">
              <span className="study-dock-dot" aria-hidden />
              <span className="study-dock-title">STUDY SET · DRAFT</span>
              <span className="study-dock-meta">
                {anchors.length} highlight{anchors.length === 1 ? "" : "s"} · {totalQuestions} question{totalQuestions === 1 ? "" : "s"}
              </span>
            </div>
            <div className="study-dock-actions">
              <button
                type="button"
                className="study-dock-toggle"
                aria-expanded={dockOpen}
                onClick={() => setDockOpen((open) => !open)}
              >
                {dockOpen ? "Hide" : "Review"}
              </button>
              <button
                type="button"
                className="btn btn-primary study-dock-share !py-2 !px-4 !text-[13px]"
                disabled={shareBusy || signedIn === null}
                onClick={() => void createShare()}
              >
                {shareBusy ? "Saving…" : signedIn === false ? "Sign in & share" : "Save & share link"}
              </button>
            </div>
          </div>
          {dockOpen && (
            <div className="study-dock-panel">
              <ol className="study-anchor-list">
                {anchors.map((anchor, index) => (
                  <li className="study-anchor-row" key={anchor.key}>
                    <span className="study-anchor-n mono">{String(index + 1).padStart(2, "0")}</span>
                    <div className="min-w-0">
                      <p className="study-anchor-quote">“{anchor.quote}”</p>
                      <p className="study-anchor-meta">
                        {anchor.heading ? `${anchor.heading} · ` : ""}
                        {anchor.questionIds.length} question{anchor.questionIds.length === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="study-anchor-tools">
                      <button
                        type="button"
                        className="watch-tool"
                        onClick={() =>
                          openPicker({
                            quote: anchor.quote,
                            heading: anchor.heading,
                            blockIndex: anchor.blockIndex,
                            editKey: anchor.key,
                          })
                        }
                      >
                        Questions
                      </button>
                      <button
                        type="button"
                        className="study-x study-x-sm"
                        aria-label={`Remove highlight ${index + 1}`}
                        onClick={() => removeAnchor(anchor.key)}
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="study-dock-fields">
                <label className="study-field">
                  <span>FOR <em>(optional)</em></span>
                  <input
                    value={recipient}
                    onChange={(event) => setRecipient(event.target.value)}
                    maxLength={120}
                    placeholder="e.g. my study group"
                  />
                </label>
                <label className="study-field">
                  <span>NOTE <em>(optional)</em></span>
                  <input
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={500}
                    placeholder="A sentence of context"
                  />
                </label>
              </div>
              {shareError && <p className="share2-error" role="alert">{shareError}</p>}
            </div>
          )}
          {notice && (
            <p className="study-notice" role="status">
              {notice}
              <button type="button" className="study-x study-x-sm" aria-label="Dismiss message" onClick={() => setNotice("")}>✕</button>
            </p>
          )}
        </aside>
      )}

      {pending && (
        <QuestionPickerSheet
          key={pending.editKey ?? `${pending.quote}::${pending.blockIndex ?? ""}`}
          pending={pending}
          existingIds={editingAnchor?.questionIds ?? []}
          questions={questions}
          status={qStatus}
          error={qError}
          maxPick={maxPick}
          onRetry={() => void loadQuestions()}
          onClose={closePicker}
          onCommit={commitPicker}
        />
      )}

      {authOpen && (
        <div
          className="study-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAuth();
          }}
        >
          <div className="study-sheet study-sheet-sm" role="dialog" aria-modal="true" aria-label="Sign in to share this study set">
            <header className="study-sheet-head">
              <div>
                <p className="study-kicker">ONE STEP BEFORE THE LINK</p>
                <h2 className="display">Sign in to save it.</h2>
              </div>
              <button type="button" className="study-x" onClick={closeAuth} aria-label="Close sign-in prompt">✕</button>
            </header>
            <div className="study-sheet-body">
              <p className="study-muted">
                A study set needs an owner so answers have somewhere to come back to. Your{" "}
                {anchors.length} highlight{anchors.length === 1 ? "" : "s"} and {totalQuestions} question
                {totalQuestions === 1 ? "" : "s"} stay saved on this device — sign in and you will return right here.
              </p>
              <div className="study-actions">
                <Link href={loginHref} className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Sign in</Link>
                <Link href={signupHref} className="btn btn-secondary !py-2.5 !px-5 !text-[14px]">Create an account</Link>
              </div>
              <p className="study-muted study-muted-sm">
                Recipients never need an account to open the shared link and answer.
              </p>
            </div>
          </div>
        </div>
      )}

      {shareResult && (
        <div
          className="study-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeResult();
          }}
        >
          <div className="study-sheet study-sheet-sm" role="dialog" aria-modal="true" aria-label="Study-set link ready">
            <header className="study-sheet-head">
              <div>
                <p className="study-kicker">STUDY SET · LINK READY</p>
                <h2 className="display">{shareResult.title}</h2>
              </div>
              <button type="button" className="study-x" onClick={closeResult} aria-label="Close link ready sheet">✕</button>
            </header>
            <div className="study-sheet-body">
              <p className="study-muted">
                Send this link. They see the article with{" "}
                {shareResult.anchorCount === 1 ? "the highlighted passage" : `${shareResult.anchorCount} highlighted passages`} and{" "}
                {shareResult.questionCount} question{shareResult.questionCount === 1 ? "" : "s"} beside it, answer without an
                account, and every answer comes back to you.
              </p>
              <div className="study-linkbox">
                <input
                  readOnly
                  value={shareResult.url}
                  aria-label="Study-set link"
                  onFocus={(event) => event.currentTarget.select()}
                />
                <button
                  type="button"
                  className="btn btn-primary !py-2.5 !px-4 !text-[13.5px]"
                  onClick={() => void copyText(shareResult.url)}
                >
                  {copied ? "Copied ✓" : "Copy link"}
                </button>
              </div>
              <div className="study-actions">
                {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
                  <button type="button" className="btn btn-secondary !py-2 !px-4 !text-[13px]" onClick={() => void nativeShare(shareResult)}>
                    Share…
                  </button>
                )}
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Study set: ${shareResult.title} — ${shareResult.url}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="watch-tool"
                >
                  WhatsApp
                </a>
                <a href={`/s/${shareResult.token}`} target="_blank" rel="noreferrer" className="watch-tool">
                  Open as recipient ↗
                </a>
                <a href={`/shares/${shareResult.token}`} className="watch-tool">
                  See the answers →
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------- question picker sheet ------------------------- */

function QuestionPickerSheet({
  pending,
  existingIds,
  questions,
  status,
  error,
  maxPick,
  onRetry,
  onClose,
  onCommit,
}: {
  pending: PendingSelection;
  existingIds: string[];
  questions: CollabQuestion[];
  status: "idle" | "loading" | "ready" | "error";
  error: string;
  maxPick: number;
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

  const loading = status === "idle" || status === "loading";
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
        aria-label={pending.editKey ? "Edit questions for this highlight" : "Ask a question about this highlight"}
      >
        <header className="study-sheet-head">
          <div>
            <p className="study-kicker">{pending.editKey ? "EDIT HIGHLIGHT" : "HIGHLIGHTED PASSAGE"}</p>
            <h2 className="display">{pending.editKey ? "Questions on this highlight" : "Ask a question"}</h2>
          </div>
          <button type="button" className="study-x" onClick={onClose} aria-label="Close question picker">✕</button>
        </header>
        <div className="study-sheet-body">
          <blockquote className="study-quote">
            {pending.heading && <span className="study-quote-heading">{pending.heading}</span>}
            <p>“{pending.quote}”</p>
          </blockquote>
          <label className="study-search">
            <span className="sr-only">Search questions for this highlight</span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search questions in this topic…"
              aria-label="Search questions in this topic"
            />
          </label>
          {loading ? (
            <p className="study-empty">Loading questions for this topic…</p>
          ) : status === "error" ? (
            <div className="study-empty">
              <p>{error || "The questions could not be loaded."}</p>
              <button type="button" className="watch-tool" onClick={onRetry}>Try again</button>
            </div>
          ) : filtered.length === 0 ? (
            <p className="study-empty">
              {questions.length
                ? "No question matches that search. Try a shorter phrase."
                : "There are no free-shelf questions for this topic yet, so this passage cannot carry a question."}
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
            {pending.editKey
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

function headingBeforeQuote(blocks: ArticleBlock[], wantedQuote: string): string | undefined {
  let heading: string | undefined;
  for (const block of blocks) {
    if (block.kind === "h2") {
      heading = block.text;
      continue;
    }
    if (norm(blockText(block)).includes(wantedQuote)) return heading;
  }
  return undefined;
}
