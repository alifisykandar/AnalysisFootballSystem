# PITCHCAST — Top 5 European Football Matchday & Broadcast Player Studio

Live match updates, interactive tactical pitch lineups, bench & manager views, match timelines, team stats, live league tables, and 2026/27 broadcast-style animated player reveal modals across Europe's Top 5 leagues:

- **Serie A** (`ita.1`)
- **Premier League** (`eng.1`)
- **La Liga** (`esp.1`)
- **Bundesliga** (`ger.1`)
- **Ligue 1** (`fra.1`)

## Key Features

- **Interactive Vertical Tactical Pitch**: Full formation mapping (`4-2-3-1`, `3-4-3`, `4-3-3`, `3-5-2`, etc.) with `Performance`, `Age`, and `Country` badge modes, goal/assist/card/substitution markers, plus two-column **Bench** and **Managers** views.
- **2026/27 Broadcast-Style Player Reveal Animation**: Click any starter or bench player (or launch **XI Intro / Auto XI Walkout**) to trigger diagonal club-color shutter wipes, a 60fps broadcast motion-graphics canvas, vertical role strip, giant jersey backdrop, studio walk-in animation, and interactive timeline scrubber.
- **Complete 7-Point Player Scouting Dossier**:
  1. Country / Nationality + flag
  2. Height (cm & ft/in)
  3. Weight (kg & lbs)
  4. Preferred Foot (Left / Right / Both)
  5. Weak Foot Usage Level (1–5 stars, usage percentage bar & scouting note)
  6. Main Position
  7. Alternative Positions + interactive Mini Tactical Pitch diagram

## Development

```bash
npm install
npm run dev
```

Built with Next.js 15 App Router, TypeScript, Vanilla CSS, and Vercel Serverless Functions (instrumented with `@vercel/functions` custom metrics).
