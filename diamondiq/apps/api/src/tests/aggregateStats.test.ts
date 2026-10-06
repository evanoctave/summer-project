import { describe, it, expect } from 'vitest';
import { aggregateHitting, aggregatePitching, formatInnings } from '../utils/aggregateStats';
import { emptyHittingStats, emptyPitchingStats } from '../services/playerService';
import type { HittingStats, PitchingStats } from '../types/player';

const hit = (over: Partial<HittingStats>): HittingStats => ({ ...emptyHittingStats(), ...over });
const pit = (over: Partial<PitchingStats>): PitchingStats => ({ ...emptyPitchingStats(), ...over });

describe('aggregateHitting', () => {
  it('sums counting stats and recomputes rates from the totals', () => {
    const a = hit({ gamesPlayed: 100, atBats: 400, hits: 120, doubles: 20, triples: 2, homeRuns: 30, baseOnBalls: 50, hitByPitch: 5, sacFlies: 5, strikeOuts: 100, rbi: 80 });
    const b = hit({ gamesPlayed: 50, atBats: 200, hits: 40, doubles: 10, triples: 0, homeRuns: 5, baseOnBalls: 20, hitByPitch: 0, sacFlies: 0, strikeOuts: 60, rbi: 20 });
    const t = aggregateHitting([a, b]);
    expect(t.gamesPlayed).toBe(150);
    expect(t.hits).toBe(160);
    expect(t.homeRuns).toBe(35);
    expect(t.rbi).toBe(100);
    expect(t.avg).toBe('.267');           // 160 / 600
    // OBP = (160 + 70 + 5) / (600 + 70 + 5 + 5) = 235 / 680
    expect(t.obp).toBe('.346');
    // singles = 160 - 30 - 2 - 35 = 93; TB = 93 + 2*30 + 3*2 + 4*35 = 299 → 299/600
    expect(t.totalBases).toBe(299);
    expect(t.slg).toBe('.498');
    expect(t.ops).toBe('.844');
  });

  it('returns a zero line for no rows', () => {
    const t = aggregateHitting([]);
    expect(t.atBats).toBe(0);
    expect(t.avg).toBe('.000');
    expect(t.advancedMetrics.woba).toBeNull();
  });
});

describe('aggregatePitching', () => {
  it('adds innings in thirds and recomputes ERA and WHIP', () => {
    const a = pit({ gamesPlayed: 30, inningsPitched: '180.2', earnedRuns: 60, hits: 150, baseOnBalls: 40, strikeOuts: 200, wins: 12, losses: 8, battersFaced: 730 });
    const b = pit({ gamesPlayed: 10, inningsPitched: '19.1', earnedRuns: 10, hits: 20, baseOnBalls: 10, strikeOuts: 20, wins: 1, losses: 2, battersFaced: 90 });
    const t = aggregatePitching([a, b]);
    expect(t.inningsPitched).toBe('200.0');
    expect(t.earnedRuns).toBe(70);
    expect(t.era).toBe('3.15');           // 70 * 9 / 200
    expect(t.whip).toBe('1.10');          // (50 + 170) / 200
    expect(t.wins).toBe(13);
    expect(t.winPct).toBe('.565');
    expect(t.kPer9).toBe('9.90');
  });
});

describe('formatInnings', () => {
  it('writes thirds the way box scores do', () => {
    expect(formatInnings(6)).toBe('6.0');
    expect(formatInnings(6 + 1 / 3)).toBe('6.1');
    expect(formatInnings(6 + 2 / 3)).toBe('6.2');
    expect(formatInnings(200)).toBe('200.0');
  });
});
