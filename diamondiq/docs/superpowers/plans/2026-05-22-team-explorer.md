# Team Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a `/teams` page showing all 30 MLB teams grouped by division, each with logo, W-L record, PCT, and rank, backed by a new `GET /api/standings` route.

**Architecture:** New Express route calls `statsapi.mlb.com/api/v1/standings`, normalizes the response via an exported pure function, and caches via the existing `cacheService`. Frontend fetches standings, groups by division, and renders team cards.

**Tech Stack:** TypeScript, Express + Zod (backend), React + Tailwind + React Router (frontend), Vitest (tests)

---

## File Map

| Action | File | Purpose |
|--------|------|---------|
| Modify | `apps/api/src/types/mlb.ts` | Add raw MLB standings API shapes |
| Create | `apps/api/src/routes/standings.ts` | `GET /api/standings` — fetch + normalize + cache |
| Create | `apps/api/src/tests/standings.test.ts` | Unit tests for `normalizeStandings` |
| Modify | `apps/api/src/server.ts` | Register `/api/standings` router |
| Modify | `apps/web/src/lib/types.ts` | Add `TeamStanding`, `StandingsResponse` |
| Modify | `apps/web/src/lib/api.ts` | Add `getStandings(season)` |
| Modify | `apps/web/src/App.tsx` | Add `/teams` route |
| Modify | `apps/web/src/pages/TeamsPage.tsx` | Full page implementation |

---

## Task 1: Add raw MLB standings types

**Files:**
- Modify: `apps/api/src/types/mlb.ts`

- [ ] **Step 1: Open `apps/api/src/types/mlb.ts` and add these interfaces at the bottom of the file**

```ts
export interface MlbTeamRecord {
  team: { id: number; name: string; abbreviation?: string };
  wins: number;
  losses: number;
  winningPercentage: string;
  divisionRank: string;
}

export interface MlbDivisionStanding {
  division: { id: number; name: string };
  teamRecords: MlbTeamRecord[];
}

export interface MlbStandingsResponse {
  records: MlbDivisionStanding[];
}
```

---

## Task 2: Write failing test for standings normalization

**Files:**
- Create: `apps/api/src/tests/standings.test.ts`

- [ ] **Step 1: Create `apps/api/src/tests/standings.test.ts` with this content**

```ts
import { describe, it, expect } from 'vitest';
import { normalizeStandings } from '../routes/standings';

const mockData = {
  records: [
    {
      division: { id: 201, name: 'American League East' },
      teamRecords: [
        {
          team: { id: 147, name: 'New York Yankees', abbreviation: 'NYY' },
          wins: 47,
          losses: 30,
          winningPercentage: '.611',
          divisionRank: '1',
        },
        {
          team: { id: 111, name: 'Boston Red Sox', abbreviation: 'BOS' },
          wins: 44,
          losses: 33,
          winningPercentage: '.571',
          divisionRank: '2',
        },
      ],
    },
  ],
};

describe('normalizeStandings', () => {
  it('flattens division records into a team list', () => {
    const result = normalizeStandings(mockData);
    expect(result).toHaveLength(2);
  });

  it('maps all team fields correctly', () => {
    const [nyy] = normalizeStandings(mockData);
    expect(nyy.teamId).toBe(147);
    expect(nyy.teamName).toBe('New York Yankees');
    expect(nyy.abbreviation).toBe('NYY');
    expect(nyy.divisionId).toBe(201);
    expect(nyy.divisionName).toBe('American League East');
    expect(nyy.wins).toBe(47);
    expect(nyy.losses).toBe(30);
    expect(nyy.pct).toBe('.611');
    expect(nyy.divisionRank).toBe('1');
  });

  it('falls back to empty string for missing abbreviation', () => {
    const noAbbrev = {
      records: [{
        division: { id: 201, name: 'AL East' },
        teamRecords: [{
          team: { id: 1, name: 'Test Team' },
          wins: 1,
          losses: 1,
          winningPercentage: '.500',
          divisionRank: '1',
        }],
      }],
    };
    const [team] = normalizeStandings(noAbbrev as any);
    expect(team.abbreviation).toBe('');
  });
});
```

- [ ] **Step 2: Run the test — expect it to fail because `standings.ts` doesn't exist yet**

```bash
cd apps/api && npm test -- --reporter=verbose
```

Expected output: error mentioning `Cannot find module '../routes/standings'`

---

## Task 3: Create standings route and register it

**Files:**
- Create: `apps/api/src/routes/standings.ts`
- Modify: `apps/api/src/server.ts`

- [ ] **Step 1: Create `apps/api/src/routes/standings.ts` with this content**

```ts
import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fetchFromMlb } from '../services/mlbApi';
import type { MlbStandingsResponse } from '../types/mlb';

export const standingsRouter = Router();

export interface TeamStanding {
  teamId: number;
  teamName: string;
  abbreviation: string;
  divisionId: number;
  divisionName: string;
  wins: number;
  losses: number;
  pct: string;
  divisionRank: string;
}

export function normalizeStandings(data: MlbStandingsResponse): TeamStanding[] {
  const teams: TeamStanding[] = [];
  for (const record of data.records) {
    for (const tr of record.teamRecords) {
      teams.push({
        teamId: tr.team.id,
        teamName: tr.team.name,
        abbreviation: tr.team.abbreviation ?? '',
        divisionId: record.division.id,
        divisionName: record.division.name,
        wins: tr.wins,
        losses: tr.losses,
        pct: tr.winningPercentage,
        divisionRank: tr.divisionRank,
      });
    }
  }
  return teams;
}

// GET /api/standings?season=2026
standingsRouter.get('/', async (req: Request, res: Response) => {
  const schema = z.object({
    season: z.string().default(new Date().getFullYear().toString()),
  });

  const parsed = schema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid query parameters.' });
    return;
  }

  const { season } = parsed.data;

  try {
    const data = await fetchFromMlb<MlbStandingsResponse>('/standings', {
      leagueId: '103,104',
      season,
      standingsTypes: 'regularSeason',
    });

    const teams = normalizeStandings(data);
    res.json({ season, teams });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to fetch standings.';
    res.status(502).json({ message: msg });
  }
});
```

- [ ] **Step 2: Run tests again — expect all 3 to pass**

```bash
cd apps/api && npm test -- --reporter=verbose
```

Expected output:
```
✓ normalizeStandings > flattens division records into a team list
✓ normalizeStandings > maps all team fields correctly
✓ normalizeStandings > falls back to empty string for missing abbreviation
```

- [ ] **Step 3: Open `apps/api/src/server.ts` and add the import + registration**

After the last `import` line at the top, add:
```ts
import { standingsRouter } from './routes/standings';
```

After `app.use('/api/leaders', leadersRouter);`, add:
```ts
app.use('/api/standings', standingsRouter);
```

- [ ] **Step 4: Commit**

```bash
cd apps/api && git add src/types/mlb.ts src/routes/standings.ts src/tests/standings.test.ts src/server.ts
git commit -m "feat: add GET /api/standings route with normalization and tests"
```

---

## Task 4: Frontend types and API function

**Files:**
- Modify: `apps/web/src/lib/types.ts`
- Modify: `apps/web/src/lib/api.ts`

- [ ] **Step 1: Open `apps/web/src/lib/types.ts` and add these two interfaces at the bottom**

```ts
export interface TeamStanding {
  teamId: number;
  teamName: string;
  abbreviation: string;
  divisionId: number;
  divisionName: string;
  wins: number;
  losses: number;
  pct: string;
  divisionRank: string;
}

export interface StandingsResponse {
  season: string;
  teams: TeamStanding[];
}
```

- [ ] **Step 2: Open `apps/web/src/lib/api.ts` and add these two lines at the top of the import**

In the `import type { ... }` block at the top, add `TeamStanding` and `StandingsResponse` to the list:

```ts
import type {
  PlayerSearchResult,
  PlayerProfile,
  PlayerSeasonStats,
  PlayerGameLogs,
  PlayerAnalysis,
  CompareResponse,
  StatGroup,
  LeadersResponse,
  TeamStanding,
  StandingsResponse,
} from './types';
```

Then add this function at the bottom of `api.ts`:

```ts
export async function getStandings(season: string): Promise<StandingsResponse> {
  return apiFetch(`/api/standings?season=${encodeURIComponent(season)}`);
}
```

- [ ] **Step 3: Open `apps/web/src/App.tsx` and add the `/teams` route**

The `TeamsPage` import is already there. Add this route inside `<Routes>`, after the `/leaders` route:

```tsx
<Route path="/teams" element={<TeamsPage season={season} />} />
```

- [ ] **Step 4: Commit**

```bash
cd apps/web && git add src/lib/types.ts src/lib/api.ts src/App.tsx
git commit -m "feat: add TeamStanding types, getStandings API function, and /teams route"
```

---

## Task 5: Build TeamsPage

**Files:**
- Modify: `apps/web/src/pages/TeamsPage.tsx`

- [ ] **Step 1: Replace the entire contents of `apps/web/src/pages/TeamsPage.tsx` with:**

```tsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getStandings } from '../lib/api'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import type { TeamStanding } from '../lib/types'

const DIVISION_ORDER = [
  'American League East',
  'American League Central',
  'American League West',
  'National League East',
  'National League Central',
  'National League West',
]

const DIVISION_LABELS: Record<string, string> = {
  'American League East':    'AL East',
  'American League Central': 'AL Central',
  'American League West':    'AL West',
  'National League East':    'NL East',
  'National League Central': 'NL Central',
  'National League West':    'NL West',
}

const LOGO_URL = (id: number) =>
  `https://www.mlbstatic.com/team-logos/${id}.svg`

function wlColor(wins: number, losses: number): string {
  if (wins > losses) return 'text-hot'
  if (wins < losses) return 'text-cold'
  return 'text-ink-muted'
}

function ordinal(rank: string): string {
  const n = parseInt(rank, 10)
  if (n === 1) return '1st'
  if (n === 2) return '2nd'
  if (n === 3) return '3rd'
  return `${n}th`
}

export default function TeamsPage({ season }: { season: string }) {
  const navigate = useNavigate()
  const [teams, setTeams] = useState<TeamStanding[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    getStandings(season)
      .then((data) => { if (!cancelled) setTeams(data.teams) })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load standings.')
      })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [season])

  const grouped = DIVISION_ORDER.map((div) => ({
    name: div,
    teams: teams.filter((t) => t.divisionName === div),
  }))

  return (
    <div className="max-w-8xl mx-auto px-5 sm:px-8 py-10">
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-ink" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>
          Teams
        </h1>
        <p className="text-sm text-ink-muted mt-1">{season} Season</p>
      </div>

      {isLoading && <LoadingState message="Loading standings..." />}

      {!isLoading && error && (
        <ErrorState message={error} onRetry={() => setError(null)} />
      )}

      {!isLoading && !error && (
        <div className="card p-6 space-y-8">
          {grouped.map(({ name, teams: divTeams }) => (
            <div key={name}>
              <div className="text-2xs uppercase tracking-widest text-ink-muted font-semibold mb-3">
                {DIVISION_LABELS[name] ?? name}
              </div>
              <div className="grid grid-cols-5 gap-3">
                {divTeams.map((team) => (
                  <div
                    key={team.teamId}
                    onClick={() => navigate(`/teams/${team.teamId}`)}
                    className="bg-canvas-card border border-border rounded-xl p-3 text-center cursor-pointer hover:bg-canvas-raised transition-colors duration-100"
                  >
                    <img
                      src={LOGO_URL(team.teamId)}
                      alt={team.teamName}
                      className="w-12 h-12 object-contain mx-auto mb-2"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                    <div className="font-semibold text-ink text-xs leading-tight mb-2">
                      {team.teamName}
                    </div>
                    <div className={`font-bold text-sm ${wlColor(team.wins, team.losses)}`}>
                      {team.wins}-{team.losses}
                    </div>
                    <div className="text-xs text-ink-secondary">{team.pct}</div>
                    <div className="text-xs text-ink-muted">{ordinal(team.divisionRank)}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
cd apps/web && git add src/pages/TeamsPage.tsx
git commit -m "feat: build TeamsPage with division groups, team logos, and standings"
```

---

## Task 6: Smoke test

- [ ] **Step 1: Start both servers** (two terminals)

Terminal 1 (backend):
```bash
cd apps/api && npm run dev
```
Expected: `EvoAnalytics API running at http://localhost:4000`

Terminal 2 (frontend):
```bash
cd apps/web && npm run dev
```
Expected: `VITE ... ready`

- [ ] **Step 2: Hit the API directly and confirm shape**

```bash
curl "http://localhost:4000/api/standings?season=2026" | head -c 400
```

Expected: JSON with `{ "season": "2026", "teams": [...] }` — should see teamId, teamName, wins, losses, pct, divisionRank fields.

- [ ] **Step 3: Open the browser**

Navigate to `http://localhost:5173/teams`. Verify:
- 6 division sections visible (AL East → NL West)
- Each division has 5 team cards
- Logos load (MLB SVGs)
- W-L is green for teams above .500, red for below, gray for even
- Rank shows "1st", "2nd", etc.
- Clicking a team card navigates to `/teams/:teamId` (placeholder page is fine for now — Day 4)
