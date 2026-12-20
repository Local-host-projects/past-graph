"use client";

import { useEffect, useState } from "react";

type WikiPage = {
  title?: string;
  extract?: string;
  fullurl?: string;
  thumbnail?: { source?: string; width?: number; height?: number };
  coordinates?: { lat: number; lon: number }[];
};

type WikiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; page: WikiPage }
  | { status: "empty" }
  | { status: "failed" };

function shorten(text: string, max = 460) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return `${cut.slice(0, stop > 140 ? stop + 1 : max).trim()}…`;
}

/**
 * Real-world context beside a timestamped video: a Wikipedia summary and
 * picture for the topic, plus an OpenStreetMap view when the entry has
 * coordinates. Both are fetched live and attributed; when either service is
 * unreachable the timestamped note still stands on its own.
 */
export default function CompanionContext({
  query,
  kind,
}: {
  query: string;
  kind?: "note" | "sim" | "article";
}) {
  const [wiki, setWiki] = useState<WikiState>({ status: "idle" });

  useEffect(() => {
    const term = query.trim();
    if (!term) {
      setWiki({ status: "empty" });
      return;
    }
    const controller = new AbortController();
    const url =
      "https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*" +
      "&generator=search&gsrlimit=1&prop=extracts%7Cpageimages%7Ccoordinates%7Cinfo" +
      "&exintro=1&explaintext=1&piprop=thumbnail&pithumbsize=520&inprop=url" +
      `&gsrsearch=${encodeURIComponent(term)}`;

    setWiki({ status: "loading" });
    fetch(url, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`wikipedia ${res.status}`))))
      .then((data: { query?: { pages?: WikiPage[] } }) => {
        const page = data.query?.pages?.[0];
        if (!page?.extract && !page?.thumbnail?.source) setWiki({ status: "empty" });
        else setWiki({ status: "ready", page });
      })
      .catch((error: unknown) => {
        if ((error as { name?: string })?.name === "AbortError") return;
        setWiki({ status: "failed" });
      });

    return () => controller.abort();
  }, [query]);

  if (wiki.status === "idle" || wiki.status === "loading") {
    return (
      <div className="companion-context is-loading" aria-busy="true">
        <p className="companion-kicker">REAL-WORLD CONTEXT</p>
        <p className="companion-context-line">Looking up a picture and a map…</p>
      </div>
    );
  }

  if (wiki.status === "failed" || wiki.status === "empty") {
    return (
      <div className="companion-context">
        <p className="companion-kicker">REAL-WORLD CONTEXT</p>
        <p className="companion-context-line">
          {wiki.status === "failed"
            ? "Wikipedia is not answering right now. The timed note and the simulation below still work."
            : "No encyclopaedia entry matched this section. The timed note below is the authored context."}
        </p>
      </div>
    );
  }

  const page = wiki.page;
  const coords = page.coordinates?.[0];
  const mapSrc = coords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${(coords.lon - 0.09).toFixed(4)}%2C${(
        coords.lat - 0.07
      ).toFixed(4)}%2C${(coords.lon + 0.09).toFixed(4)}%2C${(coords.lat + 0.07).toFixed(4)}&layer=mapnik&marker=${coords.lat}%2C${coords.lon}`
    : null;

  return (
    <div className="companion-context">
      <div className="companion-context-head">
        <p className="companion-kicker">REAL-WORLD CONTEXT</p>
        <span className="companion-context-source">Wikipedia · live lookup</span>
      </div>
      {page.thumbnail?.source && (
        <figure className="companion-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={page.thumbnail.source}
            alt={page.title ? `Illustration for ${page.title}` : "Context illustration"}
            loading="lazy"
          />
          <figcaption>
            {page.title ? page.title : "Context"} · image from Wikipedia; follow the link for attribution.
          </figcaption>
        </figure>
      )}
      <p className="companion-title">{page.title ?? "Context"}</p>
      {page.extract && <p className="companion-extract">{shorten(page.extract)}</p>}
      <div className="companion-links">
        {page.fullurl && (
          <a href={page.fullurl} target="_blank" rel="noreferrer">
            Read the full entry →
          </a>
        )}
        {coords && (
          <a
            href={`https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}#map=13/${coords.lat}/${coords.lon}`}
            target="_blank"
            rel="noreferrer"
          >
            Open the real map →
          </a>
        )}
      </div>
      {mapSrc && (
        <iframe
          className="companion-map"
          title={`OpenStreetMap near ${page.title ?? "this place"}`}
          src={mapSrc}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      )}
      {kind === "note" && (
        <p className="companion-foot">
          The authored note below is tied to this exact second of the video; the entry is wider reading, not a
          replacement for the explanation.
        </p>
      )}
    </div>
  );
}
