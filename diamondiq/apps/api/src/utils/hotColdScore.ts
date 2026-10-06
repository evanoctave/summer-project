import {
  HittingMetrics,
  PitchingMetrics,
  PerformanceStatus,
  ScoreComponent,
  TrendDirection,
} from '../types/analysis';
import { LEAGUE_2026 } from './leagueBaseline';

export const BASE_SCORE = 50;

interface RampSpec {
  key: string;
  label: string;
  /** Value that earns the full penalty. */
  cold: number;
  /** Value that earns the full bonus. */
  hot: number;
  max: number;
  average: number;
  format: (v: number) => string;
}

const avg3 = (v: number) => v.toFixed(3).replace(/^0\./, '.');
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const one = (v: number) => v.toFixed(1);
const two = (v: number) => v.toFixed(2);

/**
 * Linear ramp: `cold` → -max, midpoint → 0, `hot` → +max, clamped.
 * Works in either direction because the sign of (hot - cold) carries through.
 */
export function rampContribution(value: number, cold: number, hot: number, max: number): number {
  if (hot === cold) return 0;
  const t = (value - cold) / (hot - cold);
  const clamped = Math.min(1, Math.max(0, t));
  return max * (2 * clamped - 1);
}

function buildComponent(spec: RampSpec, value: number): ScoreComponent {
  return {
    key: spec.key,
    label: spec.label,
    value,
    display: spec.format(value),
    contribution: Number(rampContribution(value, spec.cold, spec.hot, spec.max).toFixed(1)),
    max: spec.max,
    direction: spec.hot > spec.cold ? 'higher' : 'lower',
    average: spec.average,
    averageDisplay: spec.format(spec.average),
  };
}

const H = LEAGUE_2026.hitting;
const P = LEAGUE_2026.pitching;

// Anchors sit symmetrically around the league average so an average sample
// scores exactly BASE_SCORE. Widths were chosen so a 15-game hot streak by a
// star (1.000+ OPS, 5 HR) lands in the 90s and a true slump in the teens.
const HITTER_RAMPS: RampSpec[] = [
  { key: 'ops',  label: 'OPS',          cold: H.ops - 0.24,   hot: H.ops + 0.24,   max: 20, average: H.ops,      format: avg3 },
  { key: 'avg',  label: 'AVG',          cold: H.avg - 0.10,   hot: H.avg + 0.10,   max: 10, average: H.avg,      format: avg3 },
  { key: 'hr',   label: 'HR / 15 G',    cold: 0,              hot: H.hrPer15 * 2,  max: 10, average: H.hrPer15,  format: one },
  { key: 'rbi',  label: 'RBI / 15 G',   cold: H.rbiPer15 - 6, hot: H.rbiPer15 + 6, max: 8,  average: H.rbiPer15, format: one },
  { key: 'kPct', label: 'K%',           cold: H.kPct + 0.09,  hot: H.kPct - 0.09,  max: 8,  average: H.kPct,     format: pct },
  { key: 'bbPct', label: 'BB%',         cold: H.bbPct - 0.05, hot: H.bbPct + 0.05, max: 6,  average: H.bbPct,    format: pct },
];

const PITCHER_RAMPS_COMMON: RampSpec[] = [
  { key: 'era',   label: 'ERA',   cold: P.era + 2.2,    hot: P.era - 2.2,    max: 20, average: P.era,   format: two },
  { key: 'whip',  label: 'WHIP',  cold: P.whip + 0.35,  hot: P.whip - 0.35,  max: 12, average: P.whip,  format: two },
  { key: 'kPer9', label: 'K/9',   cold: P.kPer9 - 3.5,  hot: P.kPer9 + 3.5,  max: 10, average: P.kPer9, format: one },
  { key: 'bbPer9', label: 'BB/9', cold: P.bbPer9 + 1.7, hot: P.bbPer9 - 1.7, max: 8,  average: P.bbPer9, format: one },
];

const STARTER_LENGTH: RampSpec = {
  key: 'ipPerStart', label: 'IP / start', cold: P.ipPerStart - 1.5, hot: P.ipPerStart + 1.5, max: 6, average: P.ipPerStart, format: one,
};

const RELIEVER_CLEAN: RampSpec = {
  key: 'cleanRate', label: 'Clean outings', cold: P.cleanOutingRate - 0.25, hot: P.cleanOutingRate + 0.25, max: 6, average: P.cleanOutingRate, format: pct,
};

export interface ScoreResult {
  score: number;
  components: ScoreComponent[];
}

export function scoreHitter(m: HittingMetrics): ScoreResult {
  const per15 = (v: number) => (m.games > 0 ? (v * 15) / m.games : v);
  const values: Record<string, number> = {
    ops: m.recentOps,
    avg: m.recentAvg,
    hr: per15(m.homeRuns),
    rbi: per15(m.rbi),
    kPct: m.strikeoutRateEstimate,
    bbPct: m.walkRateEstimate,
  };
  const components = HITTER_RAMPS.map((spec) => buildComponent(spec, values[spec.key]));
  return finish(components);
}

export function scorePitcher(m: PitchingMetrics): ScoreResult {
  const values: Record<string, number> = {
    era: m.recentEra,
    whip: m.recentWhip,
    kPer9: m.kPer9,
    bbPer9: m.bbPer9,
    ipPerStart: m.ipPerOuting,
    cleanRate: m.cleanOutingRate ?? P.cleanOutingRate,
  };
  const ramps = [...PITCHER_RAMPS_COMMON];
  if (m.role === 'starter') ramps.push(STARTER_LENGTH);
  else if (m.cleanOutingRate !== null) ramps.push(RELIEVER_CLEAN);
  const components = ramps.map((spec) => buildComponent(spec, values[spec.key]));
  return finish(components);
}

function finish(components: ScoreComponent[]): ScoreResult {
  const total = components.reduce((s, c) => s + c.contribution, 0);
  return { score: clamp(Math.round(BASE_SCORE + total), 0, 100), components };
}

export function getHotColdStatus(score: number): PerformanceStatus {
  if (score >= 80) return 'Hot';
  if (score >= 60) return 'Warm';
  if (score >= 40) return 'Neutral';
  if (score >= 20) return 'Cold';
  return 'Ice Cold';
}

/** Compare the short window against the long one. Eight points is about one
 *  component swinging from average to strong. */
export function trendDirection(short: number | null, long: number | null): TrendDirection {
  if (short === null || long === null) return 'steady';
  const diff = short - long;
  if (diff >= 8) return 'heating';
  if (diff <= -8) return 'cooling';
  return 'steady';
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
