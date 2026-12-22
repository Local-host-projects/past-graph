# Study ambience — track library and licence record

The old browser-synthesized ambience library (40 procedural scores and note
data) has been replaced by the supplied MP3 collection. The full source and
licence record is in `docs/music-library.md`; the generated per-track metadata
is in `lib/music-catalog.ts`.

## Catalogue at a glance

| Group | Tracks | Source | Licence record |
|---|---:|---|---|
| Classical | 30 | `Night_Study_Audio_1`–`4` MP3 archives | None supplied with the files or ID3 tags; stated as missing on every row. Composer/work from filename and ID3 tags. |
| Jazz | 13 | `Jazz_Night_Slow` MP3 archive | Supplied `CREDITS.txt`, copied to `public/music/CREDITS-jazz.txt`: OpenEWLD/Wikifonia lead sheets, songs ≤1930 (public domain in the US only), backing from lead-sheet chords, FluidR3 GM (MIT). |

## Engine and behaviour

- `lib/ambience.ts` uses one lazily created `HTMLAudioElement`
  (`preload="none"`, looped), not Web Audio synthesis.
- Nothing is fetched or started on mount; the first play comes from a user
  gesture. Selecting a track while paused does not start it.
- The Music Room (`/music`), the floating `StudyAmbience` pill and the feature
  gate share the same store, so play/pause/track/volume stay in sync.
- Music ducks under any unmuted playing `<video>`, pauses while the tab is
  hidden and resumes only if the user left it playing.
- Track and volume persist in `localStorage` (`pg_ambience_track`,
  `pg_ambience_volume`); old saved ids are not silently mapped to a new track
  except the known `gymnopedie` → `satie-gymnopedie-no-1` migration.
- The `ambience` feature flag can still switch the surface off without
  affecting the rest of the app.

## Verification

`scripts/smoke-music.mjs` checks the 43 SSR rows, the 30/13 category counts,
no audio created on mount, real MP3 playback through `HTMLAudioElement`, no
AudioContext use, provenance/licence copy, persistence, mini-player sync,
volume, filters, the flag-off state, navigation, sitemap and HTTP `HEAD` checks
for every MP3 and the credits file.
