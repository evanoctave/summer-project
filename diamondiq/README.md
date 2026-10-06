# Basevolytics™ — MLB Player Analytics Dashboard

> Every player, every season, every split — plus a recent-form score that tells you who's hot before the box score does.

---

## Overview

Basevolytics™ is a full-stack web application built on the public MLB Stats API. Search any
player past or present, read their Baseball-Reference-style career and split tables, follow
today's scores live, and see a **Hot/Cold score** that explains exactly how it was computed.

No API keys required.

---

## Features

### Players
- **Search** — any MLB player, active or historical, with keyboard navigation and `/` to focus from anywhere
- **Team-identity banner** — club colors, slash line, bio strip, animated form ring
- **Overview** — box-score strip, advanced metrics (wOBA, ISO, K%, BB%, FIP) with a league-scale gauge, Hot/Cold breakdown, trend chart, recent game log
- **Career** — year-by-year standard batting/pitching table with totals, "TOT" rows for traded seasons, best-season highlighting, standard or full column set
- **Splits** — home/away, vs LHP/RHP, month by month
- **Game Log** — full season with 2B/3B/SB/PA for hitters and decision, GS, pitches for pitchers
- **Watchlist** — star players; the watchlist page shows live form rings

### Hot/Cold Score
A continuous 0–100 score for the last 15 games. Every player starts at 50; each component is
compared against the 2026 league average and ramps linearly to a full bonus or penalty:

| Hitters | Pitchers |
|---|---|
| OPS (±20), AVG (±10), HR / 15 G (±10), RBI / 15 G (±8), K% (±8), BB% (±6) | ERA (±20), WHIP (±12), K/9 (±10), BB/9 (±8), IP per start (±6) or clean-outing rate for relievers (±6) |

The panel shows every component as a bar, the rolling score over the last 5/10/15 games with
a heating/cooling indicator, and the recent-vs-season delta. Status bands: Hot ≥ 80, Warm ≥ 60,
Neutral ≥ 40, Cold ≥ 20, Ice Cold below.

### League
- **Scores** — every game for any date with live linescores, probable pitchers, W/L/SV decisions; auto-refreshes while games are on
- **Hot right now** — hottest and coldest qualified hitters and pitchers, refreshed every 10 minutes
- **Leaders** — 13 hitting and 13 pitching categories, by division, top 20 or 50
- **Standings** — division, wild card and league views with GB, L10, streak, home/away, run differential and clinch flags
- **Teams** — identity banner with record, roster with each player's key line, full schedule by month, team batting and pitching lines
- **Compare** — any two players, any season back to 1876 or full careers; shareable URL

### Design & motion
Type is Barlow Condensed for display, Barlow for body, JetBrains Mono for tables. Each player
and team page takes its colors from the club (`apps/web/src/lib/teamColors.ts`).

Motion is one vocabulary defined in `apps/web/src/styles/index.css`: `rise`, `fade`,
`scale-in`, `page-in`, `bar-fill`, `pop`, `shimmer`, `draw`. Lists cascade through `<Stagger>`,
below-the-fold sections reveal through `<Reveal>` (IntersectionObserver), routes enter through
`<PageTransition>`, and tabs/segmented controls slide their indicator. Numbers count up, rings
draw, bars fill. Everything respects `prefers-reduced-motion`.

---

## Tech Stack

| Layer      | Technology                                  |
|------------|---------------------------------------------|
| Frontend   | React 18, TypeScript, Vite, Tailwind CSS    |
| Charts     | Recharts                                    |
| Backend    | Node.js, Express, TypeScript                |
| Validation | Zod                                         |
| Caching    | In-memory cache with per-key TTL + in-flight request coalescing |
| Data       | MLB Stats API (public, no keys needed)      |
| Testing    | Vitest (backend unit tests)                 |

---

## Architecture

```
Basevolytics/
  apps/
    api/          Node.js/Express backend
      src/
        server.ts         Entry point (warms the trending cache at boot)
        routes/           players, compare, leaders, standings, teams, schedule, trending
        services/         MLB client, player/team/schedule/trending services, analysis engine
        utils/            Hot/Cold scoring, league baseline, stat normalization
        types/            MLB raw shapes and normalized player/analysis types
        tests/            Vitest unit tests
    web/          React/Vite frontend
      src/
        lib/              API client, types, formatters, motion hooks, stat column defs
        components/       UI components (+ components/motion for Reveal/Stagger/PageTransition)
        pages/            One file per route
        styles/           Tailwind base, component primitives, motion keyframes
```

---

## API Endpoints

| Method | Path                                  | Description                                        |
|--------|---------------------------------------|----------------------------------------------------|
| GET    | `/health`                             | Health check                                       |
| GET    | `/api/players/search?q=`              | Search players by name                             |
| GET    | `/api/players/:id/profile`            | Biographical info                                  |
| GET    | `/api/players/:id/stats`              | Season hitting or pitching line (expanded)         |
| GET    | `/api/players/:id/career`             | Year-by-year rows + career totals                  |
| GET    | `/api/players/:id/splits`             | Home/away, platoon, by month                       |
| GET    | `/api/players/:id/gamelogs`           | Game log (`limit` up to 200)                       |
| GET    | `/api/players/:id/analysis`           | Hot/Cold score, components, trend, insight         |
| GET    | `/api/compare`                        | Side-by-side comparison (season or career)         |
| GET    | `/api/leaders`                        | League leaders (`stat`, `division`, `limit`)       |
| GET    | `/api/leaders/stats`                  | Available leader categories                        |
| GET    | `/api/standings`                      | Full standings with records and clinch flags       |
| GET    | `/api/teams/:id`                      | Club info                                          |
| GET    | `/api/teams/:id/roster`               | Active roster with each player's key stats         |
| GET    | `/api/teams/:id/stats`                | Team batting and pitching lines                    |
| GET    | `/api/schedule?teamId=&season=`       | A club's schedule with results                     |
| GET    | `/api/schedule/scoreboard?date=`      | Every game on a date with live linescores          |
| GET    | `/api/trending`                       | Hottest and coldest qualified players              |

Common query params: `season` (default: current year), `group` (`hitting` or `pitching`).

---

## How to Run Locally

**Requirements:** Node.js 18+, npm 8+

```bash
git clone <your-repo-url>
cd Basevolytics
npm install
npm run dev          # API on :4000, web on :3000
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run dev:api      # backend only
npm run dev:web      # frontend only
npm run test         # backend unit tests
npm run build        # both workspaces
```

Set `TRENDING_WARMUP=off` to skip building the trending list at API start-up.

---

## Data Source

Public MLB Stats API endpoints from **statsapi.mlb.com**. Unofficial educational project, not
affiliated with, endorsed by, or sponsored by Major League Baseball. OPS+, ERA+ and WAR are
not in the public API and are deliberately not estimated.

---

## Future Improvements

- Export comparison as PNG
- Spray charts and pitch-level data
- Batter vs. pitcher matchup mode
- Sync the watchlist across devices (currently per-browser)
- Dark mode
