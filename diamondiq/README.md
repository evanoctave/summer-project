# DiamondIQ — MLB Player Analytics Dashboard

> MLB player trends, comparisons, and performance insights.

---

## Overview

DiamondIQ is a full-stack web application that lets you search any MLB player, view their season stats and recent game logs, visualize performance trends, generate a custom **Hot/Cold score**, and compare two players side-by-side.

Built as a portfolio project using public MLB Stats API data — no API keys required.

---

## Features

- **Player Search** — Search any active MLB player by name with live debounced results
- **Player Profile** — View biographical info, position, team, and debut date
- **Season Stats** — Full hitting and pitching stat lines for any season
- **Game Log Table** — Last 15 games with color-coded performance highlights
- **Trend Charts** — Line charts showing per-game production over recent outings
- **Hot/Cold Score** — Custom 0–100 performance score with status label and written insight
- **Player Comparison** — Side-by-side stats with category-by-category advantages highlighted
- **Season & Group Toggles** — Switch between seasons and hitting vs. pitching on the fly

---

## Tech Stack

| Layer      | Technology                                  |
|------------|---------------------------------------------|
| Frontend   | React 18, TypeScript, Vite, Tailwind CSS    |
| Charts     | Recharts                                    |
| Backend    | Node.js, Express, TypeScript                |
| Validation | Zod                                         |
| Caching    | In-memory Map cache (5-min TTL)             |
| Data       | MLB Stats API (public, no keys needed)      |
| Testing    | Vitest (backend unit tests)                 |

---

## Architecture

```
diamondiq/
  apps/
    api/          Node.js/Express backend
      src/
        server.ts         Entry point
        routes/           HTTP route handlers
        services/         MLB API client, player data, analysis engine
        utils/            Stat normalization, Hot/Cold scoring, date helpers
        types/            TypeScript interfaces for MLB and player data
        tests/            Vitest unit tests
    web/          React/Vite frontend
      src/
        lib/              API client, shared types, formatters
        components/       All UI components
        styles/           Tailwind base styles
```

**Data flow:**
1. Frontend calls backend endpoints (`/api/players/*`, `/api/compare`)
2. Backend queries `statsapi.mlb.com` and normalizes the response
3. Analysis service calculates Hot/Cold score from recent game logs
4. Frontend renders charts, stat cards, and the comparison table

---

## API Endpoints

| Method | Path                               | Description                       |
|--------|------------------------------------|-----------------------------------|
| GET    | `/health`                          | Health check                      |
| GET    | `/api/players/search?q=`           | Search players by name            |
| GET    | `/api/players/:id/profile`         | Player biographical info          |
| GET    | `/api/players/:id/stats`           | Season hitting or pitching stats  |
| GET    | `/api/players/:id/gamelogs`        | Recent game log (last N games)    |
| GET    | `/api/players/:id/analysis`        | Hot/Cold score + insight summary  |
| GET    | `/api/compare`                     | Side-by-side player comparison    |

Query params: `season` (default: current year), `group` (`hitting` or `pitching`), `limit` (default: 15).

---

## How to Run Locally

**Requirements:** Node.js 18+, npm 8+

```bash
# 1. Clone and install
git clone <your-repo-url>
cd diamondiq
npm install

# 2. Start both servers (runs on :4000 for API, :3000 for web)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

**Run individually:**
```bash
npm run dev:api    # backend only (port 4000)
npm run dev:web    # frontend only (port 3000)
```

**Run tests:**
```bash
npm run test
```

---

## Screenshots

> *(Add screenshots here after building the UI — use Cmd+Shift+4 on Mac)*

| Player Dashboard | Player Comparison |
|------------------|-------------------|
| *(screenshot)*   | *(screenshot)*    |

---

## Data Source

This project uses public MLB Stats API endpoints from **statsapi.mlb.com**.

It is an unofficial educational project and is not affiliated with, endorsed by, or sponsored by Major League Baseball.

---

## Future Improvements

- Favorite players using `localStorage`
- Team filter for player search
- Export comparison as PNG or JSON
- Shareable comparison URL (query string state)
- Spray chart visualization
- Rolling 7-day and 14-day trend windows
- Batter vs. pitcher matchup mode

---

## Resume Bullet

> Built a full-stack MLB analytics dashboard using React, TypeScript, Node.js, Express, and public MLB Stats API data to visualize player trends, compare athletes, and generate custom Hot/Cold performance insights.
