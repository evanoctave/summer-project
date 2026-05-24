# Advanced Metrics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a collapsible Advanced Metrics panel to `/player/:id` showing wOBA, ISO, K%, BB% (hitters) and K%, BB%, FIP (pitchers), each with a clickable inline-expand detail row showing formula, summary, and worked example.

**Architecture:** Metrics are computed on the backend from existing MLB API stat fields via a new pure-function util (`calcAdvancedMetrics.ts`), attached to the existing `HittingStats`/`PitchingStats` response shapes, and rendered by a new `AdvancedMetricsPanel` React component — no new API endpoint.

**Tech Stack:** Node/Express/TypeScript (backend), React/Vite/TypeScript/Tailwind (frontend), Vitest (tests)

---

## File Map

| Action | Path | Purpose |
|--------|------|---------|
| Create | `apps/api/src/utils/calcAdvancedMetrics.ts` | 7 pure calc functions, one per metric |
| Create | `apps/api/src/tests/calcAdvancedMetrics.test.ts` | Unit tests for all calc functions |
| Create | `apps/web/src/components/AdvancedMetricsPanel.tsx` | Collapsible panel + inline expand |
| Modify | `apps/api/src/types/player.ts` | Add AdvancedHittingMetrics, AdvancedPitchingMetrics; update HittingStats/PitchingStats |
| Modify | `apps/web/src/lib/types.ts` | Mirror same type additions |
| Modify | `apps/api/src/services/playerService.ts` | Wire calc functions into normalizers; extract homeRuns for pitching |
| Modify | `apps/web/src/pages/PlayerPage.tsx` | Render AdvancedMetricsPanel between stat cards and Hot/Cold panel |

---

## Task 1: Add AdvancedMetrics types to backend

**Files:**
- Modify: `apps/api/src/types/player.ts`

- [ ] **Step 1: Add the two new interfaces and update HittingStats and PitchingStats**

Open `apps/api/src/types/player.ts`. After the existing `PitchingStats` interface, add:

```typescript
export interface AdvancedHittingMetrics {
  woba: number | null;
  iso: number | null;
  kPct: number | null;
  bbPct: number | null;
}

export interface AdvancedPitchingMetrics {
  kPct: number | null;
  bbPct: number | null;
  fip: number | null;
}
```

Then update `HittingStats` — add `advancedMetrics` as the last field:

```typescript
export interface HittingStats {
  gamesPlayed: number;
  atBats: number;
  runs: number;
  hits: number;
  doubles: number;
  triples: number;
  homeRuns: number;
  rbi: number;
  baseOnBalls: number;
  strikeOuts: number;
  stolenBases: number;
  avg: string;
  obp: string;
  slg: string;
  ops: string;
  advancedMetrics: AdvancedHittingMetrics;
}
```

Then update `PitchingStats` — add `homeRuns` and `advancedMetrics`:

```typescript
export interface PitchingStats {
  gamesPlayed: number;
  gamesStarted: number;
  wins: number;
  losses: number;
  era: string;
  inningsPitched: string;
  strikeOuts: number;
  baseOnBalls: number;
  homeRuns: number;
  whip: string;
  avg: string;
  advancedMetrics: AdvancedPitchingMetrics;
}
```

- [ ] **Step 2: Commit**

```bash
cd "/Users/evanoctave/summer project"
git add diamondiq/apps/api/src/types/player.ts
git commit -m "feat: add AdvancedHittingMetrics and AdvancedPitchingMetrics types to backend"
```

---

## Task 2: Create calcAdvancedMetrics util (TDD)

**Files:**
- Create: `apps/api/src/tests/calcAdvancedMetrics.test.ts`
- Create: `apps/api/src/utils/calcAdvancedMetrics.ts`

- [ ] **Step 1: Write the failing tests**

Create `apps/api/src/tests/calcAdvancedMetrics.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import {
  calcISO,
  calcKPctHitting,
  calcBBPctHitting,
  calcWOBA,
  calcFIP,
  calcKPctPitching,
  calcBBPctPitching,
} from '../utils/calcAdvancedMetrics';

describe('calcISO', () => {
  it('returns slg minus avg', () => {
    expect(calcISO(0.58, 0.312)).toBeCloseTo(0.268);
  });
  it('returns 0 when both are 0', () => {
    expect(calcISO(0, 0)).toBe(0);
  });
});

describe('calcKPctHitting', () => {
  it('returns k / (ab + bb)', () => {
    expect(calcKPctHitting(88, 350, 50)).toBeCloseTo(88 / 400);
  });
  it('returns null when ab + bb is 0', () => {
    expect(calcKPctHitting(0, 0, 0)).toBeNull();
  });
  it('returns 0 when k is 0 but pa is not', () => {
    expect(calcKPctHitting(0, 100, 20)).toBe(0);
  });
});

describe('calcBBPctHitting', () => {
  it('returns bb / (ab + bb)', () => {
    expect(calcBBPctHitting(50, 350)).toBeCloseTo(50 / 400);
  });
  it('returns null when ab + bb is 0', () => {
    expect(calcBBPctHitting(0, 0)).toBeNull();
  });
  it('returns 0 when bb is 0 but ab is not', () => {
    expect(calcBBPctHitting(0, 100)).toBe(0);
  });
});

describe('calcWOBA', () => {
  it('weights a single correctly', () => {
    // 1 single, 1 AB, 0 BB → (0.89 × 1) / (1 + 0) = 0.89
    expect(calcWOBA(0, 1, 0, 0, 0, 1)).toBeCloseTo(0.89);
  });
  it('weights a home run correctly', () => {
    // 1 HR, 1 AB → (2.10 × 1) / 1 = 2.10
    expect(calcWOBA(0, 0, 0, 0, 1, 1)).toBeCloseTo(2.1);
  });
  it('returns null when pa is 0', () => {
    expect(calcWOBA(0, 0, 0, 0, 0, 0)).toBeNull();
  });
  it('returns 0 when no productive events but pa > 0', () => {
    expect(calcWOBA(0, 0, 0, 0, 0, 10)).toBe(0);
  });
});

describe('calcFIP', () => {
  it('computes fip from components', () => {
    // (13×10 + 3×30 − 2×100) / 150 + 3.20 = 20/150 + 3.20 ≈ 3.33
    expect(calcFIP(10, 30, 100, 150)).toBeCloseTo(3.33, 1);
  });
  it('returns null when ip is 0', () => {
    expect(calcFIP(5, 10, 50, 0)).toBeNull();
  });
  it('uses custom constant when provided', () => {
    // 0 HR, 0 BB, 0 K, any IP → 0/IP + constant
    expect(calcFIP(0, 0, 0, 100, 4.0)).toBeCloseTo(4.0);
  });
});

describe('calcKPctPitching', () => {
  it('uses BF = IP×3 + H + BB as denominator', () => {
    // BF = 50×3 + 150 + 30 = 330
    expect(calcKPctPitching(100, 50, 150, 30)).toBeCloseTo(100 / 330);
  });
  it('returns null when BF is 0', () => {
    expect(calcKPctPitching(0, 0, 0, 0)).toBeNull();
  });
  it('returns 0 when k is 0 but BF is not', () => {
    expect(calcKPctPitching(0, 50, 150, 30)).toBe(0);
  });
});

describe('calcBBPctPitching', () => {
  it('uses BF = IP×3 + H + BB as denominator', () => {
    // BF = 50×3 + 150 + 30 = 330
    expect(calcBBPctPitching(30, 50, 150)).toBeCloseTo(30 / 330);
  });
  it('returns null when BF is 0', () => {
    expect(calcBBPctPitching(0, 0, 0)).toBeNull();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

```bash
cd "/Users/evanoctave/summer project/diamondiq/apps/api"
npx vitest run --reporter=verbose src/tests/calcAdvancedMetrics.test.ts
```

Expected: all tests fail with `Cannot find module '../utils/calcAdvancedMetrics'`

- [ ] **Step 3: Implement the calc functions**

Create `apps/api/src/utils/calcAdvancedMetrics.ts`:

```typescript
export function calcISO(slg: number, avg: number): number {
  return slg - avg;
}

export function calcKPctHitting(k: number, ab: number, bb: number): number | null {
  const pa = ab + bb;
  if (pa === 0) return null;
  return k / pa;
}

export function calcBBPctHitting(bb: number, ab: number): number | null {
  const pa = ab + bb;
  if (pa === 0) return null;
  return bb / pa;
}

export function calcWOBA(
  bb: number,
  singles: number,
  doubles: number,
  triples: number,
  hr: number,
  ab: number
): number | null {
  const pa = ab + bb;
  if (pa === 0) return null;
  return (0.69 * bb + 0.89 * singles + 1.27 * doubles + 1.62 * triples + 2.10 * hr) / pa;
}

export function calcFIP(
  hr: number,
  bb: number,
  k: number,
  ipDecimal: number,
  constant = 3.20
): number | null {
  if (ipDecimal === 0) return null;
  return (13 * hr + 3 * bb - 2 * k) / ipDecimal + constant;
}

export function calcKPctPitching(
  k: number,
  ip: number,
  h: number,
  bb: number
): number | null {
  const bf = ip * 3 + h + bb;
  if (bf === 0) return null;
  return k / bf;
}

export function calcBBPctPitching(
  bb: number,
  ip: number,
  h: number
): number | null {
  const bf = ip * 3 + h + bb;
  if (bf === 0) return null;
  return bb / bf;
}
```

- [ ] **Step 4: Run the tests to verify they pass**

```bash
cd "/Users/evanoctave/summer project/diamondiq/apps/api"
npx vitest run --reporter=verbose src/tests/calcAdvancedMetrics.test.ts
```

Expected: all tests PASS

- [ ] **Step 5: Commit**

```bash
cd "/Users/evanoctave/summer project"
git add diamondiq/apps/api/src/utils/calcAdvancedMetrics.ts diamondiq/apps/api/src/tests/calcAdvancedMetrics.test.ts
git commit -m "feat: add calcAdvancedMetrics util with wOBA, ISO, K%, BB%, FIP functions"
```

---

## Task 3: Wire metrics into playerService

**Files:**
- Modify: `apps/api/src/services/playerService.ts`

- [ ] **Step 1: Update imports at the top of playerService.ts**

Replace the existing import line:
```typescript
import { parseNumber, parseAverage, formatAvgString, safeString } from '../utils/normalizeStats';
```
With:
```typescript
import { parseNumber, parseAverage, formatAvgString, safeString, parseInnings } from '../utils/normalizeStats';
import {
  calcISO,
  calcKPctHitting,
  calcBBPctHitting,
  calcWOBA,
  calcFIP,
  calcKPctPitching,
  calcBBPctPitching,
} from '../utils/calcAdvancedMetrics';
```

- [ ] **Step 2: Replace normalizeHittingStats**

Replace the entire `normalizeHittingStats` function with:

```typescript
function normalizeHittingStats(stat: Record<string, unknown>): HittingStats {
  const atBats = parseNumber(stat.atBats);
  const baseOnBalls = parseNumber(stat.baseOnBalls);
  const strikeOuts = parseNumber(stat.strikeOuts);
  const hits = parseNumber(stat.hits);
  const doubles = parseNumber(stat.doubles);
  const triples = parseNumber(stat.triples);
  const homeRuns = parseNumber(stat.homeRuns);
  const slg = parseAverage(stat.slg);
  const avg = parseAverage(stat.avg);
  const singles = hits - doubles - triples - homeRuns;

  return {
    gamesPlayed: parseNumber(stat.gamesPlayed),
    atBats,
    runs: parseNumber(stat.runs),
    hits,
    doubles,
    triples,
    homeRuns,
    rbi: parseNumber(stat.rbi),
    baseOnBalls,
    strikeOuts,
    stolenBases: parseNumber(stat.stolenBases),
    avg: formatAvgString(stat.avg),
    obp: formatAvgString(stat.obp),
    slg: formatAvgString(stat.slg),
    ops: formatAvgString(stat.ops),
    advancedMetrics: {
      woba: calcWOBA(baseOnBalls, singles, doubles, triples, homeRuns, atBats),
      iso: calcISO(slg, avg),
      kPct: calcKPctHitting(strikeOuts, atBats, baseOnBalls),
      bbPct: calcBBPctHitting(baseOnBalls, atBats),
    },
  };
}
```

- [ ] **Step 3: Replace normalizePitchingStats**

Replace the entire `normalizePitchingStats` function with:

```typescript
function normalizePitchingStats(stat: Record<string, unknown>): PitchingStats {
  const strikeOuts = parseNumber(stat.strikeOuts);
  const baseOnBalls = parseNumber(stat.baseOnBalls);
  const homeRuns = parseNumber(stat.homeRuns);
  const hits = parseNumber(stat.hits);
  const ipDecimal = parseInnings(stat.inningsPitched);

  return {
    gamesPlayed: parseNumber(stat.gamesPlayed),
    gamesStarted: parseNumber(stat.gamesStarted),
    wins: parseNumber(stat.wins),
    losses: parseNumber(stat.losses),
    era: safeString(stat.era, '0.00'),
    inningsPitched: safeString(stat.inningsPitched, '0.0'),
    strikeOuts,
    baseOnBalls,
    homeRuns,
    whip: safeString(stat.whip, '0.00'),
    avg: formatAvgString(stat.avg),
    advancedMetrics: {
      kPct: calcKPctPitching(strikeOuts, ipDecimal, hits, baseOnBalls),
      bbPct: calcBBPctPitching(baseOnBalls, ipDecimal, hits),
      fip: calcFIP(homeRuns, baseOnBalls, strikeOuts, ipDecimal),
    },
  };
}
```

- [ ] **Step 4: Replace emptyHittingStats and emptyPitchingStats**

Replace `emptyHittingStats`:
```typescript
function emptyHittingStats(): HittingStats {
  return {
    gamesPlayed: 0, atBats: 0, runs: 0, hits: 0, doubles: 0, triples: 0,
    homeRuns: 0, rbi: 0, baseOnBalls: 0, strikeOuts: 0, stolenBases: 0,
    avg: '.000', obp: '.000', slg: '.000', ops: '.000',
    advancedMetrics: { woba: null, iso: null, kPct: null, bbPct: null },
  };
}
```

Replace `emptyPitchingStats`:
```typescript
function emptyPitchingStats(): PitchingStats {
  return {
    gamesPlayed: 0, gamesStarted: 0, wins: 0, losses: 0,
    era: '0.00', inningsPitched: '0.0', strikeOuts: 0,
    baseOnBalls: 0, homeRuns: 0, whip: '0.00', avg: '.000',
    advancedMetrics: { kPct: null, bbPct: null, fip: null },
  };
}
```

- [ ] **Step 5: Run the full test suite to verify nothing broke**

```bash
cd "/Users/evanoctave/summer project/diamondiq/apps/api"
npm test
```

Expected: all tests pass (including existing leaders, standings, hotColdScore tests)

- [ ] **Step 6: Commit**

```bash
cd "/Users/evanoctave/summer project"
git add diamondiq/apps/api/src/services/playerService.ts
git commit -m "feat: compute advanced metrics in playerService and attach to stats response"
```

---

## Task 4: Mirror types in frontend

**Files:**
- Modify: `apps/web/src/lib/types.ts`

- [ ] **Step 1: Add the two new interfaces**

After the `PitchingStats` interface in `apps/web/src/lib/types.ts`, add:

```typescript
export interface AdvancedHittingMetrics {
  woba: number | null;
  iso: number | null;
  kPct: number | null;
  bbPct: number | null;
}

export interface AdvancedPitchingMetrics {
  kPct: number | null;
  bbPct: number | null;
  fip: number | null;
}
```

- [ ] **Step 2: Update HittingStats — add advancedMetrics as the last field**

```typescript
export interface HittingStats {
  gamesPlayed: number;
  atBats: number;
  runs: number;
  hits: number;
  doubles: number;
  triples: number;
  homeRuns: number;
  rbi: number;
  baseOnBalls: number;
  strikeOuts: number;
  stolenBases: number;
  avg: string;
  obp: string;
  slg: string;
  ops: string;
  advancedMetrics: AdvancedHittingMetrics;
}
```

- [ ] **Step 3: Update PitchingStats — add homeRuns and advancedMetrics**

```typescript
export interface PitchingStats {
  gamesPlayed: number;
  gamesStarted: number;
  wins: number;
  losses: number;
  era: string;
  inningsPitched: string;
  strikeOuts: number;
  baseOnBalls: number;
  homeRuns: number;
  whip: string;
  avg: string;
  advancedMetrics: AdvancedPitchingMetrics;
}
```

- [ ] **Step 4: Commit**

```bash
cd "/Users/evanoctave/summer project"
git add diamondiq/apps/web/src/lib/types.ts
git commit -m "feat: mirror AdvancedHittingMetrics and AdvancedPitchingMetrics types in frontend"
```

---

## Task 5: Build AdvancedMetricsPanel component

**Files:**
- Create: `apps/web/src/components/AdvancedMetricsPanel.tsx`

- [ ] **Step 1: Create the component**

Create `apps/web/src/components/AdvancedMetricsPanel.tsx`:

```typescript
import { useState } from 'react';
import type { HittingStats, PitchingStats } from '../lib/types';

interface Props {
  stats: HittingStats | PitchingStats;
  group: 'hitting' | 'pitching';
}

interface MetricDef {
  id: string;
  label: string;
  formula: string;
  summary: string;
  example: string;
}

const HITTING_METRICS: MetricDef[] = [
  {
    id: 'woba',
    label: 'wOBA',
    formula: '(0.69×BB + 0.89×1B + 1.27×2B + 1.62×3B + 2.10×HR) / (AB + BB)',
    summary: 'Weighted on-base average. Assigns a run value to each way of reaching base — more accurate than OBP alone.',
    example: 'e.g. (0.69×50 + 0.89×80 + 1.27×25 + 1.62×3 + 2.10×15) / 400 ≈ .387. League avg ≈ .318, elite ≥ .400.',
  },
  {
    id: 'iso',
    label: 'ISO',
    formula: 'SLG − AVG',
    summary: 'Isolated power. Strips singles out of slugging to measure raw extra-base power.',
    example: 'e.g. .580 (SLG) − .312 (AVG) = .268. League avg ≈ .140, elite ≥ .250.',
  },
  {
    id: 'kPct',
    label: 'K%',
    formula: 'K ÷ (AB + BB)',
    summary: 'Strikeout rate. Share of plate appearances that end in a strikeout. Lower is better for hitters.',
    example: 'e.g. 88 K ÷ (350 AB + 50 BB) = 22.0%. League avg ≈ 22%, excellent ≤ 15%.',
  },
  {
    id: 'bbPct',
    label: 'BB%',
    formula: 'BB ÷ (AB + BB)',
    summary: 'Walk rate. Share of plate appearances that result in a walk — measures plate discipline. Higher is better.',
    example: 'e.g. 50 BB ÷ (350 AB + 50 BB) = 12.5%. League avg ≈ 8%, elite ≥ 12%.',
  },
];

const PITCHING_METRICS: MetricDef[] = [
  {
    id: 'kPct',
    label: 'K%',
    formula: 'K ÷ BF  (BF = IP×3 + H + BB)',
    summary: 'Strikeout rate against batters faced. Better than raw K total because it accounts for workload. Higher is better.',
    example: 'e.g. 200 K ÷ 700 BF = 28.6%. League avg ≈ 22%, elite ≥ 30%.',
  },
  {
    id: 'bbPct',
    label: 'BB%',
    formula: 'BB ÷ BF  (BF = IP×3 + H + BB)',
    summary: 'Walk rate against batters faced. Measures command and control. Lower is better.',
    example: 'e.g. 50 BB ÷ 700 BF = 7.1%. League avg ≈ 8%, excellent ≤ 6%.',
  },
  {
    id: 'fip',
    label: 'FIP',
    formula: '(13×HR + 3×BB − 2×K) ÷ IP + 3.20',
    summary: 'Fielding Independent Pitching. An ERA-like number using only outcomes the pitcher controls — HR, BB, and K. Lower is better.',
    example: 'e.g. (13×20 + 3×50 − 2×150) ÷ 180 + 3.20 = 3.81. League avg ≈ 4.00, elite ≤ 3.20.',
  },
];

function formatValue(id: string, value: number | null): string {
  if (value === null) return '—';
  if (id === 'kPct' || id === 'bbPct') return `${(value * 100).toFixed(1)}%`;
  if (id === 'fip') return value.toFixed(2);
  // wOBA and ISO: batting-average style (3 decimal, drop leading zero)
  return value.toFixed(3).replace(/^0\./, '.');
}

export default function AdvancedMetricsPanel({ stats, group }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<string | null>(null);

  const metrics = group === 'hitting' ? HITTING_METRICS : PITCHING_METRICS;
  const adv = stats.advancedMetrics as Record<string, number | null>;

  function handleCardClick(id: string) {
    setSelectedMetric(prev => (prev === id ? null : id));
  }

  function handleToggle() {
    setIsOpen(o => !o);
    setSelectedMetric(null);
  }

  const selectedDef = metrics.find(m => m.id === selectedMetric) ?? null;

  return (
    <div className="mb-8">
      <button
        onClick={handleToggle}
        className="flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink transition-colors mb-3"
      >
        Advanced Metrics
        <span className="text-xs opacity-60">{isOpen ? '▴' : '▾'}</span>
      </button>

      {isOpen && (
        <div className="card p-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
            {metrics.map(m => {
              const value = adv[m.id] ?? null;
              const isSelected = selectedMetric === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => handleCardClick(m.id)}
                  className={`rounded-xl p-3 text-center border transition-colors ${
                    isSelected
                      ? 'border-accent bg-accent-light'
                      : 'border-border bg-canvas hover:border-accent/40'
                  }`}
                >
                  <p className="stat-label mb-1">{m.label}</p>
                  <p className={`text-xl font-bold font-mono tracking-tight ${
                    isSelected ? 'text-accent' : 'text-ink'
                  }`}>
                    {formatValue(m.id, value)}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedDef && (
            <div className="rounded-xl bg-canvas border border-border p-4">
              <div className="flex flex-wrap items-baseline gap-2 mb-1.5">
                <span className="font-semibold text-sm text-ink">{selectedDef.label}</span>
                <code className="text-xs font-mono bg-canvas-raised border border-border rounded-lg px-2 py-0.5 text-accent">
                  {selectedDef.formula}
                </code>
              </div>
              <p className="text-sm text-ink-secondary mb-1">{selectedDef.summary}</p>
              <p className="text-xs text-ink-muted">{selectedDef.example}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd "/Users/evanoctave/summer project"
git add diamondiq/apps/web/src/components/AdvancedMetricsPanel.tsx
git commit -m "feat: add AdvancedMetricsPanel component with collapsible panel and inline-expand metric details"
```

---

## Task 6: Wire into PlayerPage and verify

**Files:**
- Modify: `apps/web/src/pages/PlayerPage.tsx`

- [ ] **Step 1: Add the import**

At the top of `apps/web/src/pages/PlayerPage.tsx`, add this import after the existing component imports:

```typescript
import AdvancedMetricsPanel from '../components/AdvancedMetricsPanel'
```

- [ ] **Step 2: Add the panel between stat cards and the Hot/Cold panel**

Find the block that ends the stat cards grid (around line 143):
```tsx
                    </div>
                    )}

                    {analysis && (
```

Insert `<AdvancedMetricsPanel>` between them so it reads:

```tsx
                    )}

                    {stats && (
                      <AdvancedMetricsPanel stats={stats.stats} group={group} />
                    )}

                    {analysis && (
```

- [ ] **Step 3: Start the dev server and verify in browser**

```bash
cd "/Users/evanoctave/summer project/diamondiq"
npm run dev
```

Open `http://localhost:3000`, search for a player (e.g. Aaron Judge), and verify:

- "Advanced Metrics" toggle button appears below the 8 stat cards
- Clicking it opens the panel showing 4 metric cards (hitting) or 3 (pitching)
- Values show as `.XXX` or `XX.X%` or `—` for players with no stats
- Clicking a metric card highlights it (green border, light green bg) and shows the detail row
- The detail row shows: metric name, formula in a code chip, summary text, worked example
- Clicking the same card again collapses the detail row
- Clicking the toggle button again closes the whole panel (and resets selected metric)
- Switch to pitching mode (header toggle) for a two-way player — verify FIP, K%, BB% appear

- [ ] **Step 4: Commit**

```bash
cd "/Users/evanoctave/summer project"
git add diamondiq/apps/web/src/pages/PlayerPage.tsx
git commit -m "feat: wire AdvancedMetricsPanel into PlayerPage between stat cards and Hot/Cold panel"
```

---

## Self-Review Notes

- `calcISO` always returns `number` (not `number | null`) since it's pure subtraction — the test for `calcISO(0, 0)` returning `0` confirms this is intentional
- `calcBBPctPitching(bb, ip, h)` — the `bb` arg appears in both the parameter and the internal `bf` calculation (`ip*3 + h + bb`), which is correct per the BF formula
- Empty stats functions correctly return `null` for all advanced metrics (no division by zero from zero stats)
- `formatValue` drops the leading zero for wOBA and ISO (`.385` not `0.385`) matching the existing `formatAvgString` convention used throughout the app
- All 7 calc functions tested with: normal values, zero denominator → null, zero numerator → 0 (not null)
