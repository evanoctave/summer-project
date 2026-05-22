# Team Explorer — Design Spec
**Date:** 2026-05-22  
**Route:** `/teams`  
**Status:** Approved

---

## Overview

A page showing all 30 MLB teams grouped by division (6 sections × 5 teams). Each card shows the team's official logo, name, W-L record, win percentage, and division rank. Clicking a card navigates to the team roster page (`/teams/:teamId`).

---

## Backend

### New route: `GET /api/standings?season=<year>`

File: `apps/api/src/routes/standings.ts`  
Registered in `apps/api/src/server.ts` as `/api/standings`.

**Upstream call:**
```
GET https://statsapi.mlb.com/api/v1/standings?leagueId=103,104&season=<season>&standingsTypes=regularSeason
```

**Response shape:**
```ts
interface TeamStanding {
  teamId: number
  teamName: string
  abbreviation: string
  divisionId: number
  divisionName: string   // e.g. "AL East", "NL West"
  wins: number
  losses: number
  pct: string            // e.g. ".611"
  divisionRank: string   // "1" through "5"
}

interface StandingsResponse {
  season: string
  teams: TeamStanding[]
}
```

**Caching:** 15 minutes via existing `cacheService` (standings don't change play-by-play).

---

## Frontend

### Types — `apps/web/src/lib/types.ts`

Add `TeamStanding` and `StandingsResponse` (mirrors backend shapes above).

### API function — `apps/web/src/lib/api.ts`

```ts
export async function getStandings(season: string): Promise<StandingsResponse>
// calls GET /api/standings?season=<season>
```

### Route — `apps/web/src/App.tsx`

Add: `<Route path="/teams" element={<TeamsPage season={season} />} />`

### Page — `apps/web/src/pages/TeamsPage.tsx`

Props: `{ season: string }`

**Data flow:**
- `useEffect` on `season` → calls `getStandings(season)`
- Shows `<LoadingState>` while fetching, `<ErrorState>` on failure
- Groups `teams` array by `divisionName` into 6 buckets

**Division order** (top-to-bottom, matches MLB convention):
1. AL East
2. AL Central
3. AL West
4. NL East
5. NL Central
6. NL West

**Layout:**
- Page header: "Teams" title + season subtitle (matches LeadersPage style)
- 6 `<section>` blocks inside a `.card.p-6`, each with a division label + 5-column grid
- Division label: same style as stat-label (`text-2xs uppercase tracking-widest text-ink-muted`)

**Team card:**
- White rounded card (`bg-canvas-card border border-border rounded-xl`)
- Hover: `hover:bg-canvas-raised` + pointer cursor → navigates to `/teams/:teamId`
- Logo: `<img src="https://www.mlbstatic.com/team-logos/{teamId}.svg">` — fallback `⚾` emoji on `onError`
- Team name (full, e.g. "New York Yankees")
- W-L record color:
  - `wins > losses` → `text-hot` (`#0B6B45` — matches design system hot color)
  - `wins === losses` → `text-ink-muted` (gray)
  - `wins < losses` → `text-cold` (`#B42318` — matches design system cold color)
- PCT (e.g. `.611`) in `text-ink-secondary`
- Rank (e.g. `1st`) in `text-ink-muted`

---

## What's Not In Scope

- Games behind (GB) — excluded to keep cards clean
- Season selector on this page — uses global `season` from `App.tsx` state
- Search/filter within teams — Day 4 (TeamRosterPage) handles team-specific content
- Wild card standings — regular season division standings only
