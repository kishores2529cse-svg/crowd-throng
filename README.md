# Crowd Throng

A mobile-first festive parking puzzle built with React, Vite, TypeScript, Framer Motion, and `canvas-confetti`. Works fully offline as an installable PWA and saves progress locally in `localStorage`.

## Features

- **Pure, deterministic game engine** (`src/engine/`) separated from React UI.
- **100 unique, solvable levels** seeded by level number (`seed = levelNumber`):
  - **24 distinct shape mask templates** (Pine Tree, North Star, Warm Heart, Jingle Bell, Gift Box, Snowflake, Candy Cane, Holly Wreath, Nordic Cross, Ice Diamond, Frost Spiral, Sleigh Zigzag, Hourglass, Santa Crown, North Arrow, Candy Stripes, Window Frame, Crescent Moon, Snowman, Winter Mitten, Stocking, Elf Cabin, Twin Peaks, Festive Tiles).
  - Varied by rotation (`0°/90°/180°/270°`), horizontal mirroring, arrow direction patterns, and density.
  - Neighbouring levels never repeat the same template, and all 100 occupied-cell layouts are guaranteed unique.
  - Difficulty ramps smoothly: **3 → 8 colours**, **6 → 36 sleighs**, **5×5 → 8×8 grids**, dock window **k = 1 → 4**.
  - Every 10th night is a **Blizzard** boss level with heavier swirling snow and frosty styling.
- **Core gameplay**:
  - Tap any sleigh with a clear path along its arrow to drive it to the 5-slot dock (blocked sleighs shake).
  - Shows the next **20 elves** and total remaining count. Matching front elves auto-board the earliest-docked sleigh of the same colour; full sleighs fly away.
  - Colour-blind geometric symbol on **every** sleigh and elf.
- **Boosters (once per level)**:
  - **Undo** — revert the previous move (also rescues a jammed dock).
  - **Shuffle** — shuffles remaining sleigh colours **only when verified solvable by the built-in solver** (otherwise hidden).
  - **+1 Dock** — unlocks a temporary 6th dock slot.
- **Stars**: `3★` with no boosters, `2★` with 1 booster, `1★` with 2+ boosters.
- **Screens & Polish**: Home with falling snow, 100-night winding vertical roadmap across 10 themed zones with auto-scroll & Santa marker, Game screen, Win/Lose modals with confetti, 3-step tutorial on Night 1, and Web Audio sound effects with mute toggle.
- **Offline PWA**:
  - `vite-plugin-pwa` with `registerType: "autoUpdate"`.
  - Locally bundled Fredoka & Nunito fonts (`@fontsource`) precached by Workbox.
  - Real generated PNG icons (`180`, `192`, `512`, `512 maskable`).
  - Native **Install App** button when supported + iOS **Add to Home Screen** hint.

## Scripts

```bash
npm install        # Install dependencies
npm run dev        # Start local Vite dev server
npm test           # Run Vitest suite (verifies all 100 levels are unique & winnable)
npm run icons      # Regenerate PNG icons into public/icons/
npm run build      # Type-check, bundle, and build offline PWA into dist/
npm run preview    # Preview the production build locally
```

## Deploy to Vercel

This project is a static Vite SPA ready for zero-config Vercel deployment (`vercel.json` is included for SPA rewrites and fresh service worker / manifest headers).

### Option 1: Git Integration (recommended)

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Confirm settings (auto-detected):
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **Deploy**.

### Option 2: Vercel CLI

```bash
npm install -g vercel
vercel            # Preview deployment
vercel --prod     # Production deployment
```

## Architecture

- `src/engine/types.ts` — Core types
- `src/engine/colors.ts` — 8 accessible holiday colours + unique symbol mappings
- `src/engine/rng.ts` — Deterministic Mulberry32 PRNG
- `src/engine/templates.ts` — 24 grid shape masks + rotation/mirror transforms
- `src/engine/engine.ts` — Pure rules, docking, auto-boarding, boosters, and bounded DFS solver
- `src/engine/generator.ts` — Deterministic 100-level builder & 10 zone definitions
- `src/engine/__tests__/levels.test.ts` — Tests solvability, layout uniqueness, neighbor template diversity, and boosters
- `src/components/` — Home, Roadmap, Game, Sprites, Modals, Snowfall, SVG icons
- `src/utils/` — `localStorage` persistence, Web Audio synthesizer, PWA install hook
- `scripts/generate-icons.mjs` — Pure-Node RGBA PNG icon generator
