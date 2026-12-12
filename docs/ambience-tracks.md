# Study ambience — track library and licence record

The ambience library is **synthesized in the browser**. It does not stream,
download, sample, or reproduce any recording. Each track is a preset over the
same oscillator/noise engine in `lib/ambience.ts`: a root, four chord voicings,
a scale, a waveform, a filter cutoff, a chord pace, and air/bell levels.

Because no recording or composition is copied, there is no third-party audio
licence to clear. The names below are Past Graph originals, not covers or
aliases of existing songs. If a future track uses an external score or sample,
record its source and licence here before shipping it.

| # | Track | Mood | Room/context | Root | Pace |
|---|-------|------|--------------|------|------|
| 1 | Quiet Desk | focus | Study hall | D3 | 17s |
| 2 | Paper Margin | focus | Study hall | E3 | 20s |
| 3 | Archive Lamp | focus | Archive room | A2 | 19s |
| 4 | Card Catalogue | focus | Archive room | G2 | 19s |
| 5 | Cold Bench | focus | Laboratory | C3 | 15s |
| 6 | Docket Room | focus | Courtroom | G2 | 21s |
| 7 | First Light | focus | Study hall | G3 | 22s |
| 8 | Slow Current | flow | Laboratory | C3 | 15s |
| 9 | Glassware | flow | Laboratory | D#3 | 15s |
| 10 | Chamber Air | flow | Chamber | E2 | 20s |
| 11 | Long Corridor | flow | Chamber | C#2 | 24s |
| 12 | River Ledger | flow | Market floor | C2 | 21s |
| 13 | Evening Prep | flow | Study hall | B2 | 19s |
| 14 | Quiet Engine | flow | Laboratory | G2 | 15s |
| 15 | Harbour Watch | flow | Market floor | G2 | 20.5s |
| 16 | Market Open | energy | Market floor | F2 | 12s |
| 17 | Trading Floor | energy | Market floor | G#2 | 11s |
| 18 | Final Stretch | energy | Courtroom | A2 | 12.5s |
| 19 | Exam Morning | energy | Study hall | G3 | 13s |
| 20 | Bright Wire | energy | Laboratory | G3 | 11.5s |

## Behaviour

- Playback is strictly opt-in: the offer appears after the page settles, and
  only the Play button starts audio. Choosing a track while paused does not
  start it.
- The chosen track is remembered in `localStorage` (`pg_ambience_track`);
  without a choice, the room follows the page (study, archive, lab, chamber).
- The engine ducks under any unmuted playing `<video>`, stops scheduling while
  the tab is hidden, and respects the reduced-motion preference for its meter.
- Volume is remembered separately in `pg_ambience_volume`.
