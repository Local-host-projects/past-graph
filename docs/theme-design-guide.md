# Past Graph — Theme, Design & Visual System Guide

> **What this is.** A single-source description of Past Graph's visual identity, theme, layout system, components, copy voice, motion, responsive behaviour and surface-by-surface design. It is written so another designer or agent can either (a) build new pages that look and feel native to the product, or (b) script, storyboard and art-direct a video about Past Graph without reverse-engineering the codebase.
>
> **Snapshot:** 2026-12-30. Repo: `C:\Users\Ramadan\Desktop\past-graph`. Base commit `cdcaf0f` ("Fix auth callback session handling and add direct email signup") plus local working-tree files.
>
> **Source of truth:** `app/globals.css` (9,056 lines), `app/feed-fit.css` (658), `app/clubs/clubs.css` (2,010), `app/clubs/goal.css` (1,169), `app/clubs/workspace.css` (1,260), `app/literature/literature.css` (566), `app/live-document/livedoc.css` (2,061), plus the React components and routes named throughout.
>
> **How to read the labels**
> - **Observed** — implemented in the current code/CSS. Values and copy are taken from source.
> - **Inconsistency** — a real divergence, legacy remnant or rough edge in the current implementation. Collected honestly in §11.
> - **Proposed** — a suggestion for extending the system or for the video; *not* currently in the product. Always kept inside clearly marked "Proposed" blocks.

---

## Contents

1. [Brand & theme in one page](#1-brand--theme-in-one-page)
2. [Design tokens](#2-design-tokens)
3. [Typography](#3-typography)
4. [Layout, spacing, chrome & motion primitives](#4-layout-spacing-chrome--motion-primitives)
5. [Core components](#5-core-components)
6. [Surface-by-surface specification](#6-surface-by-surface-specification)
7. [Motion, sound & interaction feel](#7-motion-sound--interaction-feel)
8. [Responsive & touch behaviour](#8-responsive--touch-behaviour)
9. [Accessibility & inclusive design](#9-accessibility--inclusive-design)
10. [Voice, copy & microcopy](#10-voice-copy--microcopy)
11. [Known inconsistencies & technical debt](#11-known-inconsistencies--technical-debt)
12. [Implementation brief for another agent](#12-implementation-brief-for-another-agent)
13. [Video / motion brief](#13-video--motion-brief)
14. [Asset, route & code index](#14-asset-route--code-index)

---

## 1. Brand & theme in one page

### 1.1 The idea

Past Graph is **an exam-hall paper artifact wired into a living study graph**.

The visual language comes straight from the token block in `app/globals.css`:

> *"Paper + ink exam-hall vernacular: cream slips, black pill chrome, citrus & lime stickers. Legacy token names are kept as aliases so every page restyles from this one file."*

In practice that means:

- **Paper, not white.** Warm cream surfaces (`#f5f0e4`, `#eee7d7`, `#fffcf3`) replace the default white/grey SaaS canvas. Cards look like printed slips and index cards, not floating glass rectangles.
- **Ink, not blue-black.** Text and chrome are warm near-black (`#201a11`). Borders are thin, crisp ink outlines; depth comes from small **hard offset shadows** (printed-sticker style), not soft drop shadows.
- **Two accent signals.** Hot citrus orange (`#ff6320`) marks action, live state and urgency. Lime (`#c8f55b`) marks free access, success, selection and "sticker" moments. Neither is decorative wallpaper; both encode state (e.g. lime year chips = free years, outlined years = paid archive).
- **Registry typography.** Oversized, tightly-set Bricolage Grotesque headlines carry the voice; Instrument Sans carries readable prose; Spline Sans Mono supplies the "official document / terminal readout" texture for kickers, labels, serials, counters and micro-labels.
- **Floating ink pill chrome.** Navigation is a black rounded pill hovering over the top of the page; content scrolls underneath it. On phones a cream tab bar sits at the bottom and the rest of the destinations live in a rounded "More" sheet.
- **Playful but rigorous.** Rotated stickers, perforated exam slips, a CSS-only barcode, a dashed tear line and rubber-stamp labels sit next to serious data (real years 2000–2025, ₦ pricing, subject stats, claim checks). The product is allowed to be witty; it is never sloppy about facts.

### 1.2 One-line positioning

- **Product line (observed, site metadata):** "Past Graph — Every JAMB question, connected."
- **Homepage promise (observed):** "Every JAMB question, connected." / "Answer one UTME question and its live column follows: videos, sims and articles threaded to the exact topic you're touching. Like the exam itself — full screen, one thing at a time."
- **Shortest internal description (this document):** *A warm, tactile exam-registry design system for a 2000–2025 UTME study graph — cream paper, ink outlines, citrus/lime signals, mono registry labels and oversized editorial headlines.*

### 1.3 Audience & context

- Nigerian JAMB/UTME candidates, likely on mid-range Android phones and shared connections, often studying in short bursts.
- Subject range spans sciences, social sciences, arts and commercial subjects, plus literature, clubs, live simulations and music.
- Price anchor is local: from **₦1,500 for 3 months** or **₦3,000 for 6 months**; 2021–2025 papers are free, 2000–2020 are in the paid archive.
- The interface must therefore be legible on a small screen, thumb-friendly, low-bandwidth tolerant, and feel like a serious study tool while still being enjoyable enough to return to.

### 1.4 Personality dials

| Dial | Setting | What it looks like |
| --- | --- | --- |
| Editorial / institutional | High | Registry kickers, serial numbers, barcodes, stamps, tear lines, "NO 2025-0748-014". |
| Warm / tactile | High | Cream paper, ink borders, offset shadows, lime "sticker" chips. |
| Playful | Medium | Tilted stickers, "Surf, don't scroll.", "Practise, then wander.", "Answers are built, not guessed." |
| Technical / instrument | Medium | Mono readouts, graph rails, live counters, deterministic Mirror readout, terminal-like construct panel. |
| Corporate / polished SaaS | Low | No glassmorphism for its own sake, no purple gradients, no generic card grids with blurred blobs. |
| Dark / cinematic | Selective | Only for the feed rail, feature player, Mirror portal, cinema mode and chat surfaces — never the default page canvas. |

### 1.5 Signature motifs to reuse

1. **The exam slip** (`.slip`) — the brand's strongest object: card with a punched/perforated left edge, dashed tear line, CSS barcode and mono serial strip. Used on the homepage hero, offline page, construct examples and pop-ups.
2. **The floating ink pill** — top navigation; black `rgba(32,26,17,0.92)`, fully rounded, hard offset shadow, cream text, scrollable horizontally on mobile.
3. **Stickers** (`.sticker`) — rotated pills with ink outline and offset shadow; lime by default, citrus as `.sticker-zest`, ink as `.sticker-ink`. Used sparsely (hero, feature rail, "JUST CLOSED" etc.).
4. **Registry labels** — 8.5–11px mono uppercase, wide tracking (`0.06em`–`0.14em`), often `var(--zest-deep)` or `var(--muted)`. They name sections like file tabs: `PAST GRAPH · MIRROR · PROJECTILE READING ROOM`, `THE MUSIC ROOM`, `STUDY SETS · OWNER INBOX`.
5. **Hard offset shadows** — `3px 4px 0 rgba(32,26,17,0.10)` for cards, `5px 6px 0 rgba(32,26,17,0.12)` for slips, `2px 3px 0` for small pills. Press states nudge/scale down and shrink the shadow.
6. **Citrus & lime state coding** — citrus = selected/primary/live/error-adjacent heat; lime = free/success/selected/positive; green = correct/right; red = wrong; warm grey = secondary text.
7. **Graph lines** — dotted orange connectors, rails of dots, progress sparklines, step transcripts. The "graph" is shown as connections between surfaces, not as a literal network diagram.

### 1.6 Mood board in words (for designers / video art direction)

> A Lagos study desk at midday: sun-bleached cream exam papers, a black marker, lime highlighter strips, a citrus stamp pad, a printed JAMB registration slip with a barcode, a laptop/phone showing a clean but characterful study app. The paper is printed, the app is alive. Type is big and confident like a broadsheet headline; metadata is tiny and precise like a exam serial number. Orange appears exactly when something can be done or is happening; lime appears when something is free, chosen, right or earned.

---

## 2. Design tokens

All global tokens live in `:root` in `app/globals.css` (lines 11–39). Use the variables rather than raw hex values in new global CSS.

### 2.1 Core palette (observed)

| Token | Hex / value | Role in the product | Typical places |
| --- | --- | --- | --- |
| `--paper` | `#f5f0e4` | Page canvas, primary background | `html`, `body`, `.reels`, hero, footer base |
| `--paper-2` | `#eee7d7` | Alternating section bands, inset surfaces | Homepage "two doors", Pathfinder/Sims band, feature rail background, tab-control tracks, active mobile tab |
| `--card-bg` | `#fffcf3` | Near-white warm card/slip face | `.card`, `.slip`, sheets, Music rows, inputs |
| `--ink` | `#201a11` | Warm near-black; text, outlines, ink chrome | Body text, `.line`, primary buttons, glass-ink nav, chat/ink cards |
| `--zest` | `#ff6320` | Hot citrus — primary action/highlight/live | `.btn-zest`, selection, progress bars, Mirror sliders, recap bars, orange radial glows, sticker accents |
| `--zest-deep` | `#e14f10` | Pressed/hover citrus; small text accent | Button hovers, mono kickers, link hover, `--accent-ink` |
| `--leaf` | `#c8f55b` | Lime sticker — free/success/selection | `chip-leaf`, `btn-leaf`, free-year chips, selected rows, "Account" nav button, music play button |
| `--leaf-deep` | `#a5d63c` | Pressed/hover lime | `btn-leaf:hover`, leaf accents |
| `--line` | `#201a11` | Outline colour | 1.5px card/slip borders, field borders, chips |
| `--muted` | `#6b6353` | Warm grey secondary text; AA on paper | Body subcopy, kickers, metadata, disabled/secondary labels |
| `--green` | `#1e9e4a` | Semantic correct / positive | `.opt-correct` border, stats, validation, success |
| `--red` | `#e5484d` | Semantic wrong / error | `.opt-wrong` border, error messages |
| `--hairline` | `rgba(32, 26, 17, 0.16)` | Faint divider | Row separators, metadata rules, tags, header hairlines |

Legacy aliases kept so older components restyle automatically: `--bg: var(--paper)`, `--bg-2: var(--paper-2)`, `--accent: var(--zest)`, `--accent-ink: var(--zest-deep)`.

### 2.2 Derived / utility values seen in source

| Value | Where used |
| --- | --- |
| `#fffdf7` | `.opt` answer option face (slightly brighter than card) |
| `#ffffff` | Opt hover, Music rows' readout card, some clean cards |
| `rgba(32,26,17,0.06 / 0.10 / 0.12 / 0.15 / 0.22 / 0.25)` | Hover wash, card/slip/sticker/button offset shadows, borders |
| `rgba(245,240,228,0.72)` + blur 18px | `.glass` light floating surfaces |
| `rgba(32,26,17,0.92)` + blur 14px | `.glass-ink` top nav and dark floating chrome |
| `rgba(245,240,228,0.85)` | Nav link text on ink chrome |
| `rgba(245,240,228,0.14)` | Nav/link hover wash on ink |
| `rgba(30,158,74,0.10)` | Correct-option background wash |
| `rgba(229,72,77,0.08)` | Wrong-option background wash |
| `rgba(32,26,17,0.45)` + blur 6px | Mobile More backdrop |
| `rgba(32,26,17,0.5)` | LiveDoc sheet overlay |
| `#0d0b08`, `#070605`, `#0b0907`, `rgba(10,8,6,0.97)` | Mirror portal and cinema-mode dark surfaces |
| `#fff2e9` with inset `var(--zest)` line | Selected subject row / progress emphasis |
| `rgba(111,191,152,0.26)` bg, `#2f7d5d` underline | Mirror anchor/claim marks |
| `#2f7d5d` / `#c4562c` | Mirror `is-right` / `is-wrong` states |

### 2.3 Colour usage rules (observed in aggregate)

1. **Ink owns structure.** Every major card, slip, sheet, field and section divider uses ink (`--line`) as a 1.5px outline. Do not replace with grey hairlines for primary objects.
2. **Paper owns the page.** Do not put large `#fff` panels directly on `#fff`; alternate `--paper` and `--paper-2` bands and use `--card-bg` for raised objects.
3. **Citrus earns attention.** Use `--zest` for the single most important action on a surface, for live/active data, and for small editorial accents. Never use it as body text on paper; use `--zest-deep` for small citrus text (kickers).
4. **Lime means positive/free/selected.** Use `--leaf` fills with ink text. Lime never needs a dark-mode variant because the product is light-first.
5. **Semantic colours are reserved.** `--green` / `--red` are for correctness and validation; avoid them as decorative brand colours.
6. **Muted text stays warm.** Secondary copy uses `--muted` (`#6b6353`), never pure grey.
7. **Selection is citrus.** `::selection { background: var(--zest); color: var(--ink); }` — a tiny but frequently seen brand moment.
8. **Dedicated scoped palettes exist** and should stay scoped: LiveDoc (`livedoc.css`) defines pink/blue/violet document tokens; Clubs Chat intentionally mimics WhatsApp greens/beiges; Mirror uses its own green/orange correctness pair; construct v3 uses cooler neutral tiles. Treat these as environments inside the larger system, not replacements for the global tokens.

### 2.4 Contrast & legibility notes

- `--ink` (`#201a11`) on `--paper` (`#f5f0e4`) and on `--card-bg` (`#fffcf3`) is very high contrast and safe for body/heading text.
- `--muted` (`#6b6353`) is explicitly documented in source as "AA on paper" and is reserved for secondary text. Under `prefers-contrast: more`, it is darkened to `#57503f`.
- Ink text on `--zest` and `--leaf` is the default pairing for accent fills. White text is not used on citrus or lime.
- Instrument Sans is the body face at 16.5px / 1.55, which keeps long prose comfortable on the warm canvas.

---

## 3. Typography

### 3.1 Font families (observed)

All three fonts are **self-hosted variable woff2** files loaded with `next/font/local` in `app/layout.tsx`, so the production build never waits on Google Fonts. `display: "swap"`.

| CSS variable | Family | Source file (weight range) | Role |
| --- | --- | --- | --- |
| `--font-display` (from `--font-bricolage`) | **Bricolage Grotesque** | `app/fonts/bricolage-grotesque.woff2` (200–800) | Headlines, big numbers, brand wordmark, card titles, sheet titles. Class `.display`: weight 800, line-height 1.04, letter-spacing −0.025em. |
| `--font-body` (from `--font-instrument`) | **Instrument Sans** | `app/fonts/instrument-sans.woff2` (400–700) | Default body at 16.5px / 1.55, buttons, labels, prose, chips, forms. |
| `--font-mono` (from `--font-spline`) | **Spline Sans Mono** | `app/fonts/spline-sans-mono.woff2` (300–700) | Registry kickers, serials, counters, micro-labels, metadata, timestamp pills, admin stats. Class `.mono`. |

Fallback stacks: display → `system-ui, sans-serif`; body → `system-ui, sans-serif`; mono → `ui-monospace, monospace`.

### 3.2 Base typographic settings (observed)

- `html`: smooth scroll; background `--paper`; `-webkit-text-size-adjust: 100%`.
- `body`: 16.5px, line-height 1.55, letter-spacing 0, antialiased, `text-rendering: optimizeLegibility`, `font-optical-sizing: auto`.
- Headings use `.display` (Bricolage 800, tight tracking). Custom sizes are applied per page with Tailwind arbitrary values, then tracked tighter on large sizes (`-0.035em` on several page heads).
- Mono kickers are typically **8.5–11px**, uppercase, with `letter-spacing: 0.06em–0.14em`. Examples:
  - Nav/hero slip label: 11px / `0.14em` muted.
  - `.feature-rail-kicker`: 9.5px / `0.14em`, `var(--zest-deep)`.
  - `.share2-kicker`: 10.5px / `0.14em`, `var(--zest-deep)`.
  - `.admin-kicker`: 9.5px, `var(--zest-deep)`.
  - Mobile-sheet header: 10.5px / `0.14em` muted.
  - Slip fields: 9.5px / `0.12em` labels, 13.5px semibold values.
- Inputs on mobile are forced to `font-size: 16px !important` under 640px to stop iOS zooming on focus.

### 3.3 Observed type scale (representative)

| Context | Size / treatment | Source |
| --- | --- | --- |
| Homepage H1 | 44px → 72px (`sm:`), `.display`, `mt-5` | `app/page.tsx` |
| Homepage section H2 | 34px → 44px (constructive section); 27px card titles | `app/page.tsx` |
| Hero body copy | 17px → 19px, relaxed leading, muted, max ~54ch | `app/page.tsx` |
| Standard index/lab H1 (Practice, Sims, Pathfinder, Search, Beat) | 34px → 44px, `.display` (Practice 40 → 52px) | components |
| Simple page H1 (Account, login, offline, gates) | 30–36px `.display` | components |
| Admin H1 / gate H1 | 36px → 48px / 30px | `AdminApp`, error states |
| Panel/modal H2 | ~22–26px `.display` | sheets, Mirror, LiveDoc |
| Body/subcopy | 13.5–15.5px, muted, line-height ~1.5–1.6 | throughout |
| Micro / meta | 11–13px; mono labels 8.5–11px uppercase | throughout |
| Big recap numbers | `.recap-big` in Bricolage display, line-height ~1 | `RecapApp` |
| Wrapped stats | 23px display numbers, 8.5px mono uppercase labels | `globals.css` `.wrapped-stats` |

### 3.4 Typographic voice rules

- **Headlines are short sentences with a full stop.** "Every JAMB question, connected." "Practise, then wander." "Surf, don't scroll." "Answers are built, not guessed." "Know your combination before it costs you a year." "Play the physics instead of watching it." "One link. Every passage and moment." "The page and the shot explain each other." "Forty-three recordings for deep work." "Two ways in. One full archive."
- **Kickers are labels, not sentences.** Uppercase mono, middle dot `·` separators, no full stop. e.g. `PAST GRAPH · THE FEATURE FILM`, `PAST GRAPH · STUDY SET`, `STUDY SETS · OWNER INBOX`.
- **Body copy is conversational but precise.** Second person, contractions, concrete nouns (question, column, paper, slip, timestamp, attempt), no corporate abstractions ("elevate your learning journey" is off-brand).
- **Numbers and data are mono.** Years, serials, counts, prices, stats, timestamps, units.
- **Tight headline tracking at large sizes**, never loose. Display line-height stays around 1.03–1.08.
- **Line length is constrained.** Subcopy blocks use `max-width: 54ch–68ch`; sheet copy ~58ch; page heads ~760–780px.
- **No all-caps body paragraphs.** Uppercase is reserved for mono labels and small buttons/chips where it already exists in source.

---

## 4. Layout, spacing, chrome & motion primitives

### 4.1 App shell

`app/layout.tsx` wraps every page in a single global shell:

```text
<html> → <body> → <AuthProvider>
  ├─ fixed top pill <nav> (centered, z-50)
  ├─ <main class="app-main"> {page} </main>
  ├─ <footer> (ink top rule, logo + copyright + flagged links)
  ├─ <RegisterSW />        (service-worker registration)
  ├─ <StudyAmbience />     (generated study score pill / sheet)
  ├─ <FeatureOffNotice />  (feature-flag off notice)
  ├─ <MobileNav />         (mobile tabs + More sheet)
  └─ </AuthProvider>
</body></html>
```

- `.app-main`: `padding-top: calc(64px + env(safe-area-inset-top))`; `min-height: calc(100dvh - 64px - env(safe-area-inset-top))`; `padding-bottom: 6rem` on mobile so content clears the bottom tab bar; `padding-bottom: 0` from 640px up.
- `body`: `overflow-x: clip`, `min-height: 100dvh`, background `--paper`.
- Global horizontal padding is done per section/page, not on `main`.

### 4.2 Page container widths & padding patterns (observed)

| Surface | Max width | Typical padding | Source |
| --- | --- | --- | --- |
| Homepage sections | `max-w-6xl` (≈1152px) | `px-5 sm:px-8`; hero `pt-14 pb-12 sm:pt-20 sm:pb-16`; content `py-14`/`py-16` | `app/page.tsx` |
| Floating nav | `max-w-[calc(100vw-16px)]`, content intrinsic | height 48px; `pl-4 pr-2.5` | `app/layout.tsx` |
| Footer inner | `max-w-5xl` (≈1024px) | `px-6 pt-10 pb-28 sm:pb-10` | `app/layout.tsx` |
| Feature rail | `max-w-[1120px]` | `34px 20px 38px` | `.feature-rail-inner` |
| Share composer (`/share`) | 1120px | `38px 24px 90px` | `.share-page` |
| Study sets (`/shares`, share2 composer/view/inbox) | 1160px | `30px 20px 96px` | `.share2-page, .share2-view` |
| Live Document | 1180px wrap | `16px 22px 64px` at ≥560px; responsive grid at ≥900/1020px | `.ld-wrap`, `.ld-page` |
| Mirror (`/mirror`) | 1240px | `38px 24px 90px` | Mirror page CSS |
| Music Room (`/music`) | 1040px | `26px 18px 96px` | `.music-room` |
| Admin (`/admin`) | 1180px | `42px 24px 90px` | `.admin-page` |
| Account | `max-w-2xl` (≈672px) | `px-6 py-14` / `py-16` for signed-out | `AccountView` |
| Login / Sign up | `max-w-md` (≈448px) centered | centered column | `LoginForm` |

Other shared wrappers use Tailwind defaults: `max-w-3xl`, `max-w-xl`, `max-w-md`, `max-w-6xl`, `max-w-5xl`.

### 4.3 Floating top navigation (observed)

Located in `app/layout.tsx` lines 64–90; link lists in `FlaggedNavLinks.tsx`.

- **Position:** fixed, horizontally centered (`left-1/2 -translate-x-1/2`), `z-50`, `top: calc(12px + env(safe-area-inset-top))`.
- **Shell:** `glass-ink` (`rgba(32,26,17,0.92)`, blur 14px, saturate 140%), fully rounded (`rounded-full`), 48px tall (`h-12`), `gap-1`, `pl-4 pr-2.5`, internal horizontal scroll with hidden scrollbar (`overflow-x-auto no-scrollbar`), max width `calc(100vw-16px)`.
- **Shadow:** inline `3px 4px 0 rgba(32,26,17,0.25)` — a hard offset "sticker" shadow even on the black pill.
- **Children, left to right:**
  1. Home link: 24px logo (legacy blue tile SVG, see §11) + "Past Graph" in 15px semibold tracking-tight using `--font-display`.
  2. `FlaggedNavLinks`: full set = **Practice, Feed, Videos, Articles, Music, Clubs, Literature, Sims, Pathfinder, Share, Study sets, Live Document** (each gated by a feature flag). On `<sm` only a small Music glyph link remains inside the pill; the rest are hidden to keep the pill a single row.
  3. Separator: 1px × 20px at 25% paper opacity, hidden on mobile.
  4. **Search** (`pill-link`, hidden `<sm`).
  5. **SoundToggle** (hidden `<sm`): text button "Sound on"/"Sound off", `aria-pressed={!muted}`, 13.5px, 5px×10px padding, 999px radius, cream 85% text, hover wash 14% cream.
  6. **Join free** (`HeaderJoinFree`): signed-out only, hidden while auth is unknown, hidden `<sm`.
  7. **Account**: always visible; lime pill (`var(--leaf)`, ink text, 1.5px ink border), `px-4 py-1.5`, 13.5px semibold, `ml-1`.
- **Nav links** (`.pill-link`): 13.5px, `5px 14px`, fully rounded, `rgba(245,240,228,0.85)`, nowrap; hover background `rgba(245,240,228,0.14)`.
- **Fallback for transparency:** under `prefers-reduced-transparency: reduce`, `.glass-ink` becomes solid `#201a11` with no blur.

### 4.4 Footer (observed)

- `margin-top: 5rem`; top border `1.5px solid var(--line)`.
- Inner `max-w-5xl mx-auto px-6 pt-10 pb-28 sm:pb-10`, flex column → row from `sm`, space-between, 13px muted.
- Left: 20px logo + `© {year} Past Graph. Questions are reconstructed for study.`
- Right: flagged footer links — **Premium, Music, Study sets, Clubs, Progress, Pathfinder**; then signed-out-only **Create account**; then **Account**. Links use `.link-muted` (ink text, hover `--zest-deep`).
- The extra bottom padding on mobile clears the fixed tab bar.

### 4.5 Spacing, radii, borders & shadows (observed)

- **Spacing rhythm:** 4px base via Tailwind; frequent gaps are `gap-2`/`gap-3` (8/12px), `gap-5` (20px), `gap-10 md:gap-14` (40/56px). Section vertical padding clusters around 56–64px (`py-14`, `py-16`), page shells 30–42px top and ~90px bottom.
- **Radii:** pills `980px`/`999px`/`rounded-full`; cards 16–20px; slips 18px; sheets 24px top corners on mobile, 22px all round on desktop; inputs/buttons in dense tools 12px; chat bubbles 12px; modal/media cards ~20px.
- **Borders:** global line system is **1.5px solid ink** (`var(--line)`) for cards, slips, inputs, nav pills and sheet frames. Hairlines are 1px at `--hairline` or dashed variants (`2px dashed rgba(32,26,17,0.35)` for `.tear`, `1.5px dashed` for sheet heads/music-row licence separators).
- **Hard offset shadow scale:**

| Context | Shadow |
| --- | --- |
| Standard card | `3px 4px 0 rgba(32,26,17,0.10)` |
| Flat card | none |
| Slip | `5px 6px 0 rgba(32,26,17,0.12)` |
| Sticker | `2px 3px 0 rgba(32,26,17,0.15)` |
| Nav | `3px 4px 0 rgba(32,26,17,0.25)` |
| Preview sheet on desktop | `6px 8px 0 rgba(32,26,17,0.2)` |
| Mobile bottom sheet | `0 -8px 40px rgba(32,26,17,0.28)` |
| Pricing Premium card | `5px 6px 0 rgba(32,26,17,0.18), 0 18px 50px rgba(255,99,32,0.16)` |
| LiveDoc buttons/cards | `2px 3px 0 rgba(32,26,17,0.22)` / `3px 4px 0 rgba(32,26,17,0.1)` |
| Dense tool cards / active plan | varied, e.g. `3px 4px 0` for active `.plan-option` |

- **Z-index (source values):** mobile tabs `45`, top nav `50`, reels `60`, cinema overlay `78`, mobile More backdrop `80`, cinema grid `82`, LiveDoc sheet `90`, preview backdrop `110`, Mirror portal backdrop `140`. Overlays always sit above nav and tabs.

### 4.6 Motion primitives (observed, global)

| Name / selector | Behaviour |
| --- | --- |
| `.pop` | 260ms `cubic-bezier(0.25,1,0.4,1)`; from opacity 0, scale 0.96, blur 3px → settled. Used for materialising cards/menus. |
| `.rise` | 300ms same curve; translateY(6px) → 0 with fade. Bottom sheets (More sheet uses 260ms). |
| `.pill-arrive` | 340ms overshoot `cubic-bezier(0.3,1.35,0.5,1)`; translateY(10px) scale(0.94) → 0/1. For the docked timestamp pill. |
| `.surface-enter` | `@starting-style`: opacity 0, scale 0.98, blur 4px; native entry transition. |
| `.pulse-dot` | 1.6s ease-in-out infinite; scales to 1.35 and fades to 0.65. Live/active indicators. |
| Button press | `.btn:active { transform: scale(0.965) }`, 140ms `cubic-bezier(0.22,1,0.36,1)`. |
| Option press | `.opt:active { transform: scale(0.985); border-color: ink }`. |
| Nav/menu press | Mobile tab `scale(0.94)`; close button `scale(0.94)`; chips `scale(0.98)`. |
| Card hover | Homepage doors `hover:-translate-y-0.5`; LiveDoc doc cards lift `-1px,-1px` and grow offset shadow. |
| Mirror portal | `mirror-portal-in` 220ms ease: scale 0.96 translateY(8px) → normal. |
| Reduced motion | Global rule under `prefers-reduced-motion: reduce` kills animation/transition durations to 0.01ms, removes `.pop/.rise/.pill-arrive/.pulse-dot`, turns smooth scroll off; reels switch to proximity snap. |

Per-surface motion (watcher thread, video deck, construct, LiveDoc sheets, etc.) is described in §6 and §7.

---

## 5. Core components

These are the reusable global primitives in `app/globals.css`. Scoped systems (Clubs, LiveDoc, Literature) have their own variants and are described under their surfaces in §6.

### 5.1 Buttons (`.btn`)

- **Shape:** pill, `border-radius: 980px`; padding `11px 24px`; 15px semibold-ish (weight 550); 1.5px transparent border; inline-flex with 8px gap; min-height 44px on mobile.
- **Motion:** presses to `scale(0.965)` in 140ms `cubic-bezier(0.22,1,0.36,1)` on touch-down; disabled/aria-disabled fades to 0.4 and disables pointer events.
- **Variants:**
  - `.btn-primary` — ink fill, paper text; hover `#33291b`. Primary CTA (e.g. "Start practising free", "Sign in", "Create account").
  - `.btn-zest` — citrus fill, ink text; hover `--zest-deep`. High-energy/live action.
  - `.btn-secondary` — transparent with 1.5px ink outline; hover 6% ink wash. Secondary CTA, Google sign-in.
  - `.btn-leaf` — lime fill, ink text, ink outline; hover `--leaf-deep`. Free/unlocked/positive action.
  - `.btn-link` — text-only, underlined with 1.5px citrus underline offset 3px; hover underline turns ink. Inline navigation ("Walk the graph feed →").
- **Usage:** buttons carry verb-first labels ("Start practising free", "Watch a timestamped explainer", "Try a constructive question"). Large hero CTAs bump to 16px with `px-7 py-3.5`.

### 5.2 Cards (`.card`, `.card-flat`)

- `.card`: warm card face `--card-bg`, 1.5px ink outline, 20px radius, hard shadow `3px 4px 0 rgba(32,26,17,0.10)`.
- `.card-flat`: same face/outline at 16px radius, no shadow.
- Cards often carry `.p-6`/`.p-7`, optional hover lift (`hover:-translate-y-0.5`), a chip at top-left, `.display` title 27px, muted 15px body, bold link-like footer line.
- Used by homepage "two doors", Pathfinder/Sims promo, Watch side panel, forms, pricing, account, admin, share/replies, LiveDoc cards (scoped variant).
- **Do not** add large blurred drop shadows to `.card`; if depth is needed, increase the hard offset by 1–2px on hover or use the named exceptions (Premium pricing card, sheets, cinema).

### 5.3 The exam slip (`.slip`) — signature object

- Face `--card-bg`, 1.5px ink outline, 18px radius, hard shadow `5px 6px 0 rgba(32,26,17,0.12)`, `position: relative`.
- **Perforation:** `::before` strip on the left edge — `inset: 10px auto 10px -5px; width: 9px`, radial-gradient punched holes repeating every 14px, hole colour `--paper` (so the page background appears to show through). Because of this, slips should sit on `--paper` or give the strip enough padding (`pl-7`/`pl-8`).
- **Tear line:** `<hr class="tear" />` — 2px dashed rule at 35% ink, margin 14px 0.
- **Barcode:** `.barcode` — 34px tall CSS repeating-linear-gradient of alternating ink bars of irregular width; no image asset. Marked `role="img"` with an accessible label where used.
- **Content pattern (homepage hero):**
  - Mono overline "PAST GRAPH — UTME REGISTRY" (11px, 0.14em, muted).
  - Mono serial `NO 2025-0748-014` (15px semibold).
  - Ink sticker "FREE ENTRY" rotated 6° at top-right.
  - Barcode strip.
  - 3-column field grid: `SUBJECT / Physics`, `YEAR / 2025`, `Q No. / 14`, `PAPER / Objective`, `KEYS / A–d + N/P`, `STATUS / Unlocked` (labels 9.5px mono 0.12em muted; values 13.5px mono semibold).
  - Tear line, then mono footer note: "Keep this slip. The archive remembers every question you meet."
  - A citrus sticker "No. 014 ✓" overlaps the bottom-right corner, rotated 8°.
- Also used for offline page (padded `p-8 pl-9`), constructive question demo, slip-like panels inside LiveDoc and share flows.

### 5.4 Stickers (`.sticker`)

- Rotated pill: inline-flex, gap 6px, padding `7px 15px`, 999px radius, 1.5px ink border, 14px weight 650, ink text, lime fill, `rotate(-3deg)`, shadow `2px 3px 0 rgba(32,26,17,0.15)`.
- `.sticker-zest`: citrus fill, `rotate(2.5deg)`.
- `.sticker-ink`: ink fill, paper text, `rotate(-2deg)`.
- Used as playful, sparse highlights: hero "26 years back" (lime), "Through 2025" (citrus), "FREE ENTRY" (ink); feature rail "LATEST · …" / featured labels; corners of slips. Treat them as garnish: 1–3 per viewport, never for critical controls or long text.

### 5.5 Chips (`.chip`)

- Info pill: inline-flex, 5px gap, 12.5px, weight 600, `4px 12px`, 999px/980px radius, 1.5px ink border, card face, ink text; default `cursor: default` unless button/link.
- Variants: `.chip-soft` (paper-2 fill, 35% ink border — meta chips "Start with a question"), `.chip-leaf` (lime — "Pathfinder", "Sims lab", "Included with Premium"), `.chip-zest` (citrus fill and border — status/attention).
- Chips encode real state (kind, year, plan, count, "Included with Premium"), not decoration. Sizes shrink on video/article indexes with `!py-1 !px-3 text-[11.5px]`.

### 5.6 Links, labels & helpers

- `.link-muted`: ink text; hover turns `--zest-deep`. Used in footer and text links.
- `.display`, `.mono`, `.muted` utility classes.
- `::selection`: citrus background, ink text.
- `.no-scrollbar`: hides scrollbars while keeping scroll on horizontal rails and pills.
- `.scroll-fade`: bottom mask fading last 12% (used for scrollable content under chrome).
- `hr.tear` for dashed tear lines.

### 5.7 Answer options and quiz states (`.opt`)

- Face `#fffdf7`, 1.5px border at 30% ink, subtle bottom `0 1px 0` shadow, 120ms transform/border/background transitions.
- Hover: border becomes full ink, face pure white. Active: `scale(0.985)`.
- `.opt-correct`: green border `--green`, 10% green wash.
- `.opt-wrong`: red border `--red`, 8% red wash.
- `.opt-dim`: 0.78 opacity.
- Mobile: `min-height: 56px` under 640px (global rule sets `.opt` 52px minimum, with this later override), generous tap targets.
- Opt states always pair colour with icons/text/explanation in components (e.g. step-move reasons, quiz popups), not colour alone.

### 5.8 Form fields (observed patterns)

- Auth / standard forms: labels 13px muted in a `grid gap-1.5`; inputs are pill-ish (`rounded-full px-4 py-3`, 16px text), 1.5px ink border, card face, ink text. Focus is handled by the global `:focus-visible` outline (2.5px ink, 2px offset, 8px radius).
- On mobile all inputs/selects/textareas are forced to 16px minimum to avoid iOS zoom.
- Dedicated tools use their own scoped field classes: `.share-field` (paper inputs in Share composer), `.ld-field` (LiveDoc), `.admin-field`, etc., usually 12–16px radius with 1.5px ink borders.
- Error messaging pattern (LoginForm): rounded-2xl box, red text, 1.5px red border at 50%, 6% red wash, 13.5px copy; placed directly under the form.
- Dashed divider with centered mono label: "or with email and password" between Google and password fields.

### 5.9 Segmented controls & tabs (observed patterns)

Several related but not fully unified implementations exist; match the nearest surface:

- **Pill tab control on paper** (LoginForm): 2-column grid in `--paper-2` track, `rounded-full p-1`, 1.5px ink border; active tab ink fill + paper text; inactive muted text; 13.5px semibold; `role="tablist"`/`role="tab"` with `aria-selected`.
- **`.share2-tabs` / `.share2-tab`** (Share v2): inline pill tray on paper-2, 1.5px ink border, 4px padding, 5px gap; active tab ink fill, 13px weight 650; `aria-selected`.
- **`.progress-tab` / `.recap` pills / admin tabs**: compact pill buttons with ink active state and paper text.
- **Dark rail tabs** (e.g. `.rights` achievements): ink track with active accent fill.
- **`.film-room-tabs`** (watch extras): dark segmented controls with active state.

Rule for new UI: a **pill tray on paper-2 with ink active fill** is the default; on ink/dark surfaces use translucent cream borders with lime/citrus active state.

### 5.10 Rails, progress & data marks

- **Homepage year rail:** wrapping flex of mono 12px semibold pills, `px-3 py-1.5`, rounded-full, 1.5px ink border. Lime fill for 2021–2025 (free); transparent with ink border for 2000–2020 (paid archive). A matching lime dot legend explains the state in muted 13.5px copy.
- **Reel rail / feed rail:** vertical right-hand dots/rail; `.reel-dot` 20px hit area with an inner 8px pill (inset 6px) outlined at 45% ink; active gets citrus fill and `scaleY(1.6)`. On the dark feed, use the right-handed `.feed-rail` with `.feed-pill` / `.feed-pill-leaf` / `.feed-pill-soft` variants.
- **Progress bars:** thin rounded tracks; homepage constructive demo uses 8px track in paper-2 with 25% ink border and citrus fill. Recap subject bars use lime fill, switching to citrus when low (`data-low="1"`). Construct uses `.segs`/`.seg`: 4px tall segments, ink-dark track, lime for completed, citrus for current.
- **Sparklines:** `.progress-spark` 96×26px, stroke lime-deep; selected/active subject switches to citrus.
- **Badges:** `.admin-badge` pills (ink for admin, pale green for premium/full access, paper-2 for free); recap badges pale green `is-strong` (`#dff2e2` / `#14532d`) and pale red `is-weak` (`#fdecec` / `#7a1f1f`); delta chips pale green/red.

### 5.11 Sheets, modals & overlays (shared pattern)

- **Mobile bottom sheet** (`preview-sheet`, `mobile-more-sheet`, LiveDoc `.ld-sheet`):
  - Backdrop: fixed inset 0, ink at 45–50% with `backdrop-filter: blur(6–7px)` (varies), flex aligned to bottom.
  - Sheet: full width, card face, 1.5px ink border, no bottom border, `border-radius: 24px 24px 0 0`, drop shadow upward (`0 -8px 40px rgba(32,26,17,0.28)`), safe-area bottom padding, `animation: rise 260ms`.
  - Grip: 38×4px pill at 22% ink, 8px top margin; hidden on desktop.
  - Header: close button 44×44px round ink-outlined paper-2 button, hover `#e6ddc9`, active scale 0.94; dashed bottom border on preview heads.
- **Desktop modal** (preview sheet ≥640px): centered with 24px backdrop padding, max-width 720px, max-height 86vh, 22px radius, full border, hard shadow `6px 8px 0 rgba(32,26,17,0.2)`.
- **Special overlays:**
  - Mirror portal: dark modal, 860px max, 20px radius, `#0d0b08` face, 21:9 media header, soft dark shadow, scale/fade entrance.
  - Cinema mode: fullscreen near-black `#0b0907`; page content is CSS-rotated 90° for landscape video on a portrait phone (see §6.6).
  - Feature rail player: backdrop + player modal, dark/cinema feel.
- **Escape/scroll:** interactive sheets and modals close on Escape, lock body scroll (`overflow: hidden`) where implemented (MobileNav, LiveDoc sheet, preview, etc.) and use `role="dialog" aria-modal="true"` with labels.

### 5.12 Logo & icons (observed)

- `components/Logo.tsx`: 32×32 viewBox SVG — a rounded square `rx=8` filled **`#0071e3`** (legacy iOS blue) with a white three-point curve rising left→right (nodes at (7,23), (17,14), (25,9)), white stroke 2.4px and three 2.4px white dots. Represents a graph/path through points.
- In the top nav: 24px logo + "Past Graph" display wordmark. Footer: 20px logo. Offline page: 40px centered.
- **Inconsistency:** the blue `#0071e3` mark predates the paper/ink/citrus system and is the only cool saturated blue in global chrome. For new work, reuse the existing Logo component; for a proposed refresh see §11 and §12.
- **Iconography:** the product is mostly typographic; icons in navigation are sparse glyphs (`✎` Practice, `≋` Feed, `▶` Videos, `¶` Articles, `⋯` More; music note glyph for mobile music). Video play controls use filled play triangles/rounded play pills; close buttons use `✕`. There is no global icon-font system; avoid introducing a mismatched icon library without auditing.

### 5.13 Scrollbars & chrome details

- Horizontal pill strips use hidden scrollbars and `touch-action: manipulation`.
- Global tap highlight is transparent on interactive controls.
- `theme-color` for browser UI is `#f5f0e4` (paper), so mobile browser chrome blends with the canvas.
- PWA manifest and icons exist (`public/manifest.webmanifest`, `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`). The icons inherit the legacy blue logo tile (see §11). An offline page (`app/offline/page.tsx`) shows the logo inside a slip: "You're offline" + "The questions live in the registry, and the registry needs a connection right now. Pages you already opened keep working."

---

## 6. Surface-by-surface specification

Each entry gives the route/component, visual composition, key copy (verbatim where confirmed), and design notes. Copy is quoted in " " or `code`; the em-dash/arrow glyphs follow the source where practical.

### 6.1 Homepage — `/` (`app/page.tsx`)

**Order of sections:** Hero with exam slip → Year rail → Feature rail → "Two doors in" → Constructive questions → Pathfinder + Sims band. The page is a marketing/onboarding surface; it never shows a generic dashboard.

1. **Hero** — `max-w-6xl px-5 sm:px-8 pt-14 pb-12 sm:pt-20 sm:pb-16`; 2-column grid `[1.08fr 0.92fr]` on `md`, `gap-10 md:gap-14`, vertically centered.
   - Left: two stickers side by side — lime "26 years back", citrus "Through 2025"; H1 `.display` 44px → 72px: **"Every JAMB question, connected."**; muted 17/19px paragraph: "Answer one UTME question and its live column follows: videos, sims and articles threaded to the exact topic you're touching. Like the exam itself — full screen, one thing at a time."; CTA row: ink primary "Start practising free" (16px, `px-7 py-3.5`) + outlined secondary "Watch a timestamped explainer".
   - Right: the signature exam slip (see §5.3) with "FREE ENTRY" ink sticker, serial, barcode, six fields, tear line, corner "No. 014 ✓" citrus sticker rotated 8°.
2. **Year rail** — directly below hero, `mt-14`: 26 mono pills 2000–2025; 2021–2025 lime/free, 2000–2020 outlined/paid; legend line: "Lime years are free to practice now. The outlined archive (2000–2020) starts at ₦1,500 for a three-month term." The rails are real data, not decorative dots.
3. **Feature rail** — full-bleed paper-2 band with ink rules top/bottom and a soft citrus glow at the top-left; see §6.2.
4. **Two doors in** — paper-2 band, 2-column card grid, `py-14`. Left card chip `chip-soft` "Start with a question", H2 "Practise, then wander.", copy "Each question keeps a live column of videos, sims and articles in step with its topic. One button returns you to the exact question you left.", footer "Open the stream". Right card chip "Start with a video", H2 "Surf, don't scroll.", copy "Reach a timestamp and a pill docks below the player. Tap it: the related moment opens in a popup over the player — centered on desktop, a bottom sheet on a phone.", footer "Browse the index". Both cards lift 2px on hover.
5. **Constructive questions** — paper section, 2-column `[1.05fr 0.95fr]`. Left: H2 "Answers are built, not guessed.", paragraph "Where it helps, a question unfolds as steps: the equation assembling, the bridge rebuilding, the world reacting to your last move. You tap the next meaningful step with your own intuition ahead of it.", secondary button "Try a constructive question" + link button "Walk the graph feed →". Right: a `.slip` preview: pulsing citrus dot + mono "STEP 3 OF 5"; title "Resolve the launch velocity"; KaTeX prose "A ball leaves the ground at 40 m/s, 45°. Split it first: vertical $v_y = v\sin\theta$."; large equation "$v_y = 40 \times 0.707 = 28.3\,\text{m/s}$"; 8px progress track 60% citrus.
6. **Pathfinder + Sims** — paper-2 band with ink top border, 2-column cards. Left: `chip-leaf` "Pathfinder", H2 "Know your combination before it costs you a year.", copy "Search a career or course and Pathfinder returns the UTME subject trio, the O'level caveat and the traps — grounded in the brochure, not vibes." Right: `chip-leaf` "Sims lab", H2 "Play the physics instead of watching it.", copy "Projectile motion, waves, Ohm's law — live canvases that re-plot the instant a slider moves. They open beside questions and videos."

**Design notes:** lots of warm negative space, two alternating paper bands; every section has a clear next action. No hero stock photography or video background; the "artifact" is the slip.

### 6.2 Feature rail & walkthrough player (`components/FeatureRail.tsx`)

- **Rail band:** `.feature-rail` — top/bottom `1.5px solid var(--line)`, background = radial citrus glow `600px 240px at 12% -10%, rgba(255,99,32,0.13)` over `--paper-2`; inner max-width 1120px, padding `34px 20px 38px`.
- **Header:** left kicker mono 9.5px/0.14em citrus-deep "PAST GRAPH · THE FEATURE FILM"; H2 `.display` 30px → 40px "See the graph move."; sub "A short walkthrough of the newest surface — then the archive, sideways." Right: count pill/meta "{n} walkthrough(s)".
- **Latest hero:** a large clickable card/button with thumbnail media, centred circular citrus/lime play mark, a sticker-like tag "LATEST · {feature label}", and copy stack: date kicker → title → description → CTA "Play the walkthrough →".
- **Archive:** label `THE ARCHIVE · SCROLL SIDEWAYS`; horizontal rail of feature cards (thumbnail + small play mark, title, `featureLabel · date`).
- **Empty state (observed, important for video plan):** if no feature videos exist, it never fakes a thumbnail. A slate shows big `01`, play glyph, "THE FIRST WALKTHROUGH LANDS HERE"; copy title "A real video will sit in this frame.", text "Each release gets a short walkthrough: the new surface, one honest example, and the first thing worth trying. Until then, walk the product yourself — the rail will not fake a thumbnail.", buttons "Walk the product →" and "Watch the explainers", plus ghost slots "02 · next feature", "03 · next feature", "04 · next feature".
- **Player modal:** opens in-place when a feature is chosen; dark backdrop/player; head has mono feature label, title; embedded video frame; description; close control. (Exact player shell is in `FeatureRail.tsx` `Player` component.)

### 6.3 Authentication, account & Join flow

**`/login` and `/signup`** (`app/login/page.tsx`, `app/signup/page.tsx`, `components/LoginForm.tsx`; `/login?mode=up` opens the Create-account tab):

- Layout: `max-w-md mx-auto px-6 py-16`, left-aligned content.
- H1 `.display` 38px: "Create account" (signup tab) / "Sign in" (sign-in tab).
- Subcopy 15px muted: signup — "Start free. Your attempts and premium status follow you across devices."; sign-in — "Your attempts and premium status follow you across devices."
- **Pill tab control** (`mt-6`, 2 equal columns, paper-2 track, rounded-full, 1px gap, `p-1`, 1.5px ink border, `role=tablist`, aria-label "Account mode"): tabs "Sign in" and "Create account"; active = ink fill + paper text; inactive = muted text, 13.5px semibold.
- **Google button:** full-width `.btn btn-secondary mt-4`, 17px official multicolour Google "G" SVG, label "Continue with Google" → "Opening Google…" while busy, `aria-busy`.
- **Divider:** dashed rules either side of mono 12px muted "or with email and password".
- **Form:** labels 13px muted ("Email", "Password") with 6px gap; pill inputs `rounded-full px-4 py-3` 16px text, 1.5px ink border, paper-card face, placeholder "you@example.com" / "At least 6 characters" (signup) or "Your password" (sign-in). Submit button `.btn btn-primary mt-1`, full width by grid; label "Create account"/"Sign in", busy "One moment…".
- **Mode-switch text links:** "Have an account? Sign in" / "New here? Create an account" (`.link-muted`, 13.5px).
- **Error box:** rounded-2xl, red text/border/wash; messages are plain-language and actionable, e.g. "That email and password don't match an account. Check them or create an account."; "An account with this email already exists. Sign in with your password instead."; "Too many sign-up attempts from this connection. Wait a few minutes, then try again."; expired callback "That sign-in link expired or was opened in a different browser. Try again."
- **Footer note** (12.5px muted): "Create an account with email and password and you're signed in right away — no email code. Google sign-in uses your Google account."
- **Current product rule:** email+password signup creates a confirmed account and signs in immediately; there is no email-code/confirmation screen. Errors use `sfx("wrong")`; successful completion plays `sfx("complete")` and does a full load to `/account`.

**`/account`** (`components/AccountView.tsx`):

- Loading: centered "Loading…" in muted 14px.
- Signed out: `max-w-2xl px-6 py-16`; H1 `.display` 36px "Account"; muted 15px "Sign in to keep your attempts and unlock the archive."; buttons "Sign in" (primary) + "Create account" (secondary).
- Signed in: `px-6 py-14`; H1 "Account"; email in muted 14px under it. Main plan `.card p-6`: "Plan" label, value "Admin — Premium" / "Premium" / "Free"; "Active until {date}" for premium; admin note "Full archive access through the admin allowlist."; upgrade CTA "Get Premium — from ₦1,500" (primary) for non-premium. Includes stats (attempts/correct/accuracy), a **Monthly Wrapped** `.card.wrapped-card` (with `.is-fresh` citrus radial + "JUST CLOSED" ribbon when fresh; stats grid of display numbers over mono uppercase labels; empty state when no wrapped), account navigation cards to Progress/Recap/Admin when allowed, and a sign-out action that clears the local session (with 4s timeout fallback).
- Auth-aware chrome: header "Join free" and footer "Create account" only appear when signed out; they stay hidden while auth is unknown so signed-in users never see a flash of join CTAs. "Account" lime button is always present. Signed-in users go straight to `/account` after Google OAuth callback or email signup.

**Auth mismatch note:** the auth pages use the same paper/ink/pill language as the rest of the product; the Google glyph is the only multicolour brand mark. There is no separate "auth illustration".

### 6.4 Practice, question stream, constructive questions, stage & mock

**Routes/components:** `/practice` (`PracticeApp.tsx`), `/steps` → `/feed` redirect/step feed, `StepScene`, `Stage3D`, construct/step components, `lib/step-moves.ts`.

- **Index / mode picker (`/practice`):** max-width content with H1 `.display` 40px → 52px "Practice"; year/subject chips and cards in the global paper/ink style; empty/unavailable states use `.display` 22–26px messages such as "The paper bank didn't answer.", "{Subject} has no checked questions for {year} yet.", "The mock didn't open.", "The pool didn't load.", "This one is in the archive", "{year} is in the archive."
- **Question stream (reels):** full-viewport fixed layer (`.reels`, z-60, paper background), native vertical scroll-snap (`scroll-snap-type: y mandatory`, `scroll-snap-stop: always`), each `.reel-section` exactly 100dvh with padding `76px 14px calc(86px + safe-area)` leaving room for the floating nav above and tab bar below. Content column max-width 620px; tall content scrolls **inside** the slide. Top centre chip row (`.reel-chip-top`) shows state/subject; right-hand vertical dot rail (`.reel-dot`) shows position, active dot citrus and stretched. On mobile the top row spans left/right with compact 11–12px chips/buttons.
- **Options:** `.opt` answer cards (see §5.7) with correct/wrong states and explanations; KaTeX math via `.qtext .katex`.
- **Constructive questions:** the question becomes a stepwise "build the answer" experience rather than a guess. Signature elements: the terminal/coach text above, the visual world/stage below or beside, a step transcript (selected path), three move tiles per step, a sticky slip, segmented progress (`.segs` / `.seg`: ink-dark track, lime done, citrus current), and a rubber-stamp result mark. Copy from homepage: "Answers are built, not guessed." / "Where it helps, a question unfolds as steps: the equation assembling, the bridge rebuilding, the world reacting to your last move. You tap the next meaningful step with your own intuition ahead of it." Step transitions have explicit reasons; wrong moves stay visible rather than vanishing.
- **Stage / 3D:** `.stage` uses a HUD-over-world layout (the world fills the frame; HUD controls sit on top, not in stacked boxes). Palette is warm paper/ink with citrus/lime status accents. Physics/sims canvases are responsive.
- **Construct v3** (ported from the "Multi-step feed" design reference): three tiles per step, sticky slips, coach line, segments, cells; "the mock's exact values; the app's paper palette" — but its tiles lean to cooler neutral surfaces than the core paper, one of the documented inconsistencies (§11).
- **Mock:** bottom panel with subject blocks and live `n/30` + `/400` running total, paper/ink chrome with citrus/lime progress.
- **Annotations:** token-tray blanks — tap a token, then tap its slot; drag is supported as a desktop garnish.
- **Construct theme note:** the "construct terminal" uses the mono face and a dark/ink surface for the coach/transcript, while the stage and tiles sit in the paper world. Keep this above/below contrast: **terminal above, world below**.

### 6.5 Feed, Steps & dark rails

**Route:** `/feed` (legacy `/steps` feeds it), `components/FeedApp.tsx`, plus `lib` data.

- **Full-screen vertical feed on ink.** Each slide fills the viewport; the page chrome is dark here (unlike the cream page canvas). Items are question slides, clip/section video slides (`.clip-chip`), and a **video deck** (`.vdeck`):
  - `.vdeck` — video-as-surface, not a link list. Background dark; header with eyebrow/count; horizontally scrollable rail of video cards; the active card sits in the middle with a larger/elevated frame and autoplays (or poster until interaction); inactive cards dim/desaturate (`filter: saturate(0.82) brightness(0.68)`), play badge + topic/label overlay, active play button, prev/next arrows, progress dots (`.vdeck-dot[data-on="1"]` widened 20px lime), chapter chips with timestamp + label, "full" link, subcopy, footer hint.
  - **Right-handed action rail** (`.feed-rail`): vertical stack of round/pill action buttons on the right at desktop, with `.feed-pill` dark translucent, `.feed-pill-leaf` lime, `.feed-pill-soft` cream 14% fill with 30% border at 10–12px. On phone the rail becomes a horizontal action band under the card.
  - **Caption row:** title/copy underneath the card, with thread/“open” affordances.
  - **Clip chips:** dark translucent pill buttons over video sections showing mono timestamp + label; hover 12% cream wash, active press 0.98.
  - **Step context (from `/steps` history):** the steps shell uses `.steps-shell`, `.steps-top`, `.steps-bar`, `.steps-wrap-*`; it is responsive down to 560px with compact dots/bars. On <=820px the grid collapses and main takes priority. The route `/steps` now redirects/feeds `/feed`.
- **Typography on ink:** cream text `rgba(245,240,228,…)`, lime for active/positive, citrus for current/hot, monospaced timestamps/counters.
- **Design notes:** feed slides should feel like a reel built for study: one item at a time, huge tap targets (min 44px), right-thumb actions on phones, no page scroll behind the slide.

### 6.6 Videos, Watch, Watcher & Cinema

**Routes/components:** `/videos` (`VideosIndex.tsx`), `/watch/[id]` (`WatchApp`/watcher components), `/articles` (`ArticlesIndex.tsx`), individual article pages.

**Videos index (`/videos`):**

- Page heading from the shared index pattern (display H1, muted subcopy); count chip "{n} video(s)" and, when locked, a `chip-leaf` "Included with Premium" (with a small lock glyph). A search card (`card p-4 sm:p-5 mt-6`) with placeholder "Search title, channel or topic"; subject/topic filter pills in paper/ink; result cards with thumbnails, duration/featured markers.
- Empty/seed states: "No video matches this cut" + "Try another subject, topic or search term." If catalog is empty: card asks owner to run `supabase/seed.sql` to load the researched catalog.
- Locked cards are still previewed; premium lock chip appears on the card (e.g. small "Premium" chip).

**Articles index (`/articles`):**

- Same index language: count chip "{n} piece(s)" / "Included with Premium" when locked; editorial cards with subject/topic chips, reading time/kind metadata, premium chip on locked rows. Warm paper cards and ink outlines; no magazine-style photo hero grid.

**Watch page / The Watcher:**

- Single-column study environment at every width: a full-frame video with related moments opening in a popup over it. There is no split pane, divider or companion column.
- **Video shell:** `.video-shell` dark/ink border container with rounded frame, `.video-frame` 16:9; fullscreen support keeps overlays/safe areas; custom controls overlay. During native fullscreen the timestamp sheet and popup portal into the player shell (`OverlayLayer`) so they remain visible.
- **Docked timestamp pill:** appears **below** the player (never over YouTube controls): `.pill-arrive` with mono timestamp + label; tapping it opens the matching moment/related content.
- **Timestamp navigation:** `.watch-ts-nav` holds a clock-icon `.watch-ts-all` button (opens the upright `.watch-ts-sheet` listing every timestamp) and previous/next buttons that step and wrap through annotations, opening each popup immediately. Clicking a row seeks the player and opens `.watch-pop` right away. `.watch-pop` is a centered modal on desktop and a bottom sheet on mobile; the sheet/popup are rendered outside the rotated stage and use z-128/132 backdrops.
- **The note pill / overlay:** timestamped note overlays the video (`.watch-overlay` lets pointer events only on its children). Notes are attached to moments; the overlay must stay inside safe areas on a rotated phone.
- **Retrieval popups:** the video quizzes the viewer on its own past. A popup card rides the **top** of the player (the note pill owns the bottom); a wrong answer offers a jump back to the section's timestamp.
- **Return thread:** when a quiz sends the viewer back, a visible elastic line connects "where I am now" to "where I was"; when the returned-to section finishes playing, the thread pulls the viewer back home.
- **Tools row:** secondary actions under the player in small pills using `.watch-tools` / `.watch-tool` (ink bordered, active citrus fill), including Cinema and Full screen.

**Cinema mode (phone landscape without rotating the OS):**

- Web-controlled landscape: `.cinema-live::before` fixed near-black `rgba(10,8,6,0.97)` backdrop at z-78; `[data-cinema="left"|"right"] .watch-grid` is fixed at z-82, sized `calc(100dvh - 20px)` wide × `calc(100dvw - 20px)` tall (or full `100dvw/100dvh` in wide mode), rotated 90° around its centre with `background: #0b0907`, 16px radius, 10px padding/gap. Hides `.watch-page-head` and `.watch-extras`.
- Always one full-frame video — the old timed prompt, 60/40 split, divider and companion modes are gone. The page rotates its content with CSS only — no Screen Orientation API, no OS lock, no accessibility setting.
- `.cinema-controls` is a dark floating bar with 1px cream-at-22% borders, timestamp prev/next + clock-sheet buttons, an optional Flip button (portrait/rotated only) and Back. Controls and overlays stay upright relative to the viewport.

**Feature video slide components:** dark translucent `clip-chip`; all overlays respect `env(safe-area-inset-*)`.

### 6.7 Music Room — `/music` (`components/MusicRoom.tsx`, `lib/ambience`)

- **Status:** 43 local MP3 recordings — **30 solo classical piano** tracks in `public/music/classical/` and **13 slow jazz lead-sheet backings** in `public/music/jazz/` (credits in `public/music/CREDITS-jazz.txt`); nothing streams from a third party and nothing plays until the user presses Play. `app/api/ambience`/lib handles playback state and cross-page persistence.
- **Layout:** `.music-room { max-width: 1040px; margin: 0 auto; padding: 26px 18px 96px; }`.
- **Head:** mono kicker "THE MUSIC ROOM"; H1 `.display` "Forty-three recordings for deep work."; sub: "Local MP3 playback only: 30 solo classical piano recordings and 13 slow jazz lead-sheet backings. Nothing streams from a third party, and playback starts only when you press play."; badges (paper/ink pills): "43 recordings", "30 classical", "13 jazz".
- **Now-playing card (`.music-now.card`):** **ink face** (dark card), 18px radius, light text, roomy horizontal layout: left copy with kicker "PLAYING NOW"/"SELECTED", `.display` track title, meta "composer · work · year · mm:ss", tags/chips (`chip-soft` category/mood, `.music-loop` "Local MP3 · loops"); right controls with a large lime **`.music-play`** pill button (Play/Pause), volume control, prev/next or loop controls, and a pause/play state indicator. Decorative glow/waveform accents stay subtle.
- **Filters:** category tabs (All / Classical / Jazz) and mood pills (All moods / Focus / Flow / Classical / Jazz) plus a search field; pill buttons turn **lime when pressed** (`aria-pressed`/active), paper otherwise; search input paper card with ink border; result count (e.g. "Showing X of 43").
- **Track list:** grouped by category (`ambienceCategories`), each group a paper list; each row `.music-row` with `var(--card-bg)`, hairline border, 12px radius; row shows index/track number, title, composer/work/meta in muted mono, duration right-aligned, play state. Current/selected row: **ink border + `inset 5px 0 0 var(--leaf)`** left lime bar. `.music-row-licence` sits under rows with a dashed top border and tiny muted licence/source note. Rows are keyboard/tap friendly; pressing play starts local audio; the same track/volume persists across pages via the ambience store.
- **Closed/off state** (feature flag `ambience=false`, `MusicRoom`): kicker "THE MUSIC ROOM", H1 "The room is closed.", sub "The owner has switched the Music Room off. Your selected track and volume are still remembered on this device; nothing was deleted." Plus `.music-off` card: "Music is switched off for now." / "The rest of the graph is still open. A quiet room is a setting, not a subject." / primary button "Back to practice →".
- **No-JS notice:** `.card` "The Music Room plays local MP3 files. All 43 tracks are listed below; nothing loads or autoplays until you press play."
- **Inconsistency:** CSS comments still describe a "40-score" library while the actual library and UI say 43 (30 + 13). Trust the data/UI, not the old comment.

### 6.8 Mirror Lab — `/mirror` (`components/mirror/MirrorLab.tsx`, `globals.css` Mirror block, `docs/mirror-research.md`)

A projectile-motion **reading room**: the page and the shot explain each other. Kicker: "PAST GRAPH · MIRROR · PROJECTILE READING ROOM"; H1: "The page and the shot explain each other."; badges: "deterministic readout", "public Wikipedia pulls", "claim checks, not answers". Max-width 1240px, padding `38px 24px 90px`.

- **Prediction gate card:** sits before the lab; paper/card face with a **radial orange glow at top-right**; copy kicker "ONE COMMITMENT BEFORE THE PROSE"; question "At what angle is the range greatest?"; answer angle buttons (35° / 45° / 55° or similar angle choices from source) that turn **lime on hover/selection**; a 64px ink circle with `?` as a visual anchor; "Skip" text link. The gate records a commitment before showing the explanation.
- **Main lab grid:** `0.92fr / 1.08fr` (left subject/control card, right readout card) with gap on wide screens.
- **Subject card:** **white `#fff`**, hairline border, hard offset shadow `3px 4px 0 rgba(32,26,17,0.06)`; contains the projectile canvas/shot visualization and **orange sliders** (speed/angle/height etc. as implemented) with live numeric readout, angle/preset buttons, and a play/replay control. The shot uses the page's paper/ink world with orange trajectory and green/orange state marks.
- **Readout card:** numbered prose sentences (`01…`) explaining the physics; **changed words highlighted orange** as sliders move; **anchor marks** green (`rgba(111,191,152,0.26)` background, `#2f7d5d` underline); dashed orange connector SVG lines link claims in prose to elements in the shot; **portals** open dark modal detail cards; **tethers** visually attach chips/claims to the diagram.
- **State colours:** `is-right` = `#2f7d5d` (green), `is-wrong` = `#c4562c` (warm orange-red) — used for prediction feedback and claim checks, not the global green/red.
- **Portal modal:** `.mirror-portal-backdrop` (z-140, `rgba(8,7,5,0.66)`, blur 7px) + `.mirror-portal-modal` (max 860px, `#0d0b08`, 1px `rgba(245,240,228,0.16)` border, 20px radius, 21:9 media header, soft deep shadow, 220ms scale/fade). Portal titles/labels sit in cream/paper on ink.
- **Tone:** explanatory, deterministic, honest ("claim checks, not answers"). The visual is a study instrument: much calmer and more diagrammatic than the playful homepage, but same type and ink/paper cues.

### 6.9 Study sets & sharing

There are two generations of sharing, both live and visually related. Use `share2-*` for multi-item share sets; `share-*` for the single-moment YouTube composer.

**Article-share split (2027-01-02):** `/articles/[slug]` is reading-only — connected `?section=`/`?quote=` deep links highlight the target, and a `Build a share` link opens `/articles/[slug]/share`. The dedicated builder (`ArticleShareBuilder.tsx`) lets the reader select a passage or tag a section, attach free-shelf questions, and save a shared or private link. The floating "Ask a question" pill always renders **under** the selected passage (`rect.bottom + 10`, clamped to the viewport; the page scrolls slightly if needed), never above it, and opens the question picker sheet on desktop and mobile. Legacy `/shares/new?article=…` and `/articles/[slug]?study=1` redirect to the builder. The recipient view (`/s/[token]`) shows the article with annotated passages and the perspective wall (no grading): each respondent can reuse an existing answer, write their own, or both; the owner sees every answer at `/shares/[token]` and in the inbox.

**A. Share a moment — `/share`** (`ExternalShareComposer.tsx`; `.share-page`, `.share-*`):

- `.share-page { max-width: 1120px; margin: 0 auto; padding: 38px 24px 90px; }`; `.share-head` max-width 760px; mono kicker; H1 display with `letter-spacing: -0.035em; max-width: 19ch`; muted sub max 64ch; `.share-head-badges` row of small white pills with hairline border, mono 8.5px uppercase 0.06em.
- **Composer form:** 2-column grid (source/moment on the left, questions on the right), sticky questions column; `.share-field` inputs on paper with ink borders; primary submit has an **orange radial glow** element/backdrop; step labels in mono: "01 · THE MOMENT", "02 · THE QUESTIONS", "ATTACHED · n", "ONE STEP BEFORE SENDING", "SEND A MOMENT · EXTERNAL YOUTUBE". YouTube URL input, title/note, timestamp selection, question picker with checkmarks.
- **Result state:** kicker "SEND A MOMENT · LINK READY"; paper card with the generated share URL, copy/native share buttons (WhatsApp, X, copy) in pill rows; attached question preview list.

**B. Study sets v2 — `/shares`, `/shares/new`, `/shares/[id]`, owner inbox** (`ShareSetComposer.tsx`, `ShareSetView.tsx`, `ShareSetInbox.tsx`, `ShareSetOwner.tsx`; `.share2-*`):

- `.share2-page, .share2-view { max-width: 1160px; margin: 0 auto; padding: 30px 20px 96px; }`; `.share2-head` max 780px; `.share2-kicker` mono 10.5px/0.14em uppercase `--zest-deep`.
- H1 `.display` clamp(30px, 5vw, 50px)/1.03: **"One link. Every passage and moment."** (composer) / **"Send a reading or a lecture, with the questions in place."**; sub max 68ch muted 14px/1.6.
- **Tabs (`.share2-tabs`):** pill tray on paper-2 with 1.5px ink border, 4px padding; `.share2-tab` 13px weight 650; selected tab gets ink fill/paper text.
- **Composer layout:** sources (article passage / video moment) on the left and question selection on the right; `.share2-card` is a paper card (card-bg, 1.5px ink border, 18px-ish radius, offset shadow). Selected question rows get `box-shadow: inset 3px 0 0 var(--leaf)` and a lime check; hover/focus states. Video layout uses `grid-template-columns: minmax(0, 1fr) 380px` on desktop (selected video/moment + 380px questions rail); collapses on mobile. Submit action with orange radial accent consistent with `/share`.
- **Viewer (`/shares/[id]`):** header kicker "PAST GRAPH · STUDY SET" above title; if unavailable: H1 "This link is not open." + error subcopy. If premium-locked and viewer lacks access: `.share2-gate.card` with kicker "PREMIUM ARCHIVE · …" and H2 "This study set sits on the premium shelf." plus upgrade CTA. Main view splits passage/lecture on one side and "THE QUESTIONS" (kicker) on the other; error fallback "The article body could not be loaded. The questions are still open in the margin." Active question detail box uses `.share2-kicker` + H2 label.
- **Owner inbox:** kicker "STUDY SETS · OWNER INBOX"; H1 "The answers are in." (from `ShareSetInbox.tsx`); groups responses by set/question/respondent in paper cards.

### 6.10 Live Document — `/live-document`, `/live-document/[slug]`

**Source:** `app/live-document/page.tsx`, `components/live-document/LiveDocumentIndex.tsx`, `LiveDocumentApp`, `ArtifactView`, dedicated `app/live-document/livedoc.css` (imported independently; `globals.css` untouched). Product guide: `docs/live-document-guide.md`.

**Concept:** "Interactive teaching models whose prose is planned from the model's state, with checked claims, prediction gates, inverse solving and attachable notes." A Live Document is a split instrument: a manipulative model + its live prose, where changing the model changes sentences and numbers, and clicking a claim highlights its evidence.

**Access:** Premium-only. Non-Premium visitors see `LiveDocumentGate` on the library and document pages; `POST /api/live-document/ai` re-checks entitlement server-side and returns `403 { ok:false, error:"premium_required", fallback:"rules" }` while the page keeps its deterministic rules oracle.

- **Scoped tokens** inside `.ld-page`: `--ld-pink: #ffe1ef`, `--ld-pink-line: #c2255c`, `--ld-blue: #1658c7`, `--ld-violet: #5b4bd6`, `--ld-hair: rgba(32,26,17,0.16)`, `--ld-soft: rgba(32,26,17,0.06)`, `--ld-shadow: 3px 4px 0 rgba(32,26,17,0.1)`. Base chrome stays paper/ink/zest; pink, blue and violet are functional annotation colours on top.
- **Layout:** `.ld-wrap { max-width: 1180px; margin: 0 auto; padding: 10px 16px 56px; }` (at ≥560px: `16px 22px 64px`). Card grid 1 column → 2 columns (≥560px); prose/rail and bench columns stack on mobile and split on wide screens (`ld-bench`, `ld-prose-col`, `ld-rail`; full multi-column at ≥900px/1020px).
- **Cards:** `.ld-card` / `.ld-doc-card` — card face, 1.5px ink border, 16px radius, offset shadow `3px 4px 0 rgba(32,26,17,0.1)`; hover lifts `-1px,-1px` with stronger shadow and `#fffaf0` face; press settles down. Prose `.ld-prose`: card face, 1.5px ink, **20px radius**, padding `17px 15px 19px` (`21px 22px 23px` at ≥560px), sections separated by 1.5px dashed hairlines. Body prose 16px/1.68, max 70ch.
- **Library index:** grouped by subject, mono topic chips and cards with title, subtitle, blurb; clean editorial catalogue on paper.
- **Document screen regions (copy observed):** "The model" (artifact canvas + readout), "Controls" (sliders/toggles/segmented choices in `.ld-controls`), "Your checks" (reader-owned claim/check verification), "What is a Live Document?" (explainer). Rail cards sit beside the prose for predictions, planning, notes/attachments.
- **Artifact canvas (`.ld-svg`):** paper background, 1.5px ink border, 12px radius, max-height 360px; handles are focusable SVG elements; dragging state shows grabbing cursor; focus ring uses ink stroke + translucent citrus fill. Beside/below it, the **readout**: a responsive grid of clickable `.ld-readout-row` cells (auto-fit min 128px, 5px gap) showing label + mono value; focused/selected cell gets citrus border, `#fff3ea` face and 1px citrus halo.
- **Prose annotation grammar (crucial visual language):**
  - **Sentences** (`.ld-sent`) highlight on hover/selection: selected/related = pale peach `#ffeadb` with 2px matching halo; **user-chosen** = pink `--ld-pink` (`#ffe1ef`) + 2px halo; **AI-planned** = pale blue `#eef3ff` + 2px halo; origin sentence = 2px inset orange underline at 55%.
  - **Numbers** (`.ld-num`): mono 0.9em, 1px citrus-40% border, 6px radius, `#fff0e7` face, `--zest-deep` text; clickable; hover citrus fill/ink; focused outline ink; **wet/changed** numbers switch to blue border `#7fa8e8`, `#dbe9ff` face, `#0c47a3` text.
  - **Claims** (`.ld-claim`): bold inline button with **2px dotted citrus-deep underline**; hover peach wash; when wet, text turns `--ld-blue`. Clicking a claim opens its options/evidence (`.ld-claim-options`).
  - **Terms / entities** (`.ld-term`, `.ld-ent`): dotted underline (terms use citrus-deep and 650 weight), hover citrus-deep; focus outline ink.
  - **Wet tokens** (`.ld-tok.is-wet`): blue text with a highlighter underline gradient.
  - **Prediction states:** `.ld-pred.is-hit` / `.ld-pred.is-miss` (green/red-adjacent feedback on prediction block); `.ld-focusbar` dashed citrus box with pale peach face ties the focused claim to its evidence.
  - **Notes callout** (`.ld-note`): warm yellow `#fff6d6` with `rgba(160,120,0,0.35)` border, 10px radius.
- **Buttons:** `.ld-btn` ink pill/rounded rect (42px min height, 12px radius, 1.5px ink border, paper text, `2px 3px 0` ink-22% shadow; hover `#34291b`; press translate 1px/2px and shrink shadow; disabled 45%); `.ld-btn-ghost` card face with ink text, hover paper-2. `.ld-linkbtn` underlined with 2px citrus rule.
- **Sheets:** `.ld-sheet-overlay` fixed z-90, ink 50% backdrop, bottom aligned on mobile; `.ld-sheet` max 660px, card face, 1.5px ink border, no bottom border, 22px top radius, upward shadow, safe-area bottom, 200ms rise; at ≥560px it centers, gains full border + 22px radius. Sheet header/body/footer have 14–20px paddings. Long content scrolls inside.
- **Responsive:** at ≥560px card padding 15px, prose padding 21/22/23px, index facts 3 columns, doc grid 2 columns; at ≥900px/1020px the bench/prose/rail split; at ≤420px tighter type/padding; `prefers-reduced-motion` disables transitions/animations.
- **Tone:** a "lab notebook" inside the brand: warmer and more annotated than Mirror, with a distinct highlighter palette (pink = you, pale blue = AI, blue = changed/wet, citrus = model links/claims) layered over the shared paper.

### 6.11 Clubs — `/clubs`, `/clubs/[slug]` (workspace, chat, feed) & Literature — `/literature`, `/literature/[slug]`

**Clubs source:** `app/clubs/clubs.css` (2,010 lines), `goal.css` (1,169), `workspace.css` (1,260); components `ClubsHome`, `ClubWorkspace`, `ClubChat`, `ClubFeed`, `ClubGroup`, `ClubsIndex`; docs `docs/roleplay-*`, `docs/collaboration.md`.

**A. Clubs home (`/clubs`):**

- A **goal-to-club** maker with a distinct editorial landing style that still uses global paper/ink/zest/leaf. Brand label `PAST GRAPH · CLUBS`; prompt kicker `PROMPT → CLUB`; H1: **"Say what you want to master. Get a club built around it."**; supporting copy: "Type a goal in your own words. Past Graph finds the topics behind it and opens one club with two…" (the implementation continues with the club's shape: rooms/leaders/questions).
- **Goal prompt card:** a large paper/slip-like prompt box where the learner types a free-text goal; on submit it becomes a generated club with topic rooms. Cards/buttons follow the paper-card + pill button system; generated club cards use mono kickers and topic chips.
- **Side column:** `YOUR GOAL CLUBS · THIS DEVICE` (locally remembered goal clubs), `LITERATURE · THE BOOK OF THE YEAR` promo card, and `MORE WAYS TO PRACTISE` links to other surfaces. The shelf card links into Literature.
- **Club catalogue (`.clubs-*`):** subject/topic club cards in paper/ink with badge chips; responsive at 900 / 820 / 640 / 420px; reduced-motion support.

**B. Club workspace / group (`/clubs/[slug]`):**

- **Layout:** dedicated workspace built in `workspace.css` and `goal.css`; a three-part shell — top goal/club bar (`.cw-title`, H1 title from the goal or generated club name), main room, and side/rail panels (leaders `.cw-leaders` with mono `LEADERBOARD`, notices, roster).
- **Goal CSS (`goal.css`):** the goal/club creation and summary surfaces use the same warm paper canvas, ink cards, pill buttons, mono kickers, with responsive breakpoints at 860px, 520px, 639px (short-height tweak at max-height 740px), and short landscape (`max-height: 620px and min-width: 600px`).
- **Chat room (intentional WhatsApp vernacular):** the chat tab is a **scoped skin** — header/accent teal **`#075e54`**, chat canvas beige **`#efeae2`**, dark-mode-like bar **`#111b21`**, **white message bubbles**, subtle bubble tails/rounded corners, system and notice bubbles. Notice styles: `.cw-notice-warn` pale yellow `#fff3c4` with `#ecd27a` border and `#5c4300` text; `.cw-notice-soft` white with `rgba(11,20,26,0.12)` border and `#3b4a54` text; links/buttons in teal `#075e54`, pill buttons with white text. The top-right **Chat / Feed switcher** uses the workspace chrome normally and turns **green in chat** to match the chat skin. Leaderboard card is translucent white, 12px radius, small mono `LEADERBOARD` kicker.
- **Feed room (Past Graph styling):** the club Feed tab is a question feed on the brand system — `.cw-feed-empty` state reads "CLUB FEED" / "No questions in this club yet" / "The bank didn't return questions for these topics right now. Try again in a moment, or talk it through in the chat.", with primary/ghost actions. Feed cards carry question/type badges, timestamp, attempt actions, and share affordances (native share or wa.me link).
- **Role-play / committee room (`.committee`/goal system):** symbolic role-play with visible reasons; prompt-based clubs with shared texts; members can choose roles/picks (`.cw-pick-kicker mono`), leaderboard and presence. Chat composer at the bottom follows the teal chat skin; empty/error states are conversational ("Couldn't load the chat room right now.").
- **Mobile:** sidebar/canvas responsive ≤760px; full-height chat with sticky composer; small-height landscape adjustments in `goal.css`; message bubbles and controls stay 44px friendly.

**C. Literature (`/literature`, `/literature/[slug]`):**

- **Shelf home:** `.lit-home` paper page with a compact top bar (`.lit-home-top`), mono kicker, `.lit-home-title`, muted sub, season rule `.lit-season-rule`, then `.lit-shelf` of book cards `.lit-book`. Each card: tags, title, author byline, summary, facts, actions; the current book gets `.is-current` with a highlighted first tag/accent. Books are for the year/season (e.g. the "book of the year" referenced from Clubs).
- **Reader (`/literature/[slug]`):** `.lit-shell`, `.lit-bar` with brand/title/back link, `.lit-main`, `.lit-card` paper cards, `.lit-hero`, `.lit-kicker`, `.lit-title`. Structure from `LiteratureReader.tsx`: title header → **Chapter notes** (`.lit-h2`) → **Exam facts to hold** → **Checkpoint questions** (multiple-choice with instant rationale: wrong pick shows "That pick is not right. Read the chapter note above and try another option."). The reader supports reading annotations/highlights via CSS Custom Highlight API (global annotation system), keeping text selectable and unmodified in the DOM.
- **Tone:** quieter and more literary than Clubs; long-form reading surface, notes and checkpoints, warm paper and serif-like editorial spacing (body face remains Instrument Sans), ink headings, leaf/zest accents for facts/answers.

### 6.12 Progress, Recap/Wrapped & Admin

**A. Progress — `/progress` (`components/ProgressApp.tsx`, CSS `.progress-*`):**

- Head `.progress-head` max-width 820px, H1 display line-height 1.03; muted intro.
- **Ink stat band `.progress-hero`:** 4-column band on ink, paper text, rounded ~18px; cells 15px×17px padding, thin cream 18% vertical dividers; mono kicker 8.5px uppercase 0.11em cream 60%, big display numbers 30px line-height 1, denominators 16px at 55% opacity, small subcopy 10.5px cream 66%.
- **Two-column grid:** `minmax(0,1.55fr) minmax(0,1fr)`, gap 16px, align-start, margin-top 16px.
- **Main chart card `.progress-card`:** card face, 18px radius, 1.5px ink border; header h2 17px with muted 10.5px sub; right-aligned **tabs** (`.progress-tab`, data-on ink fill/paper text, rounded pill) for time range/chart modes; SVG line chart `.progress-graph` with mono axis labels 9.5px muted, bold exam labels in `--zest-deep`; legend below a dashed top border (ink = overall, citrus = subject; note right-aligned).
- **Subject list card:** rows `.progress-subject` in a grid with subject name 12px 650, sparkline 96×26 (lime-deep; selected citrus), accuracy mono 11px bold, delta mono 8.5px (up `#24733c`, down `#a13232`), meta mono 8.5px; hover paper-2; selected row gets **`#fff2e9` background with `inset 2px 0 0 var(--zest)`** (source CSS shows 2px; paired summary noted a zest line).
- **Sky/ceiling content presentations:** `.progress-sky`/`.progress-*` cards; locked states for non-premium show preview cards + `Get Premium — from ₦1,500`.
- **Tone:** report card / instrument panel: ink data bands, mono labels, lime/citrus data strokes.

**B. Recap / Monthly Wrapped — `/recap` (`components/RecapApp.tsx`, `.recap-*`, `.wrapped-*`):**

- **Head:** `.recap-head` max-width 760px; month navigation `.recap-monthnav` (`aria-busy` while switching), month pills (`.recap-monthnav-pills`, role=group "Choose recap month") and a jump select (`.recap-monthnav-jump`); H1 display 30→42px with a `.recap-ribbon` pill.
- **Empty / locked states:** "A month worth keeping" / "Your month, wrapped in the graph" / "The ledger did not answer" / "A quiet month" (`.recap-empty` dashed-ink card); locked list `.recap-locked-list` with "?" bullets in citrus-deep.
- **Ink hero band `.recap-hero`:** 3 columns `1.35fr 1fr 1fr` on ink, rounded, cells 18px×18px/16px, thin cream dividers, `.recap-kicker` mono 8.5-ish cream 60%, `.recap-big` big Bricolage numbers, denominator 19px 58% opacity, subcopy 11.5px cream 68%; `.recap-delta` pills: up pale green `#e4f3e7`/`#14532d`, down pale red `#fdecec`/`#7a1f1f`.
- **Body grid & cards:** `.recap-card` paper cards with 16px radius, ink border; card heads h2 15px with right-aligned meta; **subjects list** with bars (track rounded, fill lime, low `<data-low>` = citrus), `.recap-badge` pale green "strong" / pale red "weak"; **graph** (orange/citrus vertical bars per day/period, values `.recap-graph-n` mono 9.5px bold, accuracy `.recap-graph-acc` mono 9px lime-deep, muted 9.5px labels, empty bars paper-2); **surfaces** 2×2 mini stats with 23px numbers; **recent activity** list with mono type/outcome labels and truncated topic lines.
- **Wrapped card on Account (`.wrapped-card`, `.wrapped-card.is-fresh`):** paper card that when fresh gets a citrus radial glow and a `JUST CLOSED` ribbon/sticker (::after); `.wrapped-stats` grid of display 23px numbers over 8.5px mono uppercase labels; `.wrapped-note` 12.5px muted; `.wrapped-empty` dashed-top section with CTA.
- **Tone:** Spotify-Wrapped emotionality translated into the exam-register language: ink ledger bands, celebratory but restrained citrus bursts, stamps/ribbons.

**C. Admin / owner console — `/admin` (`components/AdminApp.tsx`, `.admin-*`):**

- `.admin-page { max-width: 1180px; margin: 0 auto; padding: 42px 24px 90px; }`. Loading: "Loading the admin console."; unavailable: `.admin-card` with H1 `.display` 30px "Admin unavailable" (plus explanation).
- **Head `.admin-head`:** mono kicker 9.5px citrus-deep "PAST GRAPH · OWNER CONSOLE"; H1 `.display` 36→48px "Admin"; muted sub explaining owner-only access; right actions `/admin-head-actions` with `.admin-badge` pills: `is-admin` ink fill/paper text "Admin allowlist"; `is-premium` pale green "Full access" or `is-free` paper-2 "No access".
- **Flash messages `.admin-flash`:** rounded banner, `.is-ok` pale green `#e8f5ec`/`#14532d`, `.is-bad` pale red `#fdecec`/`#7a1f1f`.
- **Stats strip `.admin-stats` / `.admin-stat`:** grid of paper/ink stat tiles with muted mono label above display bold counts (34-ish px).
- **Grid `.admin-grid` of cards `.admin-card`:** paper card, 18px radius, 1.5px ink border, offset shadow; mono card kickers 9.5px citrus-deep. Sections observed in JSX:
  - Growth `GROWTH · LAST {rangeDays} DAYS`: `.admin-chart-bars` bar chart (`role="img"` with aria-label enumerating labels/values), `.admin-chart-bar` columns, `.admin-chart-foot`; range toggle.
  - Feature bar `FEATURE BAR · {on}/{total} ON`: toggle rows per feature flag; homepage feature rail controls ("HOMEPAGE FEATURE RAIL") for marking walkthrough videos as features.
  - Your account `YOUR ACCOUNT`.
  - Users & entitlements `USERS & ENTITLEMENTS`: search/lookup, single-row entitlement actions (grant/extend premium), explicit audit reason; status pills.
  - Content shelf `CONTENT SHELF`.
  - Audit trail `AUDIT TRAIL`: append-only log rows with mono timestamps/actors/actions.
- **Tone:** dense, utilitarian, trustworthy: paper cards on paper, mono labels, citrus kickers, clear green/red flash feedback. Ink badges mark owner status.

### 6.13 Pricing, checkout & success

**`/pricing` (`app/pricing/page.tsx`, `components/CheckoutSection.tsx`, `lib/plans.ts`; CSS `.plan-*`, `.pricing-*`, `.manual-*`):**

- Page wrapper `max-w-5xl mx-auto px-5 sm:px-8 py-14`; centered head.
- Pill chip "Past Graph Premium"; H1 `.display` 38→54px with a forced line break: **"Two ways in.<br />One full archive."**
- Subcopy 16px muted max 54ch centered: "{₦1,500} for three months, or {₦3,000} for the whole six-month UTME season. One payment, no renewal traps, no per-subject fees. The recent years stay free forever."
- **Two-column grid (`lg:grid-cols-[1fr_1fr]`, gap 16px, align-start):**
  - **Left — Free card** (`card p-6`): H2 "Free", "No account required to start", big display price "₦0", 6-row feature list (2021–2025 papers in every subject — economics included; Free field kit on every free question: rule, trap, drill and the earned method; Lab cards on every starter sim: three things to prove, plus the exam-eye note; Free video shelf with timed pop-ups and section quizzes; Starter articles, every open sim, and Pathfinder combinations; The Projectile Reading Room, plus highlights and margin notes on every reading surface), secondary button "Start free".
  - **Left below — `.card-flat` explainer:** bold "Why two plans?" + "A three-month pass matches one school term and lowers the first step. The six-month pass covers the full UTME cycle and keeps the post-JAMB progress graph. Both are one payment; neither renews itself."
  - **Right — Premium card** (`card p-6`) elevated with ink offset + citrus glow: `box-shadow: 5px 6px 0 rgba(32,26,17,0.18), 0 18px 50px rgba(255,99,32,0.16)`. Header: H2 "Premium", "Choose a pass · one payment"; top-right lime chip "Full archive". **`.pricing-plan-list`:** ink top border, rows with name (14px bold + optional `.pricing-plan-badge` lime/ink), meta 11.5px muted, right-aligned display 23px price. Caption "Every pass includes the same full archive; only the length changes." Feature list (7 rows): Every paper 2000–2020 — the full archive; Constructive multi-step questions with step-by-step reveals; Deep-dive videos with quiz checkpoints at every section; The deep article shelf and the advanced sims; Every book and article club, including the 2027 Wounds to Wings circle; The monthly Wrapped recap and the six-month post-JAMB progress graph; Live recommendation column while you practise.
  - **CheckoutSection inside the Premium card:**
    - **Plan picker** `.plan-picker` (`role="radiogroup"`, aria-label "Choose a premium plan") — two `.plan-option` cards side by side. Inactive: card face, 1.5px ink border, hover translateY(-1px). Active (`data-active="1"`): **lime fill, ink border, `3px 4px 0` hard offset shadow**. Each shows `.plan-option-top` with `.plan-option-name` (13px bold) + optional `.plan-option-badge`; `.plan-option-price` display 25px; `.plan-option-meta` mono 10px ("{short} · ₦…/month"); `.plan-option-blurb` 11.5px muted.
    - **Payment method buttons:** "Pay with card" (primary/ink or per provider state) and "Bank transfer" (secondary); provider copy references Paystack default and Flutterwave (hosted checkout). For Flutterwave: "Bank transfer shows your dedicated account number on Flutterwave's secure hosted page. Premium flips only after our server verifies with Flutterwave — never from this page." (Paystack variant mentions the Paystack window and dynamic accounts.)
    - **Manual-transfer card** (`.manual-*`): appears when bank transfer is selected, paper/ink inset with bank details, reference, amount, copy buttons and a "I've sent it" style confirmation plus honest pending-verification copy; never grants premium client-side.
    - **Checkout states:** busy button text/spinner, disabled states, error box (same red rounded pattern), already-premium state, provider-unavailable state. Premium is granted only by server verification/webhook.
- **Bottom `.card-flat` explainer:** bold "Why these prices?" + "{₦1,500} for a term is pocket money against a season of premium prep, and {₦3,000} for six months keeps the per-month cost at {₦500} without a subscription that silently renews. Launch discounts can come later — the anchor shouldn't start low."
- **`/pricing/success`:** calm paper confirmation card; verifies entitlement server-side, shows pending vs active status honestly, link back to practice/account.

### 6.14 Search, Pathfinder, Sims, Beat, Ask & small pages

- **Search — `/search` (`SearchApp.tsx`):** H1 ".display 34→44px" **"Search the graph"**; centered/contained search field in paper/ink pill/card style; results grouped by content type with chips and mono metadata; empty and loading states in muted 14–15px; keyboard-friendly.
- **Pathfinder — `/pathfinder` (`PathfinderApp.tsx`):** H1 display 34→44px "Pathfinder"; muted intro; search input; results as paper cards with course title 19px semibold tracking-tight, UTME subject trio chips, O'level caveat and traps from the brochure. Primary CTA patterns from homepage ("Know your combination before it costs you a year."). Note: Pathfinder retains some legacy accent styling — see §11.
- **Sims Lab — `/sims`, `/sims/[slug]` (`SimsLab.tsx`, `Sim.tsx`):** H1 display 34→44px "Sims lab"; grid of sim cards with `.fieldkit`/`.sim-lab` system: free field kit cards (rule, trap, drill, earned method) and sim lab cards (brief, "three things to prove", exam-eye note, links row where `.fieldkit-link:hover` turns lime). On a sim page, H2 display 22px title; canvas instrument with controls; locked state: "This model lives on the premium shelf — ₦1,500 covers a three-month term, ₦3,000 the full season." + CTA.
- **Beat my path — `/beat` (`BeatApp.tsx`):** challenge/share landing with centered chip "Beat my path", H1 `.display` 34→44px centered, path challenge summary; locked premium challenge copy: "Your friend trained on a premium question (2000–2020). ₦1,500 opens a three-month term, or ₦3,000 the full six-month season — then you can answer the challenge." + `.btn-zest` "Unlock from ₦1,500"; challenge share text variants ("I just matched a flawless run on this Past Graph path. Think you can...").
- **Ask / shared questions (`/ask`, `/s/...`):** collab ask page (`CollabAsk.tsx`) with mono 10.5px/0.14em citrus kicker "PAST GRAPH · SHARED QUESTIONS"; recipient answer sheet; owner grouped replies; error states with paper cards. Source components `CollabComposer`, `CollabAsk`; styling in `globals.css` collaboration block.
- **Small routes:** `/offline` (logo in slip, "You're offline", registry explanation), `/account`, `/admin`, `/recap`, `/progress`, `/steps` (redirect/feed), `/auth/callback` (session exchange, redirects to `/account` or safe `next`), `/api/*` JSON endpoints (not visual).
- **PWA chrome:** manifest, icons and service worker (`public/sw.js`, `RegisterSW`) exist; theme colour is paper.

---

## 7. Motion, sound & interaction feel

### 7.1 Motion principles (observed)

1. **Material arrives, it doesn't fly.** Entrances are short (200–340ms), with a slight scale/blur or 6–10px rise. The signature curves are `cubic-bezier(0.25, 1, 0.4, 1)` (settle), `cubic-bezier(0.22, 1, 0.36, 1)` (press/release) and one overshoot `cubic-bezier(0.3, 1.35, 0.5, 1)` for the docked timestamp pill.
2. **Presses land immediately.** Buttons/options/chips scale down by 2–4% while pressed and return on release; cards rise 1–2px on hover and settle/flatten on press. This is a tactile "paper/plastic" feel, not a floaty parallax feel.
3. **State changes are highlighted, not animated as decoration.** Highlights slide/fade between ink/paper/lime states; progress segments fill lime/citrus; sparklines and readouts update in place; Mirror's sentence highlights and connectors update live with the model.
4. **Reduced motion is a first-class path.** Global media query collapses transitions/animations to 0.01ms, removes entrance/pulse animations, disables smooth scrolling, turns reels to proximity snap; per-surface rules also disable return-thread path animation, ambience bar animation, LiveDoc/Portal motion, etc. (multiple `prefers-reduced-motion` blocks across CSS).
5. **Transparency degrades to solid.** `prefers-reduced-transparency: reduce` turns `.glass`, `.glass-ink`, mobile tabs backdrop, ambience/other glass surfaces into solid paper/ink with no blur.
6. **No blocking spinners as a design motif.** Loading uses simple text lines ("Loading…", "Loading the admin console.", "Opening the challenge…") or skeleton placeholders (`.feature-rail-loading`); controls show explicit busy labels ("One moment…", "Opening Google…").

### 7.2 Sound (observed)

`lib/sfx.ts` is a tiny Web Audio synthesizer — **no audio files, no network**, master gain 0.5, muted state persisted in `localStorage` key `pg_sound` (`"off"` / `"on"`). The header **SoundToggle** switches it; labels `Sound on` / `Sound off`, `aria-pressed={!muted}`. Sound plays only after a user gesture initialises `AudioContext`.

| Voice | Trigger | Synthesis (source) | Character |
| --- | --- | --- | --- |
| `tick` | Step reveal, small control activation, auth button click | Triangle 1180Hz, 35ms, gain 0.05 | Quiet dry keystroke |
| `correct` | Correct answer commit | Sine D5 (587.33Hz, 120ms) then G5 (783.99Hz, 90ms later, 220ms) | Warm two-note perfect-fourth lift |
| `wrong` | Wrong answer / error / auth failure | Sine 220Hz gliding to 165Hz over 160ms, gain 0.06 | Soft, low, non-punishing |
| `open` | Panel/sheet materialising | Sine 420→840Hz sweep over 160ms, gain 0.035 | Breathy upward "open" |
| `lock` | Locked premium year/feature | Square 330Hz 60ms then 247Hz 100ms, low gain | Small pocket "locked" knock |
| `thread` | Return thread snapping home | Sine 620→180Hz 160ms + triangle 240→330Hz at 130ms | Quick elastic fall-and-settle |
| `complete` | Finish set, unlock success, sign-in success | Sine C5→E5→G5 arpeggio (523.25, 659.25, 783.99Hz), 180ms span | Three-note major resolution |

Design rules in the source comments: causality (one sound = one real event), harmony (fire in the same frame as the visual change, never on a CSS delay), utility (only the needed voices; everything else silent).

### 7.3 Study ambience & Music Room sound

- **`StudyAmbience`** (`components/StudyAmbience.tsx`, `lib/ambience`): an opt-in study score, **never auto-plays**. Initial state is an **offer** card/sheet; after consent it collapses to a small score pill with play/pause, mono kicker `STUDY AMBIENCE · {MOOD}`, track name, animated bars (`.amb-bars`), "paused" state, a music-room shortcut, a library expand button and a close/stop button. The expanded **ambience library** is a sheet/panel labelled "THE STUDY LIBRARY · 43 RECORDINGS" with sub "Local MP3s · 30 classical + 13 jazz, nothing autoplays", volume slider, grouped track list (`.amb-group`, `.amb-track` with name + context), and a footer link "Open the full Music Room →". It plays the same 43 local MP3 tracks as `/music`, loops, and remembers track/volume across pages.
- **Music Room**: explicit play only; `.music-now` shows playing/selected state; row selection can switch tracks without forced playback (`selectTrack` sets mode; `playTrack` starts when pressing play); volume persists.
- **Sound philosophy:** sound is a garnish that confirms actions and study rhythm; it never punishes loudly, never autoplays, and can be globally muted from the top nav. Video audio is controlled by the embedded player; cinema mode respects the phone's system volume.

### 7.4 Per-surface motion highlights

- **Feature player:** modal entrance, video frame takes focus; page behind stays static.
- **Reels / feed:** native scroll-snap (mandatory, `scroll-snap-stop: always`) gives momentum and interruptibility with zero custom JS; active reel dot scales Y; video deck active card enlarges/undims, play button pulse optional, dots widen lime.
- **Watcher:** docked pill arrives with `pill-arrive` overshoot; return thread draws an animated elastic SVG path (disabled under reduced motion) from current moment back to the earlier moment, then snaps home with `sfx("thread")`; retrieval stem popup enters on a short transition.
- **Construct:** step tiles flip/slide out, selected path log updates; stage/HUD transitions kept short; solved card stamps in; segments fill.
- **Mirror:** moving a slider re-computes the shot in the same frame; changed words highlight orange, anchors green, dashed connectors redraw; portal opens with 220ms scale/fade; `sfx` tick only on deliberate commits.
- **LiveDoc:** model drag updates readout and wet tokens live; sentence highlights fade 0.2s; claim options expand in place; sheets rise 200ms (disabled under reduced motion); predictions flip hit/miss state.
- **Clubs chat:** lightweight message arrival; chat switches tabs with the green Chat state; no flashy chat effects, it should feel like a familiar messaging app wearing the Past Graph overalls.
- **Recap/Wrapped:** sparkline and bars draw without long delays; fresh Wrapped gets static citrus glow + ribbon rather than confetti; reduced motion removes all entrance animation.

---

## 8. Responsive & touch behaviour

### 8.1 Breakpoints actually used

Tailwind defaults plus custom CSS queries:

| Breakpoint | Typical purpose |
| --- | --- |
| `< 420px` | LiveDoc tight-phone adjustments |
| `< 520px` / `<= 520px` | Goal/Clubs compact adjustments |
| `< 560px` | Steps/feed compact layout; mobile sheets stay bottom-anchored |
| `>= 560px` | LiveDoc sheet centers, cards padding increases, doc grid 2 columns |
| `>= 600px` (landscape short) | Goal/Clubs short-landscape layout |
| `>= 640px` (`sm`) | Top nav shows full links + Search + sound; footer bottom padding removed; auth forms/desktop panels; preview becomes centered modal |
| `<= 639px` | iOS 16px input rule, 44px buttons, 52–56px options, larger tap targets |
| `<= 760px` | Clubs workspace collapses sidebars |
| `<= 820px` / `<= 900px` | Step feed single-column; LiveDoc multi-column; Clubs grid collapse |
| `>= 900px` / `>= 1020px` | LiveDoc desktop bench/prose/rail grids; full desktop layout |
| `>= 1024px` (`lg`) | Pricing two-column cards |
| `>= 768px` (`md`) | Homepage two-column hero/sections |
| `min-aspect-ratio: 6/5` | Wide-screen flag for cinema full-bleed (single video, no split) |

### 8.2 Mobile-first specifics (observed)

- **Top pill** remains fixed; on small screens most links hide, but the pill shows Logo + "Past Graph", a Music glyph, Join free (if signed out? hidden `<sm`), and the lime Account button. It can scroll horizontally if a surface adds links; scrollbar hidden.
- **Bottom tab bar** (`MobileNav`, `<sm` only): fixed full-width paper-glass bar (`rgba(245,240,228,0.94)`, blur 16px, top 1.5px border at 22% ink, upward soft shadow), z-45, 5 equal columns, `padding: 6px 8px calc(6px + safe-area-inset-bottom)`.
  - Tabs: **Practice** `✎`, **Feed** `≋`, **Videos** `▶`, **Articles** `¶`, **More** `⋯`. Each 50px min-height, column layout, 17px icon, 10px weight-650 label, muted; active `data-on="1"` gets paper-2 background + ink text; press scales 0.94. Tabs and More items are filtered by feature flags and auth (e.g. "Create account" hidden when signed in).
  - **More sheet:** paper bottom sheet (z-80, ink 45% backdrop + blur 6px), radius 24px top, 1.5px ink border, max-height min(88dvh, 760px), rise 260ms; grip; mono header "MORE OF THE GRAPH" + round close button; scrollable list of rows with 15px semibold label + 12px muted note. Destinations & notes in order: Music room ("43 local MP3s: 30 classical, 13 jazz"), Clubs ("Prompt-built clubs, topic rooms and shared texts"), Literature notes ("The book of the year: notes and checkpoints"), Sims lab ("Interactive boards"), Pathfinder ("Your JAMB combination"), Share a moment ("Send a YouTube link with questions"), Study sets ("Many passages or moments, one answer sheet"), Live Document ("An interactive model and its prose, changing each other"), Search ("Find any topic or paper"), Premium ("From ₦1,500 · 3 or 6 months"), Create account ("Start free, keep your progress"), Account ("Progress and plan"), Progress ("Six months, subject by subject"). Escape closes; body scroll locks.
- **App main** leaves 6rem bottom padding for the tab bar; at `sm+` that padding disappears.
- **Reels/feed:** full viewport; top chrome padded around notch and nav; rail dot hit areas 20px; feed rail moves under the card on phones; slide body scrolls internally if tall.
- **Safe areas:** top nav top offset, app-main top padding, game/overlay paddings and sheets use `env(safe-area-inset-top/bottom/left/right)`; `viewport-fit=cover` in `app/layout.tsx`.
- **Sheets vs modals:** bottom sheets under 640px (preview, More, LiveDoc), centered modals at ≥640/560px.
- **Touch targets:** `.btn` min-height 44px, `.opt` 52–56px on phones, `.clip-chip`, `.trail-pill`, `.quiz-opt`, `.blank-token`, `.mock-chip` min 44px, `.rail-btn` 44×44px, close buttons 44px. Inputs/selects/textareas forced to 16px on phones.
- **Pointer:** `touch-action: manipulation` on buttons/links/role=button; transparent tap highlight.
- **Horizontal overflow:** body `overflow-x: clip`; long formulas scroll inside their own `overflow-x-auto no-scrollbar` containers (e.g. homepage equation); bento grids use `minmax(0, …)` to prevent blowouts.

### 8.3 Desktop feel

- Content sits in centred max-width containers with generous side padding; floating ink nav over paper; footer at bottom with `mt-20`.
- Hover states are visible on links, buttons, cards (lift), options (white face), chips/buttons; many touch-first controls still look good with hover because hover is a small enhancement.
- Multi-column layouts for discovery (homepage hero/sections, pricing, feature rail, study sets, LiveDoc, Progress, Admin, Mirror); single-column for reading/auth/account.
- Watch is a single full-frame column at every width; `min-aspect-ratio: 6/5` only lets cinema fill wide screens edge-to-edge without a quarter turn.

---

## 9. Accessibility & inclusive design

**Observed strengths**

- Global `:focus-visible` ring: `2.5px solid var(--ink)` with `2px` offset and 8px radius; larger 3px offset on `.btn`, `.chip`, `.opt`. Inputs in scoped systems define equivalent focus rings (LiveDoc focus styles, SVG handle stroke focus).
- Semantic HTML: `<nav aria-label="Main">`, `<nav aria-label="Primary">` for mobile, `<main>`, `<footer>`, `<section aria-labelledby>`, `<header>`, `<h1>`–`<h3>` hierarchy on main surfaces.
- Modals/sheets use `role="dialog" aria-modal="true"` and `aria-label`; Escape key closes More sheet and LiveDoc sheet; body scroll locks while open; backdrop click closes (close buttons stop propagation).
- Auth tabs use `role="tablist"`, `role="tab"`, `aria-selected`; plan picker uses `role="radiogroup"` + options; busy controls use `aria-busy`; SoundToggle uses `aria-pressed` + label/title; mobile tabs use `aria-current="page"`; charts expose `role="img"` with full text summaries where implemented (Admin chart bars).
- Colour is not the only signal for correctness in most learning flows: wrong picks stay visible with reasons, prediction gates show hit/miss text, badges carry words ("strong"/"weak"), chips say "Included with Premium"; lime vs outlined years has a text legend. Still, colour is a strong signal throughout, so future work should pair it with icon/text consistently.
- Contrast: ink/paper and ink/card-bg are very high; muted on paper is documented AA; orange small text uses `--zest-deep`; `prefers-contrast: more` darkens muted to `#57503f` and makes glass opaque.
- Reduced motion, reduced transparency and reduced contrast are supported at global + scoped levels; `prefers-reduced-motion` also stops smooth scroll and animations.
- Inputs are labelled in auth, LiveDoc and share forms with visible labels or `sr-only` labels; login fields have placeholders plus labels and autocomplete; mobile font-size 16px prevents iOS zoom.
- Language is plain, errors explain what to do next, and destructive/negative feedback is soft (`sfx("wrong")` low, non-punishing).
- Keyboard: all controls are native buttons/links/inputs where possible; chips/buttons have button semantics; SVG handles in LiveDoc are focusable; Watch has keyboard-accessible controls.

**Gaps / things to check when extending (honest notes)**

- Some icon-only controls use glyphs (e.g. play/notes icons) and rely on `aria-label`/`aria-hidden`; ensure every icon-only button has an accessible name, and don't rely on emoji rendering alone where meaning is critical.
- Focus trapping and focus restoration for every overlay were not verified uniformly across all custom sheets/modals; new overlays should explicitly trap Tab within the dialog and restore focus to the trigger on close.
- Several dark surfaces (Feed, cinema, chat) use translucent low-opacity cream text/overlays; check small metadata contrast on real devices and avoid going below the observed 0.6–0.68 alpha for meaningful text.
- The WhatsApp-like chat palette and some scoped accent palettes (LiveDoc pink/blue/violet, construct v3 cool neutrals) diverge from global tokens; keep contrast checked locally.
- Emoji/glyph labels can vary by platform; verify visual alignment on Android/iOS/Windows during QA.
- Motion: reels use mandatory scroll-snap; under reduced motion it switches to proximity, but vestibular comfort of very tall animated/video slides should be tested.
- Page `<title>` metadata exists per route; ensure new pages set concise titles in the `"{Page} — Past Graph"` pattern.

---

## 10. Voice, copy & microcopy

### 10.1 Voice attributes

| Attribute | Do | Don't |
| --- | --- | --- |
| Warm | "Keep this slip. The archive remembers every question you meet." | "Leverage your personalized learning journey." |
| Direct | "Start free. Your attempts and premium status follow you across devices." | "Unlock seamless synced experiences." |
| Exam-literate | "Every JAMB question, connected." / "The five newest years stay free forever." | Generic "courses" / "content library" talk |
| Quietly witty | "Surf, don't scroll.", "Practise, then wander.", "The room is closed." | Forced jokes, meme slang, exclamation-mark hype |
| Honest | "Premium flips only after our server verifies with Flutterwave — never from this page.", "claim checks, not answers", "the rail will not fake a thumbnail" | Fake urgency, fake counts, fake testimonials, placebo "AI magic" claims |
| Specific | Years 2000–2020 paid / 2021–2025 free, ₦1,500 / 3 months, ₦3,000 / 6 months, 43 local MP3s (30 classical + 13 jazz) | Vague "affordable", "huge library" |
| Respectful of Nigerian context | JAMB/UTME, O'level, ₦, "post-JAMB", local exam terms, "the full UTME season" | US/UK-only idioms or dollar pricing in copy |

### 10.2 Copy patterns & verbatim examples

- **Hero/headline formula:** short declarative sentence + full stop; often a contrast or mini-story.
  - "Every JAMB question, connected."
  - "Answers are built, not guessed."
  - "The page and the shot explain each other."
  - "Say what you want to master. Get a club built around it."
  - "One link. Every passage and moment."
  - "Two ways in. One full archive."
  - "See the graph move."
  - "Forty-three recordings for deep work."
- **Section kickers:** `PAST GRAPH · …` / uppercase mono with middle dot. E.g. `PAST GRAPH · THE FEATURE FILM`, `PAST GRAPH · MIRROR · PROJECTILE READING ROOM`, `PAST GRAPH · STUDY SET`, `THE MUSIC ROOM`, `STUDY SETS · OWNER INBOX`, `PAST GRAPH · OWNER CONSOLE`.
- **Buttons:** verb-first and concrete — "Start practising free", "Watch a timestamped explainer", "Open the stream", "Browse the index", "Try a constructive question", "Walk the graph feed →", "Play the walkthrough →", "Send a moment", "Get Premium — from ₦1,500", "Start free", "Unlock from ₦1,500", "Create account", "Sign in".
- **Auth specifics:** "Create account" / "Sign in"; "Start free. Your attempts and premium status follow you across devices."; "Your attempts and premium status follow you across devices."; "Continue with Google"; "or with email and password"; "Create an account with email and password and you're signed in right away — no email code. Google sign-in uses your Google account."
- **Empty states:** human, useful, never just "No data": "No video matches this cut. Try another subject, topic or search term."; "A quiet month"; "The bank didn't return questions for these topics right now. Try again in a moment, or talk it through in the chat."; "A real video will sit in this frame."; "This link is not open."
- **Error/loading states:** short and clear — "Loading…", "One moment…", "Opening Google…", "The paper bank didn't answer.", "The mock didn't open.", "The pool didn't load.", "The admin console is loading."; auth-specific guidance rather than raw codes (raw Supabase messages only appended inside a sentence when needed).
- **Premium/lock copy:** always honest about what is free vs paid and never charges without server verification. Free = 2021–2025; paid = 2000–2020 archive plus listed premium surfaces. "One payment, no renewal traps, no per-subject fees."
- **Sound/graph vocabulary:** slip, registry, archive, shelf, graph, rail, column, stream, trail, thread, station, club, room, bench, readout, portal, claim, anchor, wet (internal LiveDoc term; user-facing copy explains changes with highlights).
- **Tone in small details:** "No. 014 ✓", "MORE OF THE GRAPH", "Keep this slip.", "A quiet room is a setting, not a subject.", "The rest of the graph is still open."

### 10.3 Typography of copy (in UI)

- Sentence case for headings and body; Title Case for proper product features (Past Graph, Music Room, Live Doc, Study Sets, Mirror, Pathfinder, Sims Lab, Clubs, Wrapped, Premium).
- Full stops in headlines and short sentences; arrows `→` used as action suffix ("Walk the graph feed →", "Open the full Music Room →").
- Middle dot `·` in kickers and meta; em dash `—` for asides; en dash `–` for ranges (2000–2025, 2021–2025). Use proper Unicode characters; be aware some terminal logs display them as mojibake, so edit copy in UTF-8 editors.
- Numerals: comma thousands (`₦1,500`, `₦3,000`), naira sign no space; scores as `n/30` / `/400`; dates formatted locally in account.
- Avoid repeated exclamation marks, emoji in core copy (functional glyphs only), and jargon where a concrete noun exists.

---

## 11. Known inconsistencies & technical debt

These are real observations from the current code/CSS. They are documented so a designer/agent doesn't mistake a legacy remnant for an intentional rule. **Do not silently "fix" brand-level items without owner sign-off; match the surrounding surface or flag the divergence.**

1. **Legacy blue logo & app icons vs warm palette.** `components/Logo.tsx` hard-codes `fill="#0071e3"` (cool iOS blue) with white graph nodes. It appears in the top nav, footer, offline page and PWA/apple icons. Every other global surface is paper/ink/citrus/lime. The manifest/theme colour is correctly paper `#f5f0e4`.
2. **Pathfinder legacy accent styling.** Pathfinder has older accent choices that do not fully follow the citrus/lime token pairing; treat its existing styles as a legacy island until audited.
3. **LiveDoc scoped palette.** LiveDoc deliberately introduces pink/blue/violet annotation tokens inside `.ld-page` on top of paper/ink/citrus. It is the most colourful reading surface and does not use the global semantic green/red for predictions; its "wet"/AI/user grammar is unique to that product.
4. **Mirror local state colours.** Mirror uses `#2f7d5d` (right) and `#c4562c` (wrong) rather than global `--green` / `--red`, white `#fff` for the subject card (instead of `--card-bg`), and a darker portal/cinema palette. This is intentional to its instrument-like reading room, but it is a visual divergence.
5. **Clubs Chat WhatsApp skin.** The chat tab uses teal `#075e54`, beige `#efeae2`, dark `#111b21`, white bubbles and a Chat/Feed switcher that turns green in chat. It is intentionally familiar (WhatsApp vernacular) and intentionally breaks the Past Graph paper/ink system inside that tab.
6. **Construct v3 cool neutrals.** Construct v3 ("Multi-step feed") uses cooler neutral tile surfaces from its design reference alongside the paper palette; small temperature mismatch against the warm canvas.
7. **Music comment drift.** CSS comments still say "40-score" while the real library and UI are **43 recordings (30 classical + 13 jazz)**. Always derive counts from the data, never comments.
8. **Encoding artefacts in source comments/text.** Some older CSS/TS comments and docs contain mojibake sequences (for example garbled arrows/em dashes and `"REQ-033"` comment lines when rendered through Windows terminals). User-facing code is mostly clean; edit with UTF-8-aware tools and avoid copying mojibake into new copy.
9. **Duplicated tab/segmented-control styles.** At least four tab patterns exist (auth pill tabs via inline styles, `.share2-tabs`, `.progress-tabs`/`.recap` pills, admin tabs, dark `.film-room-tabs`/`.cinema-seg`). They look related but are implemented separately; choose the nearest surface rather than inventing a fifth.
10. **Provider copy drift in checkout.** `CheckoutSection.tsx` comments/copy describe Paystack as default and Flutterwave as the active hosted-checkout integration depending on env; the live project setup uses Flutterwave. Check which provider env is active and keep user-facing bank-transfer copy truthful to the provider actually shown. Never display "premium active" before server verification/webhook.
11. **Operator-facing auth copy can surface in the UI.** Some fallback error strings mention server settings ("Ask the site owner to add SUPABASE_SERVICE_ROLE_KEY…" / turn off "Confirm email"). While direct signup is correctly configured these should not appear; they are maintenance instructions leaking into product copy and should be replaced with a simpler user-facing retry message once the server bridge is guaranteed.
12. **Inline styles for key visual atoms.** The homepage, auth tabs/inputs, top nav and pricing Premium shadow use inline `style={{…}}` referencing CSS variables rather than utility classes. They work, but when restyling via CSS only, check inline styles too.
13. **Mobile top nav hides most destinations.** On `<sm` the top pill keeps logo, Music glyph and Account; full navigation relies on the bottom tab bar + More sheet. That is intentional for space, but new top-level destinations must be added in both `FlaggedNavLinks.tsx` and `MobileNav.tsx` (plus footer if relevant).
14. **Feature rail may show its honest empty state.** The homepage "feature film" rail displays real walkthrough videos when present in data; with none, it shows the "A real video will sit in this frame." slate instead of fake thumbnails. Any video/marketing mockup must not assume feature thumbnails exist unless they are actually seeded.
15. **Overlay accessibility is not uniform.** Escape/scroll-lock/aria-modal exist in many places, but focus trapping/restoration has not been verified across every overlay (see §9).
16. **Mixed button shapes in dense tools.** Global `.btn` is a pill (`980px`), while LiveDoc `.ld-btn` is a 12px-radius rounded rectangle with a hard offset shadow, and some dense tool buttons are 8–10px radius. On paper pages use global pills; inside Lab/LiveDoc tool panels the tighter rectangle reads as "instrument controls".
17. **Separate stylesheets mean separate media queries.** LiveDoc has its own responsive breakpoints (560/900/1020/420) and reduced-motion block; Clubs files have their own (900/820/640/420, 760, 520, 639, etc.). New global changes in `globals.css` do not automatically reach those scoped surfaces.
18. **`--bg-2` legacy token.** Auth tabs and other older markup still use legacy aliases (`--bg-2`, `--bg`) rather than `--paper-2`/`--paper`; values are identical. Prefer the new names in new code.

---

## 12. Implementation brief for another agent

### 12.1 Golden rules

1. **Read `app/globals.css` tokens first; never hard-code a new hex if a token exists.** Use `var(--paper)`, `var(--paper-2)`, `var(--card-bg)`, `var(--ink)`, `var(--zest)`, `var(--zest-deep)`, `var(--leaf)`, `var(--leaf-deep)`, `var(--line)`, `var(--muted)`, `var(--hairline)`, `var(--green)`, `var(--red)`.
2. **Paper canvas, ink outline, hard offset shadow.** New cards: `.card` or a scoped equivalent with `1.5px solid var(--line)`, 16–20px radius, `3px 4px 0 rgba(32,26,17,0.10)`. Don't introduce soft blurred card shadows (exceptions: sheets, cinema, Mirror portal, Pricing Premium glow, feature player).
3. **Three type roles.** `.display` (Bricolage 800, tight), body (Instrument Sans), `.mono` uppercase registry labels (Spline Sans Mono). Keep mono labels 8.5–11px with 0.06–0.14em tracking, uppercase.
4. **Headline voice:** short, concrete, full stop. If a headline could belong to any SaaS, rewrite it around a real object or action (slip, question, paper, video, rail, club, passage, shot, music).
5. **Accent discipline:** one primary citrus action per view; lime = free/selected/success; ink = primary neutral. Never use citrus as long body text or lime for warnings.
6. **Space and line length:** page shells with 24–42px top padding and ~90px bottom; body copy max 54–70ch; page heads max ~760–820px. Use `max-w-6xl` or surface-specific widths (1120/1160/1180/1240/1040).
7. **Reuse motion primitives** (`.pop`, `.rise`, `.pill-arrive`, `.pulse-dot`, button press scale) and honour reduced motion/transparency. Durations 120–340ms, ease-out.
8. **Reuse the bottom-sheet/modal grammar** (grip, dashed header, close circle 44px, border, radius, shadow, safe-area padding). Smoothly collapse to single column on mobile.
9. **Accessibility is part of the look:** focus-visible ink ring, 44px touch targets, 16px inputs on mobile, labels/aria, Escape close, no colour-only state, safe-area paddings.
10. **Copy is product.** Use exact figures (2000–2025, 2021–2025 free, ₦1,500/3 months, ₦3,000/6 months, 43 recordings = 30 classical + 13 jazz) from source/data. Never invent counts/testimonials/endpoints. Use UTF-8 punctuation.

### 12.2 Files & architecture map

| Concern | File(s) |
| --- | --- |
| Global tokens, primitives, most surfaces | `app/globals.css` |
| Feed fit overrides | `app/feed-fit.css` |
| Fonts + metadata + shell (nav/footer/overlays) | `app/layout.tsx`, `app/fonts/*.woff2` |
| Homepage | `app/page.tsx`, `components/FeatureRail.tsx` |
| Top/footer/mobile nav | `components/FlaggedNavLinks.tsx`, `FlaggedFooterLinks.tsx`, `AuthLinks.tsx`, `SoundToggle.tsx`, `MobileNav.tsx` |
| Logo & icons | `components/Logo.tsx`, `public/icons/*`, `public/manifest.webmanifest`, `app/icon.svg` if present |
| Auth UI | `components/LoginForm.tsx`, `AccountView.tsx`, `AuthProvider.tsx`; routes `app/login`, `app/signup`, `app/account`, `app/auth/callback` |
| Practice/reels/construct | `components/PracticeApp.tsx`, `StepScene.tsx`, `Stage3D.tsx`, `FeedApp.tsx`, `lib/step-moves.ts`; routes `/practice`, `/feed`, `/steps` |
| Video/watch/cinema | `components/Watch*`, `VideoStage.tsx`, `VideosIndex.tsx`, `ArticlesIndex.tsx`, `ArticleView.tsx`; routes `/videos`, `/articles`, watch routes |
| Music & study ambience | `components/MusicRoom.tsx`, `StudyAmbience.tsx`, `lib/ambience.ts`, `app/music` |
| Mirror | `components/mirror/MirrorLab.tsx`, `app/mirror/page.tsx`, `globals.css` Mirror block |
| Study sets/share | `components/ShareSetComposer.tsx`, `ShareSetView.tsx`, `ShareSetInbox.tsx`, `ShareSetOwner.tsx`, `ExternalShareComposer.tsx`; routes `/shares*`, `/share` |
| LiveDoc | `app/live-document/livedoc.css`, `components/live-document/*`, `lib/livedoc/*`, `docs/live-document-guide.md` |
| Clubs/chat/feed | `app/clubs/clubs.css`, `goal.css`, `workspace.css`, `components/Club*.tsx`, `ClubsHome.tsx`, docs `roleplay-*`, `collaboration.md` |
| Literature | `app/literature/literature.css`, `components/Literature*.tsx` |
| Progress/Recap/Admin | `components/ProgressApp.tsx`, `RecapApp.tsx`, `AdminApp.tsx`, relevant CSS blocks |
| Pricing/checkout | `app/pricing/page.tsx`, `app/pricing/success/page.tsx`, `components/CheckoutSection.tsx`, `lib/plans.ts` |
| Pathfinder/Sims/Search/Beat/Ask | `components/PathfinderApp.tsx`, `SimsLab.tsx`, `Sim.tsx`, `SearchApp.tsx`, `BeatApp.tsx`, `CollabAsk.tsx`, `CollabComposer.tsx` |
| Settings/data docs | `TODO.md`, `docs/request-log.md`, `docs/master-backlog-2026-12-11.md`, `docs/payments-auth-dashboard-setup.md`, `docs/music-library.md`, `docs/ambience-tracks.md`, `docs/mirror-research.md` |

### 12.3 Step-by-step page recipe

1. **Pick the container:** marketing/index pages `max-w-6xl px-5 sm:px-8` (or custom 1120–1240px), reading/auth `max-w-2xl`/`max-w-md`, dense tools `max-w-[1180px]`.
2. **Header block:** mono kicker (optional, `--zest-deep` or muted) → H1 `.display` (34–44px inner pages, 44–72px homepage, 38px auth) → muted sub max 54–68ch → optional badges/chips row.
3. **Primary object:** if the surface has an artifact (slip, card, canvas, readout, chat room, track row), make it the hero of the layout with a 1.5px ink border and hard offset shadow (or white subject card in Mirror's case).
4. **Layout grid:** use 2 columns on desktop (ratios from existing surfaces: hero 1.08/0.92, constructive 1.05/0.95, Mirror 0.92/1.08, Progress 1.55/1, Share2 1fr/380px); Watch stays one full-frame video column with popups/sheets over it. Collapse to one column under 760-900px. Use `minmax(0, …)` and `min-width: 0` on grid children.
5. **States:** design default, hover/focus, active/pressed, disabled/busy, loading, empty, error, locked/premium, success. Copy for each from §10; empty states must be specific and useful.
6. **Mobile:** stack, bottom-sheet any overlays, ensure bottom padding clears the tab bar, inputs 16px, controls ≥44px, no horizontal overflow. Add `aria-*` and keyboard handlers (Escape, Enter/Space, arrow keys where appropriate).
7. **Dark surfaces only when the concept demands it** (Feed, cinema, player/portal, chat tab, ink bands inside Progress/Recap/Admin). Use cream text with alpha and lime/citrus accents; don't flip whole pages to generic dark mode.
8. **QA checklist:** 320/360/390/768/1024/1440 widths; prefers-reduced-motion/transparency/contrast; keyboard-only pass; voice/copy facts; no console errors; no fake data; no broken flags.

### 12.4 Do / Don't quick sheet

| Do | Don't |
| --- | --- |
| Use cream `#f5f0e4` / card `#fffcf3` backgrounds | Use pure white pages or grey SaaS canvases |
| Use 1.5px ink borders + hard 2–6px offset shadows | Use soft, large drop shadows on cards |
| Use Bricolage `.display` with tight tracking | Set headlines in body font or loosen leading |
| Use mono uppercase kickers with `·` | Use long uppercase sentences in mono |
| Use citrus for primary/live/attention, lime for free/selected/earned | Use purple/blue gradients; sprinkle citrus everywhere |
| Pull copy and numbers from data/source | Invent counts, prices, features, testimonials |
| Reuse slip/sticker/chip/spark/rail motifs sparingly | Add stickers, barcodes or tape to every card |
| Let sheets rise from the bottom on mobile | Float tiny centered modals on phones |
| Test states and accessibility | Leave colour as the only state signal |

### 12.5 Proposed extension: brand refresh of the logo (optional)

> **Proposed — not implemented.** If the owner wants the logo to match the warm system without changing the shape, re-colour the SVG tile from `#0071e3` to `var(--ink)` (or `var(--zest)` for a bolder sticker mark) and keep the white graph path/nodes; regenerate PWA icons from the same SVG; keep `theme_color`/`background_color` `#f5f0e4`. Do **not** ship this as part of unrelated work — the blue logo is the current live brand and the auth/payment surfaces use it.

### 12.6 Proposed extension: shared primitives to extract (optional)

> **Proposed — not implemented.** Future cleanup could extract: `PillTabs` (auth/share2/progress), `BottomSheet` (More/preview/LiveDoc), `SheetHeader`, `Field` (auth/share/LiveDoc), and a `Kicker` component. Until then, copy the nearest observed pattern rather than adding a new variant.

---

## 13. Video / motion brief

> **Status: creative proposal.** The product facts, copy, colours and UI shown below are real (observed in §2–§6). The edit, shot design, timings, voiceover and music direction are proposals for a video team/agent. Verify the live UI at production before capture, and never show real user emails, admin data or secrets.

### 13.1 Creative concept: "From paper slip to living graph"

**Logline:** *A JAMB past-question slip comes alive — one question opens into a connected graph of videos, simulations, articles, clubs and notes, all on warm paper with ink-black chrome and citrus/lime highlights.*

**Why this works:** it makes Past Graph's two defining ideas physical and visible in the first five seconds:

1. **The exam registry:** cream paper, exam slip, barcode, serial number, mono labels, stickers.
2. **The living graph:** one question and its live column; one page and its shot explaining each other; one link carrying every passage and question.

**Visual mnemonic:** a **lime sticker** and a **citrus dot** are the "alive" signals. The video starts with a paper slip on a desk and ends with the graph glowing through citrus/lime interactions on real screens. No blue-purple tech gradients, no generic stock "students smiling at laptop" footage except optional brief human texture if authentic.

**Tone:** warm, confident, curious, a little playful. Editorial pacing: deliberate open, quickening middle, calm confident end card.

**Suggested titles:**

- "Every JAMB question, connected."
- "From a paper slip to a living graph."
- "Past Graph in 60 seconds."

### 13.2 Look & feel (art direction)

- **Canvas colours:** paper `#f5f0e4`, paper-2 `#eee7d7`, card `#fffcf3`, ink `#201a11`, citrus `#ff6320` (deep `#e14f10`), lime `#c8f55b` (deep `#a5d63c`), muted `#6b6353`. Only dark scenes: Feed, cinema, Mirror portal.
- **Live-action/prop palette:** cream/off-white paper, black marker/ink, lime highlighter tape/stickers, orange sticker dots, a black keyboard/phone, warm wood or matte dark desk. Avoid pure white studio sweep.
- **Lighting:** warm daylight 3200–4000K, gentle side window light, soft natural shadows; keep paper texture visible. Don't crush blacks on screen captures or make it moody teal.
- **Grade:** warm highlights, slight contrast, low saturation except citrus/lime UI accents; fine film grain (subtle, optional); no heavy filters.
- **Typography in overlays:** Bricolage Grotesque (from `app/fonts/bricolage-grotesque.woff2`) for big statements in ink on paper or paper on ink; Instrument Sans for supporting lines; Spline Sans Mono for labels/kickers/timestamps in uppercase with tracking and `·` separators. Use the actual zesty underline/citrus dot/lime sticker motifs — don't invent a second brand font.
- **Motion:** paper-slip slide/tilt, sticker "stamp" pop, dashed tear-line wipes, pill snaps, citrus dot pulse, scroll-snap vertical movement, cursor/tap indicators. Cuts match UI motion curves; use snappy 6–10 frame ease-out settles. Avoid exaggerated 3D phone spins, floating glass blobs, particles, or neon glow.
- **UI capture rule:** show actual product UI as much as possible. Where mockups are needed, rebuild them with the real tokens and mark them as illustrative internally; do not invent fake metrics (no "1M students", no fake user counts/testimonials).
- **Logo note:** the live logo is the legacy blue tile. Either show the real UI logo as-is for honesty, or crop/use type-only "Past Graph" lockup + paper/ink sticker in custom graphics. Do not claim a redesigned logo exists unless it has shipped.
- **Aspect ratios & masters:** 16:9 master 1920×1080 (or 4K); 9:16 vertical 1080×1920; optional 1:1 1080×1080. Frame rate 24 or 30fps; UI screen recordings at 60fps for smooth scroll capture, conformed to master. Burned-in captions for social + SRT sidecar.
- **Voice:** warm Nigerian English or neutral Nigerian-accented English, conversational, not announcer-hyped; mid-tempo (~135–145 words/min). If no VO, use kinetic type + real product microcopy + music/SFX.

### 13.3 Music & sound design (proposed)

- **Bed:** minimal warm groove: soft mallet/thumb-piano or muted electric piano + dry percussion clicks/brush, 90–100 BPM; or an original soft piano/lo-fi piece. The Music Room ships local classical/jazz MP3s; if using any track, confirm licence/credit via `public/music/CREDITS-jazz.txt` and `docs/music-library.md` before publishing. Do not use unlicensed commercial music.
- **SFX vocabulary mirrors product sounds (`lib/sfx.ts`):** dry `tick` on text/key step, warm two-note `correct` lift, soft 3-note `complete` on price/end card, tiny `open` sweep on sheets/portals, low `lock` for premium archive beat if shown. Use sparingly, mixed low, synced to the visual event.
- **Texture:** subtle paper slide/swish on slip entrance, marker/sticker press, soft UI taps. No whoosh on every cut, no loud riser, no alarm-like errors.
- **Mix:** dialogue/VO upfront; music under at −18 to −22 LUFS relative; SFX accents low; loudness target −14 LUFS for social, true peak below −1 dBTP. Duck music under VO.

### 13.4 60-second master script (16:9 / adaptable to 9:16)

| Time | Picture (real UI or prop) | On-screen text / super | Audio / VO (proposed) |
| --- | --- | --- | --- |
| 0:00–0:04 | Top-down warm desk. Cream exam slip slides in, barcode/serial catch light. A lime sticker **stamps** on the corner, then a citrus sticker "No. 014 ✓". | `EVERY JAMB QUESTION, CONNECTED.` (Bricolage, big, ink) | Paper swish + soft stamp thump + `tick`. VO: "This is a Past Graph slip." |
| 0:04–0:10 | Cut to real homepage (1920 desktop + phone crop): hero "Every JAMB question, connected.", exam slip, then year rail 2000–2025 where **2021–2025 lime chips light up in sequence**. | `2000 → 2025 · 26 YEARS` / `2021–2025 FREE` | VO: "Twenty-six years of JAMB and UTME questions — the newest five years free, forever." Soft bed begins. |
| 0:10–0:20 | Phone screen capture: Practice full-screen reel. One question; tap an option → correct green state + explanation; then a constructive question: step tiles → pick next step → stage/video of equation assembling → segments fill. Use cursor/tap dots and a lime outline. | `ONE QUESTION, FULL SCREEN` → `ANSWERS ARE BUILT, NOT GUESSED.` | UI ticks; `correct` chime on right pick. VO: "Answer one question, and its live column follows — videos, sims and articles threaded to the exact topic you're touching. Where it helps, you build the answer step by step." |
| 0:20–0:29 | Watch screen: video playing; timestamp pill docks below; tap it → related moment opens in a popup over the player (centered on desktop, bottom sheet on a phone); quick cut to phone **cinema rotation** (content turns landscape) showing one full-frame video with clock timestamp button, prev/next and Back controls. | `SURF, DON'T SCROLL.` / `TAP A MOMENT` | Docked-pill pop (`pill-arrive`) + `tick`. VO: "Reach a timestamp and a pill docks under the player. Tap it and the matching moment opens over the video. On a phone, cinema turns the page." |
| 0:29–0:36 | Quick dark-mode contrast: **Feed** slide with right-hand rail, then **video deck** swipe (active card enlarges, lime dot widens), then **Study sets** screen: one link with passage + questions, selected row lime inset. | `THE GRAPH, AT FULL SCREEN` / `ONE LINK. EVERY PASSAGE AND MOMENT.` | Swipe/click SFX; bed adds a little energy. VO: "Or surf the graph at full screen — question by question, clip by clip. Send a reading or a lecture, with the questions in place." |
| 0:36–0:45 | **Mirror** screen: prediction gate card ("At what angle is the range greatest?"), click 45° (button lime), shot animates; drag an orange slider; readout sentences re-highlight orange words; dashed orange connector draws to the shot; click a claim → dark portal opens. | `THE PAGE AND THE SHOT EXPLAIN EACH OTHER.` | Soft `open` sweep on portal; slider ticks. VO: "In the Projectile Reading Room, the page and the shot explain each other. Change the model — the prose changes with it, and every claim can be checked." |
| 0:45–0:53 | Fast, elegant montage in split tiles: **LiveDoc** (drag handle, pink/pale-blue sentence highlights, wet blue numbers), **Clubs** chat + feed (teal chat bubble, then paper club feed), **Music Room** (ink now-playing card, lime Play, local rows), **Literature** shelf/reader, **Progress/Recap** stats. Keep each tile readable for 1.5–2s; mostly light paper, one dark feed/portal flash. | `NOTES THAT MOVE` · `CLUBS & CHAT` · `43 LOCAL RECORDINGS` · `YOUR PROGRESS, WRAPPED` | VO: "Keep a live document. Join a club. Put on a local recording for deep work. Watch six months of progress turn into a recap worth keeping." |
| 0:53–0:60 | **Pricing** page: Free card left, Premium card right with citrus glow; plan picker toggles lime; cut to Account/Progress confirmation; end card on paper: type wordmark "Past Graph", line "Every JAMB question, connected.", URL `past-graph.salaudeenramadan8.workers.dev`, stickers "26 years back"/"Through 2025". | `TWO WAYS IN. ONE FULL ARCHIVE.` / `FREE · 2021–2025` / `₦1,500 / 3 MONTHS · ₦3,000 / 6 MONTHS` / `START FREE →` | Soft `complete` arpeggio on end card. VO: "Two ways in, one full archive. Start free at Past Graph — every JAMB question, connected." Music resolves. |

**Total VO:** ~145 words → about 55 seconds at a relaxed pace; trim to ~125 words if adding pauses.

### 13.5 30-second cutdown (for Reels/TikTok/Shorts/YouTube pre-roll)

| Time | Picture | Text / VO |
| --- | --- | --- |
| 0–3s (hook) | Fast close-up: sticker stamps "FREE ENTRY" / slip barcode; pull back to homepage hero. | `EVERY JAMB QUESTION, CONNECTED.` VO: "Twenty-six years of JAMB questions — connected." |
| 3–10s | Phone Practice reel → constructive step → stage; lime/citrus feedback. | `2021–2025 FREE` / `ANSWERS ARE BUILT.` VO: "Answer one, and videos, sims and articles follow the exact topic." |
| 10–17s | Watch split + docked pill (2s) → Mirror slider + readout highlight (3s) → Study sets (2s). | `THE PAGE AND THE SHOT EXPLAIN EACH OTHER.` VO: "Video beside sim. Prose that moves with the model. One link for every passage and question." |
| 17–24s | Rapid tiles: LiveDoc → Clubs → Music Room (lime play) → Recap stats. | `NOTES · CLUBS · MUSIC · PROGRESS` VO: "Live documents, clubs, local music, and a wrapped recap of your month." |
| 24–30s | Pricing Premium card + plan toggle → end card paper with URL. | `TWO WAYS IN. ONE FULL ARCHIVE.` `START FREE →` VO: "Start free at Past Graph." |

### 13.6 15-second vertical cutdown

- **0–2s hook:** vertical close-up of slip + stickers; big kinetic type "EVERY JAMB QUESTION, CONNECTED."
- **2–6s:** vertical phone Practice reel (one question) quick cut to a constructive step tile with lime/citrus.
- **6–10s:** Watch timestamp pill → split/cinema; one-second flash of Mirror readout highlighting.
- **10–13s:** three fast tiles: Study sets "One link." → Music lime Play → Progress ink stat band.
- **13–15s:** end card paper + URL + "Start free." + citrus dot pulse / `complete` chime.
- Keep all text inside 9:16 safe zones (top 250px / bottom 350px reserved for platform UI); use native captions.

### 13.7 6-second bumper / loop

- Loopable 6s: paper slip slides in from left, tear line wipes to phone showing one question → answer correct (green + `correct` lift) → citrus line shoots to a video tile, sim tile, article tile popping in a row like the "live column"; cut back to slip with lime sticker stamped. Text: "Every JAMB question, connected." End URL small. Perfect for YouTube bumpers / channel intro / paid social hook.

### 13.8 Storyboard shots & capture checklist

**Prop/live-action plates (proposed):**

1. Top-down desk: blank cream paper, black pen, lime highlighter, orange round stickers, printed slip prop matching the CSS slip (perforation, barcode, serial "NO 2025-0748-014", "FREE ENTRY" ink stamp, "No. 014 ✓" citrus sticker). Shoot at 4K, 25/50fps for slow push-ins; warm window light.
2. Sticker stamp macro: lime/citrus sticker pressed on/peeled off paper (for transitions/sound sync).
3. Paper/tear-line wipe plate: black paper with dashed tear line or cream paper with tear edge, used as a transition matte.
4. Optional human texture (only if authentic and consented): hands holding phone with Practice reel, thumb tapping option; side of face in warm light — no staged laughing/stock posing.

**Screen recordings (must be real, clean data):**

1. Homepage desktop: hero + slip + year rail (make 2021–2025 lime chips visible) + scroll to feature rail/two doors (avoid showing empty feature rail unless intentionally using its honest slate).
2. Homepage mobile / Practice reels: full-screen question, option tap → correct state, explanation; one constructive question step sequence with stage; keep flow real and load times trimmed in edit (note in comments if sped up).
3. Watch: docked timestamp pill → timestamp sheet and immediate popup over full-frame video, plus phone cinema rotation with clock/prev-next/Back controls.
4. Feed: one question slide + right rail; video deck swipe.
5. Mirror: prediction gate → 45° → slider drag → sentence highlight change + dashed connector → portal.
6. Study sets composer/viewer: selected question lime inset, title "One link. Every passage and moment."; or viewer.
7. LiveDoc: drag handle → readout numbers wet blue → prose sentence highlight pink/blue; click claim.
8. Clubs: chat room with teal header/bubbles (blur/use demo messages; no real user data) → Feed tab paper.
9. Music Room: ink now-playing card, lime Play button press, filters/rows; optional ambience pill.
10. Progress/Recap: ink stat band, sparkline selection, recap cards; Account wrapped card optional (hide email).
11. Pricing: Premium card, plan picker toggle lime, "Why two prices?" cards; end card asset.

**Privacy/legal:** use a demo account and fictional name/email; hide or blur billing details, phone status bar notifications, personal data, admin console (unless owner-approved demo data; never show real user rows/secrets). Clear any third-party music rights. YouTube thumbnails/embeds in Watch footage are third-party content — prefer showing Past Graph's own UI chrome with neutral/cleared example or accept standard embedding rules; avoid implying endorsement.

**Capture settings:** clean browser at 100% zoom, 1920×1080 (desktop) and 390×844 or 430×932 (mobile); hide bookmarks/extensions, disable notifications, use a calm cursor size, capture at 60fps; record both light-paper and dark-feed surfaces in separate passes so grading stays consistent.

### 13.9 Edit & motion notes

- **Cutting rhythm:** 0–4s slow/held (slip), 4–36s cuts every 2–4s synced to VO phrases/beats, 36–45s slow slightly for Mirror so the idea lands, 45–53s montage 1–1.5s per tile, 53–60s calm end card.
- **Transitions:** match-cut slip → UI card; dashed tear-line wipe; pill-snap zoom (scale 0.96→1 with citrus dot); vertical slide for reels; paper slide for sections. Use 2–3 transition types max, never star wipes/glitch.
- **Kinetic type:** Bricolage 800, tight tracking, 1–3 words per line; labels in Spline Mono with `·`; put text on cream lower-thirds cards with ink outlines or directly on paper scenes; avoid covering UI hotspots/captions. Use the product's own copy where possible ("Answers are built, not guessed.", "Surf, don't scroll.", "The page and the shot explain each other.").
- **Cursor/touch indicators:** custom minimalist ink cursor with citrus click ring or soft citrus tap dot; no giant arrow graphics. Speed-ramp long scrolls, keep tap feedback visible for ~0.6s after each action.
- **Colour pops:** when a lime/citrus UI element activates, optionally let a matching sticker/dot animate in frame as a motif — do not tint the whole UI artificially.
- **End card:** paper background, subtle radial citrus glow top-left like the feature rail, ink type "Past Graph", line "Every JAMB question, connected.", URL in mono, two stickers ("26 years back" / "Through 2025"). If a QR code is added, point to the live site only after confirming URL.
- **Accessibility of video:** high-contrast captions, no flashing >3Hz, essential text also spoken or burned in, legible on mobile (min ~28–32px at 1080p for key supers; larger for 9:16).
- **Thumbnail:** paper background, exam slip slightly tilted, lime sticker "FREE 2021–2025", citrus sticker "Connected.", bold ink headline "Every JAMB question, connected.", small product UI strip along bottom; ensure text readable at 320×180.

### 13.10 Sample VO script (60s, clean read)

> "This is a Past Graph slip. Twenty-six years of JAMB and UTME questions — the newest five years free, forever. Answer one question, and its live column follows: videos, sims and articles threaded to the exact topic you're touching. Where it helps, you build the answer, step by step. Reach a timestamp and a pill docks under the player. Tap it — the matching simulation opens beside the video. On a phone, cinema turns the page. Or surf the graph at full screen, question by question, clip by clip. Send a reading or a lecture, with the questions in place. In the Projectile Reading Room, the page and the shot explain each other. Change the model — the prose changes with it, and every claim can be checked. Keep a live document. Join a club. Put on a local recording for deep work. Turn six months of work into a recap worth keeping. Two ways in, one full archive. Start free at Past Graph — every JAMB question, connected."

### 13.11 Deliverables list for the video agent

- `past-graph_brand-film_60s_16x9.mp4` (H.264 high, AAC 320k, −14 LUFS) + clean version without captions + `.srt`.
- `past-graph_brand-film_60s_9x16.mp4` and `9x16_clean.mp4` (platform-safe areas) + `.srt`.
- `past-graph_cutdown_30s_16x9.mp4`, `past-graph_cutdown_30s_9x16.mp4`.
- `past-graph_teaser_15s_9x16.mp4`.
- `past-graph_bumper_6s_loop.mp4`.
- Thumbnail `past-graph_thumbnail_1280x720.(png|jpg)` and vertical cover `1080x1920`.
- Project file (Premiere/Resolve/AE/Figma) + asset pack (slip prop SVG/PNG, sticker PNGs, fonts referenced from repo, colour script, music/SFX cue sheet, music licence note).
- Shot log marking which screen recordings contain sped-up/trimmed loading and which data is demo.

### 13.12 Video do / don't

| Do | Don't |
| --- | --- |
| Lead with the paper slip + sticker/CNC craft + real UI | Open with a generic laptop/stock office shot |
| Keep cream warm; let citrus/lime pop | Cool blue tech grade, neon/cyberpunk, purple gradients |
| Show real interactions and product copy | Fake features, fake metrics, fake testimonials, fake admin rows |
| Use actual Music Room tracks only if cleared | Use trending commercial audio without licence |
| Keep UI text legible; slow where the idea is complex (Mirror, LiveDoc) | Spin phones fast, blur UI, cut every 0.5s for 60s |
| Pair SFX with real events; warm restrained sound | Loud whooshes, air-horn error buzz, constant riser |
| Use Bricolage/Instrument/Spline Mono | Substitute Inter/Roboto or random luxury serif |
| Include captions + vertical cut with safe zones | Crop 16:9 to 9:16 and chop off UI/labels |

---

## 14. Asset, route & code index

### 14.1 Routes (top-level directories under `app/`)

`/` (home) · `/account` · `/admin` · `/articles` (+ article routes) · `/ask` · `/auth/*` (callback) · `/beat` · `/clubs` · `/clubs/[slug]` · `/feed` · `/literature` · `/literature/[slug]` · `/live-document` (+ document routes) · `/login` · `/mirror` · `/music` · `/offline` · `/pathfinder` · `/practice` · `/pricing` · `/pricing/success` · `/progress` · `/recap` · `/s/*` (shared links) · `/search` · `/share` · `/shares` (+ study-set routes) · `/signup` · `/sims` (+ sim routes) · `/steps` (redirects to/feeds `/feed`) · `/videos` (+ watch routes) · `/api/*` route handlers.

### 14.2 Fonts (`app/fonts/`)

- `bricolage-grotesque.woff2` (76,888 bytes) → `--font-bricolage` → `--font-display`
- `instrument-sans.woff2` (57,332 bytes) → `--font-instrument` → `--font-body`
- `spline-sans-mono.woff2` (36,476 bytes) → `--font-spline` → `--font-mono`

### 14.3 Brand & PWA assets

- `components/Logo.tsx` — inline 32×32 SVG (legacy blue `#0071e3` tile, white graph path and nodes).
- `public/manifest.webmanifest` — name "Past Graph — Every JAMB question, connected", short_name "Past Graph", standalone, orientation any, background/theme `#f5f0e4`.
- `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`.
- `public/sw.js` — service worker; `components/RegisterSW.tsx`.
- `public/_headers` — Cloudflare Pages/Workers static headers.
- `app/offline/page.tsx` — offline state inside a slip.

### 14.4 Audio assets

- `public/music/classical/01…30-*.mp3` — 30 solo classical piano tracks (Satie, Chopin, Debussy, Beethoven, Schumann, Fauré, Rachmaninoff, Liszt, Mendelssohn, Tárrega, Bach, Grieg, Tchaikovsky, Brahms, Joplin, Schubert — filenames carry the canonical list).
- `public/music/jazz/01…13-*.mp3` — 13 slow jazz lead-sheet backings.
- `public/music/CREDITS-jazz.txt` — jazz credits/licence notes.
- `docs/music-library.md`, `docs/ambience-tracks.md` — library documentation.
- Sound effects are synthesized in `lib/sfx.ts` — no audio asset files.

### 14.5 Key docs cross-reference

- `docs/payments-auth-dashboard-setup.md` — env vars, Supabase/Cloudflare/Flutterwave dashboard setup.
- `docs/flutterwave-setup.md`, `docs/cloudflare-setup.md` — provider/deploy setup.
- `docs/live-document-guide.md` — LiveDoc model/prose/prediction system.
- `docs/mirror-research.md` — Mirror design/research basis.
- `docs/collaboration.md`, `docs/roleplay-api.md`, `docs/roleplay-engine.md` — shared links/study sets/clubs.
- `docs/music-library.md`, `docs/ambience-tracks.md` — Music Room and study ambience.
- `docs/master-backlog-2026-12-11.md`, `TODO.md`, `docs/request-log.md` — product backlog, working ledger, request history.
- `docs/coverage-2026-12-11.md` — content coverage snapshot.

### 14.6 CSS section map (global `app/globals.css`)

| Lines (approx.) | Block |
| --- | --- |
| 1–111 | Imports, tokens, base, mobile target rules, `.app-main`, `.display`, focus |
| 112–137 | Materials `.glass`, `.glass-ink`, reduced transparency/contrast |
| 138–314 | Buttons, cards, slip/tear/barcode, stickers, chips, links, sound toggle, pill links, scroll fade |
| 315–389 | Options/states, entrance utilities `.pop/.rise/.pill-arrive`, pulse, reduced motion |
| 390–523 | Question stream reels |
| 524–696 | Videos: watcher, tools, split divider, timestamp trail, docked pill, side pane |
| 697–842 | Connected-content preview sheet |
| 843–929 | Mobile tab bar + More sheet |
| 930–1017 | Construct terminal + world |
| 1018–1140 | Feed dark, rail, captions, pills |
| 1111–1140 | Feed tight body + clip chips |
| 1141–1438 | Video deck `.vdeck` |
| 1439–1780 | Construct v2/v3, watcher notes, retrieval popups, return thread, annotation blanks, mock panel |
| 1779–2031 | Stage HUD, construct steps, solved card/log |
| 2032–2308 | Study ambience + library + offer |
| 2309–2478 | Field kit / sim lab cards |
| 2479–2924 | Collaboration: compose, owner inbox, recipient page, article ask |
| 2925–3092 | Backlog recap / wrapped styles |
| 3093–3260 | Reading annotation highlights, club catalogue/detail, six-month progress (plus later blocks) |
| 3261–3583 | Club catalogue, detail, progress specifics |
| 3584–3834 | Admin console |
| 3835–4180 | Committee room / goal-club systems |
| 4180–4447 | Plan picker, pricing plan list, checkout, manual transfer, admin-adjacent plan UI |
| 4448–5505 | Feature rail, wrapped/cinema, Mirror, share composer |
| 5506–6082 | External share composer |
| 6083–7088 | Study sets (share2), reader/annotation/collab v2 styles |
| 7089–8733 | Cinema pure-video layout, prompts, Mirror portals/matrix, more wrapped/cinema variants |
| 8734–9056 | Step feed responsive/overrides + final blocks |

(Line boundaries are approximate reading aids; always search selector names in the file.)

### 14.7 Token quick-copy (for new stylesheets)

```css
:root {
  --paper: #f5f0e4;
  --paper-2: #eee7d7;
  --card-bg: #fffcf3;
  --ink: #201a11;
  --zest: #ff6320;
  --zest-deep: #e14f10;
  --leaf: #c8f55b;
  --leaf-deep: #a5d63c;
  --line: #201a11;
  --muted: #6b6353;
  --hairline: rgba(32, 26, 17, 0.16);
  --green: #1e9e4a;
  --red: #e5484d;
  --font-display: var(--font-bricolage), system-ui, sans-serif;
  --font-body: var(--font-instrument), system-ui, sans-serif;
  --font-mono: var(--font-spline), ui-monospace, monospace;
}
```

---

*End of guide. Snapshot 2026-12-30. Keep this document in sync with `app/globals.css` and scoped stylesheets whenever surface styling changes; if a detail here conflicts with source, source wins — and update the guide.*

