# Advanced Metrics — Design Spec
**Date:** 2026-05-23
**Feature:** Day 6 — Advanced metrics panel on PlayerPage

---

## Overview

Add a collapsible "Advanced Metrics" panel to `/player/:id` that displays wOBA, ISO, K%, BB% (hitters) and K%, BB%, FIP (pitchers). Each metric card is clickable and expands an inline detail row showing the metric name, formula, summary, and a computed example.

Metrics are computed on the backend from existing MLB API stat fields and returned as part of the existing `/stats` response — no new endpoint.

---

## Metrics

### Hitting
| Metric | Formula | Description |
|--------|---------|-------------|
| wOBA | `(0.69×BB + 0.89×1B + 1.27×2B + 1.62×3B + 2.10×HR) / (AB + BB)` | Weighted on-base average. Weights each way of reaching base by its run value. Simplified (no HBP/SF). |
| ISO | `SLG − AVG` | Isolated power. Strips singles out of slugging to measure raw extra-base power. |
| K% | `K / (AB + BB)` | Strikeout rate. Share of plate appearances that end in a strikeout. |
| BB% | `BB / (AB + BB)` | Walk rate. Share of plate appearances that end in a walk. |

### Pitching
| Metric | Formula | Description |
|--------|---------|-------------|
| K% | `K / (BF)` where `BF ≈ IP×3 + H + BB` | Strikeout rate against batters faced. |
| BB% | `BB / BF` | Walk rate against batters faced. |
| FIP | `(13×HR + 3×BB − 2×K) / IP + 3.2` | Fielding Independent Pitching. ERA-like metric using only outcomes the pitcher controls (HR, BB, K). Constant ≈ 3.20. |

---

## Backend Changes

### 1. New util: `apps/api/src/utils/calcAdvancedMetrics.ts`
Pure exported functions — one per metric, all unit-testable:

```ts
calcISO(slg: number, avg: number): number | null
calcKPctHitting(k: number, ab: number, bb: number): number | null
calcBBPctHitting(bb: number, ab: number): number | null           // PA = AB + BB
calcWOBA(bb: number, singles: number, doubles: number, triples: number, hr: number, ab: number): number | null
calcFIP(hr: number, bb: number, k: number, ipDecimal: number, constant?: number): number | null
calcKPctPitching(k: number, ip: number, h: number, bb: number): number | null   // BF = IP×3 + H + BB
calcBBPctPitching(bb: number, ip: number, h: number): number | null              // same BF denominator
```

All functions return `null` when denominator is 0 (guard against division by zero for players with no stats yet).

### 2. Type additions

**`apps/api/src/types/player.ts`** and **`apps/web/src/lib/types.ts`** (mirrored):

```ts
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

`HittingStats` gains: `advancedMetrics: AdvancedHittingMetrics`
`PitchingStats` gains: `homeRuns: number` (needed for FIP) and `advancedMetrics: AdvancedPitchingMetrics`

### 3. `normalizeHittingStats` / `normalizePitchingStats` in `playerService.ts`
Call the calc functions and attach `advancedMetrics` to the returned stats object. Also extract `homeRuns` from `stat.homeRuns` in `normalizePitchingStats`.

Also update `emptyHittingStats()` and `emptyPitchingStats()` to include null advanced metrics and `homeRuns: 0`.

---

## Frontend Changes

### 1. New component: `apps/web/src/components/AdvancedMetricsPanel.tsx`

**Props:**
```ts
interface Props {
  stats: HittingStats | PitchingStats;
  group: 'hitting' | 'pitching';
}
```

**State:**
- `isOpen: boolean` — outer collapsible panel
- `selectedMetric: string | null` — which card is expanded (one at a time; clicking the same card again closes it)

**Static definitions const** (in the file):
```ts
interface MetricDef {
  id: string;
  label: string;
  formula: string;
  summary: string;
  example: (value: number) => string;
}
```

One `MetricDef` per metric. Example for ISO:
- `formula`: `"SLG − AVG"`
- `summary`: `"Measures raw power by stripping singles out of slugging percentage."`
- `example`: `(v) => \`e.g. .580 − .312 = ${v.toFixed(3)}\``

**Render structure:**
```
<div>                                        ← outer wrapper
  <button>Advanced Metrics ▾/▴</button>      ← toggle
  {isOpen && (
    <div class="card">                       ← panel card
      <div class="grid">                     ← metric cards grid
        {metrics.map(m => (
          <MetricCard
            key={m.id}
            def={m}
            value={getValue(m.id)}           ← from stats.advancedMetrics
            selected={selectedMetric === m.id}
            onClick={() => toggle(m.id)}
          />
        ))}
      </div>
      {selectedMetric && (
        <DetailRow metric={...} value={...} />  ← inline expand below grid
      )}
    </div>
  )}
</div>
```

**Null handling:** If `value` is `null`, render `—` in the card. Detail row still shows formula and summary but omits example.

### 2. Wire into `PlayerPage.tsx`
Insert `<AdvancedMetricsPanel>` between the stat cards grid and the Hot/Cold + TrendChart row:

```tsx
{stats && (
  <AdvancedMetricsPanel stats={stats.stats} group={group} />
)}
```

---

## Testing

New file: `apps/api/src/tests/calcAdvancedMetrics.test.ts`

Test cases per function:
- Normal values (known inputs → expected output)
- Zero denominator → returns `null`
- Zero numerator → returns `0` (not null)
- FIP with 0 IP → returns `null`

No new route/integration tests — metrics are derived from already-tested stat normalization.

---

## Out of Scope
- Adding wOBA/FIP to `/leaders` sortable stats
- Advanced metrics in the Compare page
- HBP and SF in wOBA (not available in current MLB API response)
