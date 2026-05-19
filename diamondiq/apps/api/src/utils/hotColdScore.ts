import { HittingMetrics, PitchingMetrics, PerformanceStatus } from '../types/analysis';

export function scoreHitter(metrics: HittingMetrics): number {
  let score = 50;

  // --- Positive ---
  if (metrics.recentOps >= 0.9) score += 15;
  else if (metrics.recentOps >= 0.8) score += 8;

  if (metrics.recentAvg >= 0.3) score += 10;
  else if (metrics.recentAvg >= 0.27) score += 5;

  if (metrics.homeRuns >= 4) score += 10;
  else if (metrics.homeRuns >= 2) score += 5;

  if (metrics.rbi >= 10) score += 8;
  else if (metrics.rbi >= 6) score += 4;

  if (metrics.walkRateEstimate >= 0.1) score += 5;

  // --- Negative ---
  if (metrics.recentAvg < 0.22) score -= 10;
  else if (metrics.recentAvg < 0.25) score -= 5;

  if (metrics.strikeoutRateEstimate > 0.28) score -= 8;
  else if (metrics.strikeoutRateEstimate > 0.22) score -= 4;

  if (metrics.recentOps < 0.65) score -= 10;
  else if (metrics.recentOps < 0.7) score -= 5;

  return clamp(Math.round(score), 0, 100);
}

export function scorePitcher(metrics: PitchingMetrics): number {
  let score = 50;

  // --- Positive ---
  if (metrics.recentEra <= 3.0) score += 15;
  else if (metrics.recentEra <= 3.75) score += 8;

  if (metrics.recentWhip <= 1.15) score += 10;
  else if (metrics.recentWhip <= 1.3) score += 5;

  // K rate bonus: 1 K per inning is solid
  const kPerInning = metrics.inningsPitched > 0
    ? metrics.strikeOuts / metrics.inningsPitched
    : 0;
  if (kPerInning >= 1.0) score += 10;
  else if (kPerInning >= 0.8) score += 5;

  // IP per outing: prefer pitchers going deep
  const estOutings = Math.max(1, Math.round(metrics.inningsPitched / 5.5));
  if (metrics.inningsPitched / estOutings >= 6) score += 5;

  // --- Negative ---
  if (metrics.recentEra >= 5.0) score -= 12;
  else if (metrics.recentEra >= 4.5) score -= 6;

  if (metrics.recentWhip >= 1.5) score -= 10;
  else if (metrics.recentWhip >= 1.4) score -= 5;

  const bb9 = metrics.inningsPitched > 0
    ? (metrics.baseOnBalls / metrics.inningsPitched) * 9
    : 0;
  if (bb9 >= 4) score -= 8;
  else if (bb9 >= 3) score -= 4;

  return clamp(Math.round(score), 0, 100);
}

export function getHotColdStatus(score: number): PerformanceStatus {
  if (score >= 80) return 'Hot';
  if (score >= 60) return 'Warm';
  if (score >= 40) return 'Neutral';
  if (score >= 20) return 'Cold';
  return 'Ice Cold';
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
