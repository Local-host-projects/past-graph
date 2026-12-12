"use client";

/**
 * Reading annotations (REQ-022 follow-up).
 *
 * Select any sentence in the shared text to highlight it or leave a margin
 * note. Notes are stored on this device, next to the reading window — they are
 * not posted anywhere, which keeps the feature usable for signed-out readers
 * and honest about where the data lives.
 *
 * Highlights use the CSS Custom Highlight API so text is never wrapped or
 * mutated by React. Browsers without the API still keep the note list and the
 * jump-to-quote control; only the inline colour is missing.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

type StoredAnnotation = {
  id: string;
  quote: string;
  note: string;
  /** character offsets in the reading container, used as the first anchor */
  start: number;
  end: number;
  prefix: string;
  suffix: string;
  createdAt: string;
};

type PendingSelection = {
  start: number;
  end: number;
  quote: string;
  prefix: string;
  suffix: string;
  top: number;
  left: number;
};

const HIGHLIGHT = "pg-annotations";
const FLASH = "pg-annotation-flash";

function readStore(key: string): StoredAnnotation[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((item): item is StoredAnnotation => {
      if (!item || typeof item !== "object") return false;
      const a = item as Partial<StoredAnnotation>;
      return (
        typeof a.id === "string" &&
        typeof a.quote === "string" &&
        a.quote.length > 0 &&
        typeof a.note === "string" &&
        typeof a.start === "number" &&
        typeof a.end === "number" &&
        typeof a.prefix === "string" &&
        typeof a.suffix === "string" &&
        typeof a.createdAt === "string"
      );
    });
  } catch {
    return [];
  }
}

function writeStore(key: string, items: StoredAnnotation[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* private mode / storage full */
  }
}

/** Character offset of a DOM boundary relative to the reading container. */
function boundaryOffset(container: HTMLElement, node: Node, offset: number): number {
  try {
    const range = document.createRange();
    range.selectNodeContents(container);
    range.setEnd(node, offset);
    return range.toString().length;
  } catch {
    return 0;
  }
}

/** Map plain character offsets back onto the live DOM. */
function rangeFromOffsets(container: HTMLElement, start: number, end: number): Range | null {
  if (end <= start) return null;
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let position = 0;
  let startNode: Text | null = null;
  let startOffset = 0;
  let endNode: Text | null = null;
  let endOffset = 0;
  let node = walker.nextNode() as Text | null;
  while (node) {
    const length = node.nodeValue?.length ?? 0;
    if (!startNode && start <= position + length) {
      startNode = node;
      startOffset = Math.max(0, start - position);
    }
    if (startNode && end <= position + length) {
      endNode = node;
      endOffset = Math.max(0, end - position);
      break;
    }
    position += length;
    node = walker.nextNode() as Text | null;
  }
  if (!startNode || !endNode) return null;
  const range = document.createRange();
  range.setStart(startNode, Math.min(startOffset, startNode.nodeValue?.length ?? 0));
  range.setEnd(endNode, Math.min(endOffset, endNode.nodeValue?.length ?? 0));
  return range;
}

/** Re-anchor a saved quote: offsets first, then prefix/suffix, then nearest match. */
function resolveRange(container: HTMLElement, annotation: StoredAnnotation): Range | null {
  const text = container.textContent ?? "";
  let start = -1;

  if (text.slice(annotation.start, annotation.end) === annotation.quote) {
    start = annotation.start;
  }

  if (start < 0) {
    let best = -1;
    let bestScore = -1;
    let at = text.indexOf(annotation.quote);
    while (at >= 0) {
      let score = 0;
      if (annotation.prefix && text.slice(Math.max(0, at - annotation.prefix.length), at) === annotation.prefix) score += 2;
      const after = at + annotation.quote.length;
      if (annotation.suffix && text.slice(after, after + annotation.suffix.length) === annotation.suffix) score += 1;
      if (score > bestScore || (score === bestScore && Math.abs(at - annotation.start) < Math.abs(best - annotation.start))) {
        best = at;
        bestScore = score;
      }
      at = text.indexOf(annotation.quote, at + 1);
    }
    start = best;
  }

  if (start < 0) return null;
  return rangeFromOffsets(container, start, start + annotation.quote.length);
}

function paintHighlights(container: HTMLElement, items: StoredAnnotation[]) {
  type HighlightLike = { add: (range: Range) => void };
  const registry = (CSS as unknown as { highlights?: Map<string, HighlightLike> }).highlights;
  const HighlightCtor = (window as unknown as { Highlight?: new () => HighlightLike }).Highlight;
  if (!registry || !HighlightCtor) return;
  const highlight = new HighlightCtor();
  for (const item of items) {
    const range = resolveRange(container, item);
    if (range) highlight.add(range);
  }
  registry.set(HIGHLIGHT, highlight);
}

function flashRange(range: Range) {
  type HighlightLike = { add: (range: Range) => void };
  const registry = (CSS as unknown as { highlights?: Map<string, HighlightLike> }).highlights;
  const HighlightCtor = (window as unknown as { Highlight?: new () => HighlightLike }).Highlight;
  if (!registry || !HighlightCtor) return;
  const highlight = new HighlightCtor();
  highlight.add(range);
  registry.set(FLASH, highlight);
  window.setTimeout(() => registry.delete(FLASH), 1600);
}

export default function ReadingAnnotations({
  storageKey,
  children,
}: {
  storageKey: string;
  children: ReactNode;
}) {
  const storage = `pg_annotations_${storageKey}`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [items, setItems] = useState<StoredAnnotation[]>([]);
  const [selection, setSelection] = useState<PendingSelection | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const itemsRef = useRef<StoredAnnotation[]>([]);
  itemsRef.current = items;

  /* Load once per reading surface. */
  useEffect(() => {
    setItems(readStore(storage));
  }, [storage]);

  /* Paint saved notes, and repaint after async article content arrives. */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const paint = () => paintHighlights(container, itemsRef.current);
    paint();
    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    });
    observer.observe(container, { childList: true, subtree: true, characterData: true });
    const clearSelection = () => setSelection(null);
    window.addEventListener("scroll", clearSelection, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", clearSelection);
      const registry = (CSS as unknown as { highlights?: Map<string, unknown> }).highlights;
      registry?.delete(HIGHLIGHT);
    };
  }, [storage]);

  /* Repaint whenever the list changes. */
  useEffect(() => {
    const container = containerRef.current;
    if (container) paintHighlights(container, items);
  }, [items]);

  function captureSelection() {
    const container = containerRef.current;
    const browserSelection = window.getSelection();
    if (!container || !browserSelection || browserSelection.isCollapsed || !browserSelection.rangeCount) {
      setSelection(null);
      return;
    }
    const range = browserSelection.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      setSelection(null);
      return;
    }
    const text = container.textContent ?? "";
    const start = boundaryOffset(container, range.startContainer, range.startOffset);
    const end = boundaryOffset(container, range.endContainer, range.endOffset);
    const quote = text.slice(start, end);
    if (end - start < 3 || !quote.trim()) {
      setSelection(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    const viewportWidth = window.innerWidth || 390;
    setSelection({
      start,
      end,
      quote,
      prefix: text.slice(Math.max(0, start - 32), start),
      suffix: text.slice(end, end + 32),
      top: Math.max(12, rect.top - 52),
      left: Math.min(Math.max(96, rect.left + rect.width / 2), viewportWidth - 96),
    });
    setEditing(false);
    setDraft("");
  }

  function persist(next: StoredAnnotation[]) {
    setItems(next);
    writeStore(storage, next);
  }

  function saveAnnotation() {
    if (!selection) return;
    const annotation: StoredAnnotation = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      quote: selection.quote,
      note: draft.trim(),
      start: selection.start,
      end: selection.end,
      prefix: selection.prefix,
      suffix: selection.suffix,
      createdAt: new Date().toISOString(),
    };
    persist([annotation, ...items]);
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      /* older browsers */
    }
    setSelection(null);
    setEditing(false);
    setDraft("");
  }

  function removeAnnotation(id: string) {
    persist(items.filter((item) => item.id !== id));
  }

  function jumpTo(id: string) {
    const container = containerRef.current;
    const annotation = items.find((item) => item.id === id);
    if (!container || !annotation) return;
    const range = resolveRange(container, annotation);
    if (!range) return;
    const rect = range.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + rect.top - 132, behavior: "smooth" });
    flashRange(range);
  }

  return (
    <div className="annotation-shell">
      <div
        className="annotation-read"
        ref={containerRef}
        onMouseUp={captureSelection}
        onTouchEnd={() => window.setTimeout(captureSelection, 30)}
      >
        {children}
      </div>

      {selection && (
        <div
          className="annotation-toolbar"
          style={{ top: selection.top, left: selection.left }}
          onMouseDown={(event) => event.preventDefault()}
          role="toolbar"
          aria-label="Annotate the selected passage"
        >
          {editing ? (
            <div className="annotation-editor">
              <p className="annotation-editor-quote">“{selection.quote.slice(0, 120)}{selection.quote.length > 120 ? "…" : ""}”</p>
              <textarea
                className="annotation-editor-input"
                rows={3}
                autoFocus
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="What do you want to remember about this?"
              />
              <div className="annotation-editor-actions">
                <button type="button" className="annotation-save" onClick={saveAnnotation}>
                  Save note
                </button>
                <button type="button" className="annotation-cancel" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <button type="button" className="annotation-action" onClick={saveAnnotation}>
                Highlight
              </button>
              <span className="annotation-sep" aria-hidden="true" />
              <button type="button" className="annotation-action" onClick={() => setEditing(true)}>
                + Note
              </button>
            </>
          )}
        </div>
      )}

      <section className="annotation-panel" aria-label="Margin notes" data-annotation-ui>
        <div className="annotation-panel-head">
          <div>
            <p className="annotation-panel-kicker">MARGIN NOTES</p>
            <h3>What you marked</h3>
          </div>
          <span className="annotation-count">
            {items.length} {items.length === 1 ? "note" : "notes"}
          </span>
        </div>
        {items.length === 0 ? (
          <p className="annotation-empty">
            Select any sentence in the text to highlight it or leave a margin note. Notes stay on this device.
          </p>
        ) : (
          <ul className="annotation-list">
            {items.map((item) => (
              <li key={item.id} className="annotation-item">
                <button type="button" className="annotation-quote" onClick={() => jumpTo(item.id)}>
                  “{item.quote.length > 150 ? `${item.quote.slice(0, 150)}…` : item.quote}”
                </button>
                {item.note && <p className="annotation-note">{item.note}</p>}
                <div className="annotation-item-foot">
                  <button type="button" className="annotation-jump" onClick={() => jumpTo(item.id)}>
                    Jump to text ↑
                  </button>
                  <button type="button" className="annotation-remove" onClick={() => removeAnnotation(item.id)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
