import { describe, it, expect } from 'vitest';
import {
  scoreHitter,
  scorePitcher,
  getHotColdStatus,
  rampContribution,
  trendDirection,
  BASE_SCORE,
} from '../utils/hotColdScore';
import { LEAGUE_2026 } from '../utils/leagueBaseline';
import type { HittingMetrics, PitchingMetrics } from '../types/analysis';

const H = LEAGUE_2026.hitting;
const P = LEAGUE_2026.pitching;

function hitter(over: Partial<HittingMetrics> = {}): HittingMetrics {
  return {
    games: 15,
    recentAvg: H.avg,
    recentObp: 0.317,
    recentSlg: H.ops - 0.317,
    recentOps: H.ops,
    homeRuns: H.hrPer15,
    rbi: H.rbiPer15,
    hits: 15,
    atBats: 60,
    strikeoutRateEstimate: H.kPct,
    walkRateEstimate: H.bbPct,
    ...over,
  };
}

function pitcher(over: Partial<PitchingMetrics> = {}): PitchingMetrics {
  return {
    games: 5,
    role: 'starter',
    recentEra: P.era,
    recentWhip: P.whip,
    strikeOuts: 25,
    baseOnBalls: 9,
    hits: 28,
    inningsPitched: 26.5,
    earnedRuns: 12,
    kPer9: P.kPer9,
    bbPer9: P.bbPer9,
    ipPerOuting: P.ipPerStart,
    cleanOutingRate: null,
    ...over,
  };
}

describe('rampContribution', () => {
  it('is 0 at the midpoint and ±max at the anchors', () => {
    expect(rampContribution(5, 0, 10, 20)).toBe(0);
    expect(rampContribution(10, 0, 10, 20)).toBe(20);
    expect(rampContribution(0, 0, 10, 20)).toBe(-20);
  });

  it('clamps beyond the anchors', () => {
    expect(rampContribution(50, 0, 10, 20)).toBe(20);
    expect(rampContribution(-50, 0, 10, 20)).toBe(-20);
  });

  it('inverts cleanly when lower is better', () => {
    expect(rampContribution(2.0, 6.0, 2.0, 10)).toBe(10);
    expect(rampContribution(6.0, 6.0, 2.0, 10)).toBe(-10);
    expect(rampContribution(4.0, 6.0, 2.0, 10)).toBe(0);
  });
});

describe('scoreHitter', () => {
  it('scores a league-average sample at exactly the base', () => {
    expect(scoreHitter(hitter()).score).toBe(BASE_SCORE);
  });

  it('returns a high score for an elite hitter', () => {
    const { score, components } = scoreHitter(hitter({
      recentAvg: 0.340, recentOps: 1.050, homeRuns: 6, rbi: 14,
      strikeoutRateEstimate: 0.15, walkRateEstimate: 0.14,
    }));
    expect(score).toBeGreaterThanOrEqual(80);
    expect(components.every((c) => c.contribution > 0)).toBe(true);
  });

  it('returns a low score for a struggling hitter', () => {
    const { score } = scoreHitter(hitter({
      recentAvg: 0.180, recentOps: 0.540, homeRuns: 0, rbi: 2,
      strikeoutRateEstimate: 0.35, walkRateEstimate: 0.04,
    }));
    expect(score).toBeLessThan(20);
  });

  it('normalizes counting stats to a 15-game pace', () => {
    const fiveGames = scoreHitter(hitter({ games: 5, homeRuns: 2, rbi: 5 }));
    const fifteenGames = scoreHitter(hitter({ games: 15, homeRuns: 6, rbi: 15 }));
    expect(fiveGames.score).toBe(fifteenGames.score);
  });

  it('exposes every component with its ramp metadata', () => {
    const { components } = scoreHitter(hitter());
    expect(components.map((c) => c.key)).toEqual(['ops', 'avg', 'hr', 'rbi', 'kPct', 'bbPct']);
    const k = components.find((c) => c.key === 'kPct')!;
    expect(k.direction).toBe('lower');
    expect(k.display).toBe('22.5%');
    expect(k.averageDisplay).toBe('22.5%');
  });

  it('clamps between 0 and 100', () => {
    expect(scoreHitter(hitter({ recentAvg: 1, recentOps: 4, homeRuns: 100, rbi: 200, strikeoutRateEstimate: 0, walkRateEstimate: 0.9 })).score).toBe(100);
    expect(scoreHitter(hitter({ recentAvg: 0, recentOps: 0, homeRuns: 0, rbi: 0, strikeoutRateEstimate: 1, walkRateEstimate: 0 })).score).toBe(0);
  });

  it('is deterministic', () => {
    const m = hitter({ recentAvg: 0.27, recentOps: 0.81, homeRuns: 2, rbi: 7 });
    expect(scoreHitter(m).score).toBe(scoreHitter(m).score);
  });
});

describe('scorePitcher', () => {
  it('scores a league-average starter at the base', () => {
    expect(scorePitcher(pitcher()).score).toBe(BASE_SCORE);
  });

  it('returns a high score for a dominant pitcher', () => {
    const { score } = scorePitcher(pitcher({
      recentEra: 1.80, recentWhip: 0.95, kPer9: 11.2, bbPer9: 1.8, ipPerOuting: 6.5,
    }));
    expect(score).toBeGreaterThanOrEqual(80);
  });

  it('returns a low score for a struggling pitcher', () => {
    const { score } = scorePitcher(pitcher({
      recentEra: 7.50, recentWhip: 1.85, kPer9: 5.0, bbPer9: 6.0, ipPerOuting: 4.0,
    }));
    expect(score).toBeLessThan(20);
  });

  it('judges relievers on clean outings instead of start length', () => {
    const starter = scorePitcher(pitcher({ role: 'starter' }));
    const reliever = scorePitcher(pitcher({ role: 'reliever', cleanOutingRate: 0.9, ipPerOuting: 1.0 }));
    expect(starter.components.some((c) => c.key === 'ipPerStart')).toBe(true);
    expect(starter.components.some((c) => c.key === 'cleanRate')).toBe(false);
    expect(reliever.components.some((c) => c.key === 'cleanRate')).toBe(true);
    expect(reliever.components.some((c) => c.key === 'ipPerStart')).toBe(false);
    expect(reliever.score).toBeGreaterThan(BASE_SCORE);
  });

  it('skips the reliever component without game logs', () => {
    const { components } = scorePitcher(pitcher({ role: 'reliever', cleanOutingRate: null }));
    expect(components.map((c) => c.key)).toEqual(['era', 'whip', 'kPer9', 'bbPer9']);
  });

  it('clamps between 0 and 100', () => {
    expect(scorePitcher(pitcher({ recentEra: 0, recentWhip: 0, kPer9: 20, bbPer9: 0, ipPerOuting: 9 })).score).toBe(100);
    expect(scorePitcher(pitcher({ recentEra: 20, recentWhip: 3, kPer9: 0, bbPer9: 12, ipPerOuting: 1 })).score).toBe(0);
  });
});

describe('getHotColdStatus', () => {
  it('maps score bands to labels', () => {
    expect(getHotColdStatus(100)).toBe('Hot');
    expect(getHotColdStatus(80)).toBe('Hot');
    expect(getHotColdStatus(79)).toBe('Warm');
    expect(getHotColdStatus(60)).toBe('Warm');
    expect(getHotColdStatus(59)).toBe('Neutral');
    expect(getHotColdStatus(40)).toBe('Neutral');
    expect(getHotColdStatus(39)).toBe('Cold');
    expect(getHotColdStatus(20)).toBe('Cold');
    expect(getHotColdStatus(19)).toBe('Ice Cold');
    expect(getHotColdStatus(0)).toBe('Ice Cold');
  });
});

describe('trendDirection', () => {
  it('needs an eight-point swing to call a trend', () => {
    expect(trendDirection(70, 60)).toBe('heating');
    expect(trendDirection(52, 60)).toBe('cooling');
    expect(trendDirection(65, 60)).toBe('steady');
    expect(trendDirection(null, 60)).toBe('steady');
  });
});
