"use client";

import { useState } from "react";
import type { AbsorbedImport, ExternalSource } from "@/lib/livedoc/engine";
import type { LDCtx, LiveDocConfig } from "@/lib/livedoc/types";

type Props = {
  cfg: LiveDocConfig;
  ctx: LDCtx;
  absorbed: AbsorbedImport[];
  external: ExternalSource[];
  weights: Record<string, number>;
  showOrigins: boolean;
  onShowOrigins: (v: boolean) => void;
  onOpenImport: (id: string) => void;
  onRemoveAbsorbed: (id: string) => void;
  onSetWeight: (id: string, w: number) => void;
  onAddExternal: (src: ExternalSource) => void;
  onOpenExternal: (id: string) => void;
  onRemoveExternal: (id: string) => void;
};

type WikiResult = { id: string; title: string; extract: string; url: string; thumbnail?: string | null };
type WikiResponse = { results?: WikiResult[]; retrievedAt?: string; error?: string };

function sourceTitle(cfg: LiveDocConfig, external: ExternalSource[], id: string) {
  if (id.startsWith("ext:")) {
    const e = external.find((x) => "ext:" + x.id === id);
    return e ? e.title : id;
  }
  const im = cfg.imports.find((x) => x.id === id);
  return im ? im.title : id;
}

export default function SourcesPanel({
  cfg,
  ctx,
  absorbed,
  external,
  weights,
  showOrigins,
  onShowOrigins,
  onOpenImport,
  onRemoveAbsorbed,
  onSetWeight,
  onAddExternal,
  onOpenExternal,
  onRemoveExternal,
}: Props) {
  const [q, setQ] = useState("");
  const [wikiBusy, setWikiBusy] = useState(false);
  const [wikiResults, setWikiResults] = useState<WikiResult[] | null>(null);
  const [wikiNote, setWikiNote] = useState("");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [pasteNote, setPasteNote] = useState("");
  const [showPaste, setShowPaste] = useState(false);

  const absorbedIds = new Set(absorbed.map((a) => a.id));
  const attachedExternal = external.filter((e) => absorbedIds.has("ext:" + e.id));
  const looseExternal = external.filter((e) => !absorbedIds.has("ext:" + e.id));

  async function searchWiki() {
    const query = q.trim();
    if (query.length < 2) {
      setWikiNote("Type at least two characters to search Wikipedia.");
      return;
    }
    setWikiBusy(true);
    setWikiNote("");
    setWikiResults(null);
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 10_000);
    try {
      const res = await fetch(`/api/mirror/search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
      const data = (await res.json().catch(() => ({}))) as WikiResponse;
      if (!res.ok) {
        setWikiNote(
          data.error === "wiki_unreachable"
            ? "Wikipedia could not be reached. Library notes and pasted text still work."
            : "Wikipedia search failed. Library notes and pasted text still work."
        );
        setWikiResults([]);
      } else {
        const list = (data.results || []).slice(0, 5);
        setWikiResults(list);
        if (!list.length) setWikiNote("Nothing on Wikipedia for that search. Try another phrase or paste a source.");
      }
    } catch {
      setWikiNote("Wikipedia could not be reached. Library notes and pasted text still work.");
      setWikiResults([]);
    } finally {
      window.clearTimeout(timer);
      setWikiBusy(false);
    }
  }

  function attachWiki(r: WikiResult) {
    onAddExternal({
      id: "w-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
      title: r.title,
      extract: r.extract,
      url: r.url,
      retrievedAt: new Date().toISOString(),
    });
    setWikiResults(null);
    setQ("");
  }

  function attachPaste() {
    const text = pasteText.trim();
    if (text.length < 20) {
      setPasteNote("Paste at least a sentence of source text (20+ characters).");
      return;
    }
    onAddExternal({
      id: "p-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
      title: pasteTitle.trim() || "Pasted note",
      extract: text.slice(0, 1200),
      url: "",
      retrievedAt: new Date().toISOString(),
    });
    setPasteTitle("");
    setPasteText("");
    setPasteNote("");
    setShowPaste(false);
  }

  return (
    <div className="ld-sources">
      <div className="ld-card ld-source-card">
        <div className="ld-card-head">
          <h2>Sources &amp; notes</h2>
          <label className="ld-check">
            <input type="checkbox" checked={showOrigins} onChange={(e) => onShowOrigins(e.target.checked)} />
            <span>Show origins</span>
          </label>
        </div>

        <div className="ld-absorbed">
          <h3>Attached to this document</h3>
          {absorbed.length === 0 ? (
            <p className="ld-fine">Nothing is attached yet. Absorb a source below and the page will re-plan around it.</p>
          ) : (
            <div className="ld-chips">
              {absorbed.map((a) => {
                const title = sourceTitle(cfg, external, a.id);
                const isImport = !a.id.startsWith("ext:");
                return (
                  <span key={a.id} className="ld-chip-wrap">
                    <span className="ld-chip ld-chip-abs">{title}</span>
                    {isImport ? (
                      <label className="ld-weight">
                        <span>lens ×{Number(weights[a.id] ?? 1).toFixed(1)}</span>
                        <input
                          type="range"
                          min={0}
                          max={2}
                          step={0.1}
                          value={Number(weights[a.id] ?? 1)}
                          aria-label={`Lens weight for ${title}`}
                          onChange={(e) => onSetWeight(a.id, parseFloat(e.target.value))}
                        />
                      </label>
                    ) : null}
                    <button
                      type="button"
                      className="ld-chip-x"
                      aria-label={`Remove ${title} from this document`}
                      onClick={() => onRemoveAbsorbed(a.id)}
                    >
                      ×
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <div className="ld-import-list">
          <h3>Model notes (smart imports)</h3>
          {cfg.imports.map((im) => {
            const text = (im.levels[0] ? im.levels[0](ctx) : im.gist || "") as string | string[];
            const gist = Array.isArray(text) ? text.join(" ") : text;
            return (
              <button key={im.id} type="button" className="ld-import" onClick={() => onOpenImport(im.id)}>
                <span className="ld-import-title">
                  {im.title}
                  {absorbedIds.has(im.id) ? <em className="ld-tag">absorbed</em> : null}
                </span>
                <span className="ld-import-gist">{gist}</span>
                {im.source ? <span className="ld-import-src">{im.source}</span> : null}
              </button>
            );
          })}
        </div>

        <div className="ld-search">
          <h3>Pull from Wikipedia</h3>
          <div className="ld-inline-form">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  searchWiki();
                }
              }}
              placeholder="e.g. osmosis, enzyme kinetics"
              aria-label="Search Wikipedia"
              maxLength={90}
            />
            <button type="button" className="ld-btn ld-btn-sm" onClick={searchWiki} disabled={wikiBusy}>
              {wikiBusy ? "Searching…" : "Search"}
            </button>
          </div>
          {wikiNote ? <p className="ld-note">{wikiNote}</p> : null}
          {wikiResults && wikiResults.length > 0 ? (
            <div className="ld-wiki-list">
              {wikiResults.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="ld-wiki-res"
                  onClick={() => attachWiki(r)}
                  title="Attach this real Wikipedia search result to the document"
                >
                  <strong>{r.title}</strong>
                  <span>{r.extract.slice(0, 150)}{r.extract.length > 150 ? "…" : ""}</span>
                  <em>Wikipedia · click to attach a source card</em>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="ld-paste">
          <button type="button" className="ld-linkbtn" onClick={() => setShowPaste((v) => !v)} aria-expanded={showPaste}>
            {showPaste ? "Hide paste box" : "Paste your own text"}
          </button>
          {showPaste ? (
            <div className="ld-paste-form">
              <label>
                <span>Short title</span>
                <input type="text" value={pasteTitle} maxLength={80} onChange={(e) => setPasteTitle(e.target.value)} placeholder="e.g. Class notes on osmosis" />
              </label>
              <label>
                <span>Source text</span>
                <textarea
                  value={pasteText}
                  maxLength={1200}
                  rows={4}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste a paragraph from your notes or textbook…"
                />
              </label>
              {pasteNote ? <p className="ld-note">{pasteNote}</p> : null}
              <button type="button" className="ld-btn ld-btn-sm" onClick={attachPaste}>
                Attach pasted note
              </button>
            </div>
          ) : null}
        </div>

        {external.length > 0 ? (
          <div className="ld-import-list">
            <h3>Fetched &amp; pasted sources</h3>
            {external.map((e) => {
              const isAbs = absorbedIds.has("ext:" + e.id);
              return (
                <div key={e.id} className="ld-ext-row">
                  <button type="button" className="ld-import ld-import-tiny" onClick={() => onOpenExternal(e.id)}>
                    <span className="ld-import-title">
                      {e.title}
                      {isAbs ? <em className="ld-tag">absorbed</em> : null}
                    </span>
                    <span className="ld-import-src">
                      {e.url ? "Wikipedia search result" : "Pasted text"} · retrieved {e.retrievedAt.slice(0, 10)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ld-chip-x"
                    aria-label={`Remove source ${e.title}`}
                    onClick={() => onRemoveExternal(e.id)}
                  >
                    ×
                  </button>
                </div>
              );
            })}
            {looseExternal.length > 0 && attachedExternal.length === 0 ? (
              <p className="ld-fine">Tap a source card to inspect and absorb it.</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
