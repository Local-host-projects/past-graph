"use client";

import { useEffect, useMemo, useState } from "react";
import { useFeatureFlags } from "@/lib/use-features";
import {
  ambienceCategories,
  ambienceReadTrack,
  ambienceReadVolume,
  ambienceSetMode,
  ambienceSetVolume,
  ambienceStart,
  ambienceStop,
  ambienceTracks,
  useAmbienceState,
  type AmbienceCategory,
  type AmbienceMood,
} from "@/lib/ambience";

const MOODS: { id: "all" | AmbienceMood; label: string }[] = [
  { id: "all", label: "All moods" },
  { id: "focus", label: "Focus" },
  { id: "flow", label: "Flow" },
  { id: "energy", label: "Energy" },
  { id: "classical", label: "Classical" },
  { id: "jazz", label: "Jazz" },
];

function categoryCount(id: AmbienceCategory) {
  return ambienceTracks.filter((track) => track.category === id).length;
}

export default function MusicRoom() {
  const flags = useFeatureFlags();
  const state = useAmbienceState();
  const [category, setCategory] = useState<"all" | AmbienceCategory>("all");
  const [mood, setMood] = useState<"all" | AmbienceMood>("all");
  const [query, setQuery] = useState("");
  const [sourceOpen, setSourceOpen] = useState<string | null>(null);

  useEffect(() => {
    ambienceSetVolume(ambienceReadVolume());
    const stored = ambienceReadTrack();
    if (stored) ambienceSetMode(stored);
  }, []);

  const current = useMemo(
    () => ambienceTracks.find((track) => track.id === state.mode) ?? ambienceTracks[0],
    [state.mode]
  );

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ambienceCategories
      .filter((group) => category === "all" || group.id === category)
      .map((group) => ({
        ...group,
        tracks: ambienceTracks.filter((track) => {
          if (track.category !== group.id) return false;
          if (mood !== "all" && track.mood !== mood) return false;
          if (!needle) return true;
          return [track.label, track.composer, track.work, track.contextLabel, track.mood]
            .join(" ")
            .toLowerCase()
            .includes(needle);
        }),
      }))
      .filter((group) => group.tracks.length > 0);
  }, [category, mood, query]);

  const visibleCount = groups.reduce((total, group) => total + group.tracks.length, 0);

  function selectTrack(id: (typeof ambienceTracks)[number]["id"]) {
    ambienceSetMode(id);
  }

  function playTrack(id: (typeof ambienceTracks)[number]["id"]) {
    if (id === state.mode) {
      if (!state.playing) ambienceStart(id);
      return;
    }
    ambienceSetMode(id);
    if (!state.playing) ambienceStart(id);
  }

  function togglePlay() {
    if (state.playing) ambienceStop();
    else ambienceStart(state.mode);
  }

  if (flags?.ambience === false) {
    return (
      <div className="music-room">
        <header className="music-head">
          <p className="music-kicker">THE MUSIC ROOM</p>
          <h1 className="display">The room is closed.</h1>
          <p className="music-sub">
            The owner has switched the Music Room off. Your selected score and volume are still remembered on
            this device; nothing was deleted.
          </p>
        </header>
        <section className="music-off card">
          <span aria-hidden="true" className="music-off-mark">♪</span>
          <div>
            <h2 className="display text-[22px]">Music is switched off for now.</h2>
            <p className="muted text-[14px] mt-1.5">
              The rest of the graph is still open. A quiet room is a setting, not a subject.
            </p>
          </div>
          <a href="/practice" className="btn btn-primary !py-2.5 !px-5 !text-[14px]">Back to practice →</a>
        </section>
      </div>
    );
  }

  return (
    <div className="music-room">
      <noscript>
        <p className="card" style={{ marginBottom: 18 }}>
          The Music Room needs JavaScript to generate sound. The 40-score library is
          still readable below; nothing downloads or autoplays.
        </p>
      </noscript>
      <header className="music-head">
        <p className="music-kicker">THE MUSIC ROOM</p>
        <h1 className="display">Forty scores for deep work.</h1>
        <p className="music-sub">
          No recordings. Each score is a short motif or a room texture rendered locally by the Web Audio engine.
          Playback starts only when you press play.
        </p>
        <div className="music-head-badges" aria-label="Library contents">
          <span>{ambienceTracks.length} scores</span>
          <span>{categoryCount("rooms")} rooms</span>
          <span>{categoryCount("classical")} classical</span>
          <span>{categoryCount("jazz")} jazz &amp; ragtime</span>
          <span>{categoryCount("deep")} deep work</span>
        </div>
      </header>

      <section className="music-now card" aria-label="Now playing">
        <div className="music-now-copy">
          <p className="music-kicker">{state.playing ? "PLAYING NOW" : "SELECTED"}</p>
          <h2 className="display">{current.label}</h2>
          <p className="music-now-meta">
            {current.original
              ? `${current.contextLabel} · original procedural score`
              : `${current.composer} · ${current.work} · ${current.year}`}
          </p>
          <div className="music-now-tags">
            <span className="chip chip-soft">{current.category === "deep" ? "deep work" : current.category}</span>
            <span className="chip chip-soft">{current.mood}</span>
            <span className="music-loop">Looping locally</span>
          </div>
        </div>
        <div className="music-controls">
          <button
            type="button"
            className="btn btn-primary music-play"
            onClick={togglePlay}
            aria-label={state.playing ? `Pause ${current.label}` : `Play ${current.label}`}
          >
            <span aria-hidden="true">{state.playing ? "❚❚" : "▶"}</span>
            {state.playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            className="btn btn-secondary music-stop"
            onClick={ambienceStop}
            disabled={!state.playing}
          >
            Stop
          </button>
          <label className="music-volume">
            <span>Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={state.volume}
              onChange={(event) => ambienceSetVolume(Number(event.target.value))}
              aria-label="Music volume"
            />
          </label>
        </div>
        <p className="music-status" aria-live="polite">
          {state.playing ? `${current.label} is playing.` : `${current.label} is selected.`}
        </p>
      </section>

      <section className="music-filters" aria-label="Filter the library">
        <div className="music-filter-row" role="group" aria-label="Categories">
          <button
            type="button"
            className="music-filter"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
          >
            All <span>{ambienceTracks.length}</span>
          </button>
          {ambienceCategories.map((group) => (
            <button
              key={group.id}
              type="button"
              className="music-filter"
              aria-pressed={category === group.id}
              onClick={() => setCategory(group.id)}
            >
              {group.label} <span>{categoryCount(group.id)}</span>
            </button>
          ))}
        </div>
        <div className="music-filter-row music-mood-row" role="group" aria-label="Moods">
          {MOODS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="music-mood"
              aria-pressed={mood === item.id}
              onClick={() => setMood(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="music-search">
          <span className="sr-only">Search the music library</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a room, composer or work…"
          />
        </label>
      </section>

      <div className="music-list-head">
        <p className="music-kicker">{visibleCount} {visibleCount === 1 ? "SCORE" : "SCORES"}</p>
        <p className="muted text-[12px]">Tap a row to select · press play to listen</p>
      </div>

      {groups.length === 0 ? (
        <p className="music-empty card">No score matches that filter. Try another mood or clear the search.</p>
      ) : (
        groups.map((group) => (
          <section className="music-group" key={group.id} aria-label={group.label}>
            <div className="music-group-head">
              <h2 className="display">{group.label}</h2>
              <p>{group.blurb}</p>
            </div>
            <ul className="music-list">
              {group.tracks.map((track) => {
                const isCurrent = track.id === state.mode;
                const isPlaying = isCurrent && state.playing;
                const source = sourceOpen === track.id;
                return (
                  <li
                    key={track.id}
                    className="music-row"
                    data-current={isCurrent ? "1" : "0"}
                    data-playing={isPlaying ? "1" : "0"}
                  >
                    <button
                      type="button"
                      className="music-row-main"
                      onClick={() => selectTrack(track.id)}
                      aria-pressed={isCurrent}
                      aria-label={`Select ${track.label}`}
                    >
                      <span className="music-row-title">
                        {track.label}
                        {isPlaying && (
                          <span className="amb-bars music-bars" aria-hidden="true">
                            <i /><i /><i /><i />
                          </span>
                        )}
                      </span>
                      <span className="music-row-meta">
                        {track.original
                          ? `${track.contextLabel} · original score`
                          : `${track.composer} · ${track.work} · ${track.year}`}
                      </span>
                    </button>
                    <span className="music-row-tags">
                      <span className="chip chip-soft">{track.mood}</span>
                      <span className="chip chip-soft">{track.category === "deep" ? "deep" : track.category}</span>
                    </span>
                    <button
                      type="button"
                      className="music-row-play"
                      onClick={() => playTrack(track.id)}
                      aria-label={isPlaying ? `Pause ${track.label}` : `Play ${track.label}`}
                    >
                      {isPlaying ? "Pause" : "Play"}
                    </button>
                    <button
                      type="button"
                      className="music-row-source"
                      onClick={() => setSourceOpen(source ? null : track.id)}
                      aria-expanded={source}
                      aria-label={`Source and licence for ${track.label}`}
                    >
                      {source ? "Hide source" : "Source"}
                    </button>
                    {source && (
                      <p className="music-row-licence">
                        <strong>{track.original ? "Original procedural score" : "Public-domain composition"}</strong>
                        {" · "}
                        {track.licence} {track.source}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      <details className="music-how card">
        <summary>How this works</summary>
        <p>
          The library is code, not a stream: no audio file is downloaded. Classical and ragtime entries are
          short, public-domain motifs transcribed into note data. Original rooms and deep-work scores are
          generated from the same Web Audio engine. Nothing autoplays, and the engine stops scheduling while
          the tab is hidden.
        </p>
      </details>
    </div>
  );
}
