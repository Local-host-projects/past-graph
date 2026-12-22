# Study music library — sources and licences

> **Status (2026-12-15):** the old 40-score Web Audio library has been removed.
> The catalogue is now the supplied MP3 set: **43 files — 30 classical and
> 13 jazz**. The metadata in `lib/music-catalog.ts` was generated from the
> filenames, ID3 tags and the jazz `CREDITS.txt` only. No licence or composer
> detail was inferred beyond those files.

Past Graph serves the recordings as local MP3 files from `public/music/`. It
does not stream from a third-party service and does not synthesize audio. An
ordinary `HTMLAudioElement` is created lazily on a real play gesture
(`preload = "none"`); nothing loads or plays on page mount. Playback is always
opt-in.

## What ships (43 selectable MP3s)

| Group | Count | Supplied archive | Playback file directory |
|---|---:|---|---|
| Classical | 30 | `Night_Study_Audio_1.zip` … `Night_Study_Audio_4.zip` (`audio/01`–`30`) | `public/music/classical/` |
| Jazz | 13 | `Jazz_Night_Slow.zip` (`01`–`13`) | `public/music/jazz/` |
| Credits copy | 1 | `Jazz_Night_Slow/CREDITS.txt` | `public/music/CREDITS-jazz.txt` |

The generated catalogue in `lib/music-catalog.ts` is the authoritative track
list. It carries, per file: id, label, path, category, mood, context, composer,
work, year (where the source gives one), duration, ID3 title/artist (classical
files carry tags; jazz files do not), licence text and original archive path.

### Classical (30 files)

Durations are 77–205 seconds. The supplied files and their ID3 tags contain
composer/work titles (for example Satie, Chopin, Debussy, Beethoven, Schumann,
Fauré, Rachmaninoff, Liszt, Mendelssohn, Tárrega, Bach, Grieg, Tchaikovsky,
Brahms, Joplin and Schubert) but **no licence statement**. The catalogue says
that plainly on every classical row rather than inventing a licence. Composer
and work are taken from the filename and ID3 tags; recording rights need to be
checked by the owner before redistribution beyond this prototype.

### Jazz (13 files)

Durations are 128–153 seconds. The files have no ID3 tags. Metadata and
licence notes come from the supplied `CREDITS.txt` (copied verbatim to
`public/music/CREDITS-jazz.txt`):

- Lead sheets: OpenEWLD (`github.com/00sapo/OpenEWLD`), from the old Wikifonia
  archive; its maintainer describes them as free of copyright.
- All songs date from 1930 or earlier, so the compositions are public domain in
  the US. The CREDITS file warns that elsewhere (including life-plus-70
  countries) some may still be protected.
- Backing arranged from the lead-sheet chords. Sounds: FluidR3 GM (MIT).

The 13 tracks are: (What Did I Do to Be So) Black and Blue?, Ain't Misbehavin',
Mean to Me, Trouble in Mind Blues, Tin Roof Blues, Black and Tan Fantasy,
Am I Blue?, Makin' Whoopee!, Somebody Loves Me, She's Funny That Way,
Limehouse Blues, My Ideal and Time on My Hands.

## Player behaviour

- **Opt-in only.** Choosing a track while paused does not start it. The play
  button (or the floating player's play control) is the only start trigger.
- **One shared store.** `/music`, the floating pill and the video page share the
  `ambience` store in `lib/ambience.ts` and the same `<audio>` element.
- **Ducking.** While an unmuted `<video>` is playing, the music volume drops to
  a low bed and returns when the video pauses or ends.
- **Hidden tab.** Playback pauses while the tab is hidden and resumes on return
  only if the user left it playing.
- **Persistence.** Selected track (`pg_ambience_track`) and volume
  (`pg_ambience_volume`) live in `localStorage`. A reload selects the last
  track but never auto-starts playback.
- **Feature flag.** The `ambience` flag gates `/music` and the nav entries; when
  off, the route shows the standard feature-off notice instead of loading audio.

## Adding or replacing a track

1. Put the real audio file under `public/music/classical/` or
   `public/music/jazz/`, keeping the archive filename in the generated `source`
   field.
2. Derive metadata from the actual file (filename, ID3 tags) or a supplied
   credits file. If a licence statement is absent, record that absence — do not
   invent one.
3. Regenerate `lib/music-catalog.ts` so `MUSIC_TRACKS` matches the files.
4. Update this file (or `public/music/CREDITS-jazz.txt` if it came with a new
   archive) and run `node scripts/smoke-music.mjs` against a production server.
