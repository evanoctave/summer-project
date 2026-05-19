import { describe, it, expect } from 'vitest';
import { scoreHitter, scorePitcher, getHotColdStatus } from '../utils/hotColdScore';

describe('scoreHitter', () => {
  it('returns a high score for an elite hitter', () => {
    expect(scoreHitter({
      recentAvg: 0.340,
      recentOps: 1.050,
      homeRuns: 6,
      rbi: 14,
      strikeoutRateEstimate: 0.15,
      walkRateEstimate: 0.14,
    })).toBeGreaterThanOrEqual(80);
  });

  it('returns a low score for a struggling hitter', () => {
    expect(scoreHitter({
      recentAvg: 0.180,
      recentOps: 0.540,
      homeRuns: 0,
      rbi: 2,
      strikeoutRateEstimate: 0.35,
      walkRateEstimate: 0.04,
    })).toBeLessThan(40);
  });

  it('clamps between 0 and 100', () => {
    const score = scoreHitter({
      recentAvg: 1.0,
      recentOps: 4.0,
      homeRuns: 100,
      rbi: 200,
      strikeoutRateEstimate: 0.0,
      walkRateEstimate: 0.9,
    });
    expect(score).toBeLessThanOrEqual(100);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it('is deterministic (same inputs = same output)', () => {
    const m = { recentAvg: 0.270, recentOps: 0.810, homeRuns: 2, rbi: 7, strikeoutRateEstimate: 0.20, walkRateEstimate: 0.09 };
    expect(scoreHitter(m)).toBe(scoreHitter(m));
  });
});

describe('scorePitcher', () => {
  it('returns a high score for a dominant pitcher', () => {
    expect(scorePitcher({
      recentEra: 1.80,
      recentWhip: 0.95,
      strikeOuts: 45,
      baseOnBalls: 8,
      inningsPitched: 40,
      earnedRuns: 8,
    })).toBeGreaterThanOrEqual(80);
  });

  it('returns a low score for a struggling pitcher', () => {
    expect(scorePitcher({
      recentEra: 7.50,
      recentWhip: 1.85,
      strikeOuts: 10,
      baseOnBalls: 20,
      inningsPitched: 18,
      earnedRuns: 15,
    })).toBeLessThan(40);
  });

  it('clamps between 0 and 100', () => {
    const score = scorePitcher({
      recentEra: 0.0,
      recentWhip: 0.0,
      strikeOuts: 500,
      baseOnBalls: 0,
      inningsPitched: 100,
      earnedRuns: 0,
    });
    expect(score).toBeLessThanOrEqual(100);
    expect(score).toBeGreaterThanOrEqual(0);
  });
});

describe('getHotColdStatus', () => {
  it('returns Hot for 80+', () => {
    expect(getHotColdStatus(80)).toBe('Hot');
    expect(getHotColdStatus(100)).toBe('Hot');
  });
  it('returns Warm for 60-79', () => {
    expect(getHotColdStatus(60)).toBe('Warm');
    expect(getHotColdStatus(79)).toBe('Warm');
  });
  it('returns Neutral for 40-59', () => {
    expect(getHotColdStatus(40)).toBe('Neutral');
    expect(getHotColdStatus(59)).toBe('Neutral');
  });
  it('returns Cold for 20-39', () => {
    expect(getHotColdStatus(20)).toBe('Cold');
    expect(getHotColdStatus(39)).toBe('Cold');
  });
  it('returns Ice Cold for under 20', () => {
    expect(getHotColdStatus(0)).toBe('Ice Cold');
    expect(getHotColdStatus(19)).toBe('Ice Cold');
  });
});
