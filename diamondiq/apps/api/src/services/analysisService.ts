import {
  HittingMetrics,
  PitchingMetrics,
  ChartDataPoint,
  ComparisonRow,
} from '../types/analysis';
import {
  HittingStats,
  PitchingStats,
  HittingGameLog,
  PitchingGameLog,
} from '../types/player';
import { parseAverage, parseInnings } from '../utils/normalizeStats';
import { formatShortDate } from '../utils/dateUtils';
import { scoreHitter, scorePitcher, getHotColdStatus } from '../utils/hotColdScore';

// ─── Hitter analysis ──────────────────────────────────────────────────────────

export function analyzeHitter(
  logs: HittingGameLog[],
  seasonStats: HittingStats,
  limit = 15
) {
  const recent = logs.slice(0, limit);
  const n = recent.length;

  let metrics: HittingMetrics;

  if (n === 0) {
    // No game logs — derive from season stats
    const totalPA = seasonStats.atBats + seasonStats.baseOnBalls;
    metrics = {
      recentAvg: parseAverage(seasonStats.avg),
      recentOps: parseAverage(seasonStats.ops),
      homeRuns: seasonStats.homeRuns,
      rbi: seasonStats.rbi,
      strikeoutRateEstimate: totalPA > 0 ? seasonStats.strikeOuts / totalPA : 0,
      walkRateEstimate: totalPA > 0 ? seasonStats.baseOnBalls / totalPA : 0,
    };
  } else {
    const totalAB = recent.reduce((s, g) => s + g.stats.atBats, 0);
    const totalHits = recent.reduce((s, g) => s + g.stats.hits, 0);
    const totalHR = recent.reduce((s, g) => s + g.stats.homeRuns, 0);
    const totalRBI = recent.reduce((s, g) => s + g.stats.rbi, 0);
    const totalBB = recent.reduce((s, g) => s + g.stats.baseOnBalls, 0);
    const totalSO = recent.reduce((s, g) => s + g.stats.strikeOuts, 0);
    const totalDbl = recent.reduce((s, g) => s + (g.stats.doubles ?? 0), 0);
    const totalTpl = recent.reduce((s, g) => s + (g.stats.triples ?? 0), 0);

    const recentAvg = totalAB > 0 ? totalHits / totalAB : parseAverage(seasonStats.avg);
    const recentOBP = (totalAB + totalBB) > 0
      ? (totalHits + totalBB) / (totalAB + totalBB)
      : parseAverage(seasonStats.obp);
    const singles = totalHits - totalDbl - totalTpl - totalHR;
    const totalBases = singles + 2 * totalDbl + 3 * totalTpl + 4 * totalHR;
    const recentSLG = totalAB > 0 ? totalBases / totalAB : parseAverage(seasonStats.slg);

    const totalPA = totalAB + totalBB;
    metrics = {
      recentAvg,
      recentOps: recentOBP + recentSLG,
      homeRuns: totalHR,
      rbi: totalRBI,
      strikeoutRateEstimate: totalPA > 0 ? totalSO / totalPA : 0,
      walkRateEstimate: totalPA > 0 ? totalBB / totalPA : 0,
    };
  }

  const hotColdScore = scoreHitter(metrics);
  const status = getHotColdStatus(hotColdScore);

  return {
    hotColdScore,
    status,
    metrics,
    summary: generateHitterSummary(n || seasonStats.gamesPlayed, status, metrics),
    strengths: generateHitterStrengths(metrics),
    concerns: generateHitterConcerns(metrics),
    chartData: buildHitterChartData(recent),
  };
}

// ─── Pitcher analysis ─────────────────────────────────────────────────────────

export function analyzePitcher(
  logs: PitchingGameLog[],
  seasonStats: PitchingStats,
  limit = 15
) {
  const recent = logs.slice(0, limit);
  const n = recent.length;

  let metrics: PitchingMetrics;

  if (n === 0) {
    const ip = parseInnings(seasonStats.inningsPitched);
    metrics = {
      recentEra: parseAverage(seasonStats.era),
      recentWhip: parseAverage(seasonStats.whip),
      strikeOuts: seasonStats.strikeOuts,
      baseOnBalls: seasonStats.baseOnBalls,
      inningsPitched: ip,
      earnedRuns: ip > 0 ? Math.round((parseAverage(seasonStats.era) * ip) / 9) : 0,
    };
  } else {
    const totalIP = recent.reduce((s, g) => s + parseInnings(g.stats.inningsPitched), 0);
    const totalER = recent.reduce((s, g) => s + g.stats.earnedRuns, 0);
    const totalH = recent.reduce((s, g) => s + g.stats.hits, 0);
    const totalBB = recent.reduce((s, g) => s + g.stats.baseOnBalls, 0);
    const totalSO = recent.reduce((s, g) => s + g.stats.strikeOuts, 0);

    metrics = {
      recentEra: totalIP > 0 ? (totalER / totalIP) * 9 : parseAverage(seasonStats.era),
      recentWhip: totalIP > 0 ? (totalBB + totalH) / totalIP : parseAverage(seasonStats.whip),
      strikeOuts: totalSO,
      baseOnBalls: totalBB,
      inningsPitched: totalIP,
      earnedRuns: totalER,
    };
  }

  const hotColdScore = scorePitcher(metrics);
  const status = getHotColdStatus(hotColdScore);

  return {
    hotColdScore,
    status,
    metrics,
    summary: generatePitcherSummary(n || seasonStats.gamesPlayed, status, metrics),
    strengths: generatePitcherStrengths(metrics),
    concerns: generatePitcherConcerns(metrics),
    chartData: buildPitcherChartData(recent),
  };
}

// ─── Chart data ───────────────────────────────────────────────────────────────

function buildHitterChartData(logs: HittingGameLog[]): ChartDataPoint[] {
  return [...logs].reverse().map((g) => ({
    date: formatShortDate(g.date),
    hits: g.stats.hits,
    homeRuns: g.stats.homeRuns,
    rbi: g.stats.rbi,
  }));
}

function buildPitcherChartData(logs: PitchingGameLog[]): ChartDataPoint[] {
  return [...logs].reverse().map((g) => ({
    date: formatShortDate(g.date),
    strikeOuts: g.stats.strikeOuts,
    earnedRuns: g.stats.earnedRuns,
    inningsPitched: parseInnings(g.stats.inningsPitched),
  }));
}

// ─── Summaries ────────────────────────────────────────────────────────────────

function generateHitterSummary(
  games: number,
  status: string,
  m: HittingMetrics
): string {
  const g = games || 'recent';
  if (status === 'Hot') {
    return `Over the last ${g} games, this hitter is producing at an elite level with strong contact and power numbers.`;
  }
  if (status === 'Warm') {
    return `Over the last ${g} games, this hitter is performing above average with several standout contributions.`;
  }
  if (status === 'Neutral') {
    return `Over the last ${g} games, this hitter is producing near league-average numbers with mixed results.`;
  }
  if (status === 'Cold') {
    return `Over the last ${g} games, this hitter has struggled to find consistency at the plate.`;
  }
  return `Over the last ${g} games, this hitter is in a significant slump and well below their typical production.`;
}

function generatePitcherSummary(
  games: number,
  status: string,
  m: PitchingMetrics
): string {
  const g = games || 'recent';
  if (status === 'Hot') {
    return `Over the last ${g} outings, this pitcher is dealing — keeping hitters off balance with excellent command and strikeout production.`;
  }
  if (status === 'Warm') {
    return `Over the last ${g} outings, this pitcher is performing solidly with quality outings and consistent strikeout production.`;
  }
  if (status === 'Neutral') {
    return `Over the last ${g} outings, this pitcher is mixing good and bad outings, producing results near league average.`;
  }
  if (status === 'Cold') {
    return `Over the last ${g} outings, this pitcher has struggled with command and allowing runs at an elevated clip.`;
  }
  return `Over the last ${g} outings, this pitcher has been significantly below their standard, with high ERA and WHIP.`;
}

// ─── Strengths ────────────────────────────────────────────────────────────────

function generateHitterStrengths(m: HittingMetrics): string[] {
  const out: string[] = [];
  if (m.recentAvg >= 0.3) out.push('Batting average is at or above .300');
  if (m.recentOps >= 0.9) out.push('OPS is above .900, an elite threshold');
  if (m.homeRuns >= 4) out.push('Power production is strong with multiple home runs');
  if (m.rbi >= 10) out.push('Driving in runs at a high rate');
  if (m.walkRateEstimate >= 0.1) out.push('Showing solid plate discipline with walks');
  if (m.strikeoutRateEstimate < 0.18) out.push('Making consistent contact with a low strikeout rate');
  return out.length > 0 ? out : ['Maintaining a consistent presence in the lineup'];
}

function generatePitcherStrengths(m: PitchingMetrics): string[] {
  const out: string[] = [];
  if (m.recentEra <= 3.0) out.push('ERA is below 3.00, which is ace-level performance');
  if (m.recentWhip <= 1.15) out.push('WHIP under 1.15 shows excellent run prevention');
  const kPerIP = m.inningsPitched > 0 ? m.strikeOuts / m.inningsPitched : 0;
  if (kPerIP >= 1.0) out.push('Striking out at least one batter per inning');
  if (m.inningsPitched > 0) {
    const estOutings = Math.max(1, Math.round(m.inningsPitched / 5.5));
    if (m.inningsPitched / estOutings >= 6) out.push('Consistently going deep into games');
  }
  const bb9 = m.inningsPitched > 0 ? (m.baseOnBalls / m.inningsPitched) * 9 : 0;
  if (bb9 < 2.5) out.push('Excellent command — keeping walk totals very low');
  return out.length > 0 ? out : ['Keeping the team competitive in each outing'];
}

// ─── Concerns ─────────────────────────────────────────────────────────────────

function generateHitterConcerns(m: HittingMetrics): string[] {
  const out: string[] = [];
  if (m.recentAvg < 0.22) out.push('Batting average has dropped well below .220');
  else if (m.recentAvg < 0.25) out.push('Batting average has slipped below .250');
  if (m.strikeoutRateEstimate > 0.28) out.push('Strikeout rate is elevated — contact is an issue');
  else if (m.strikeoutRateEstimate > 0.22) out.push('Strikeouts are slightly above league average');
  if (m.recentOps < 0.65) out.push('OPS is below .650 — overall production is very low');
  else if (m.recentOps < 0.7) out.push('OPS has dipped below .700');
  if (m.homeRuns === 0) out.push('No home run power in the recent sample');
  if (m.walkRateEstimate < 0.05) out.push('Walk rate is low — plate discipline may be a concern');
  return out;
}

function generatePitcherConcerns(m: PitchingMetrics): string[] {
  const out: string[] = [];
  if (m.recentEra >= 5.0) out.push('ERA above 5.00 is well above acceptable range');
  else if (m.recentEra >= 4.0) out.push('ERA has climbed above 4.00 in recent outings');
  if (m.recentWhip >= 1.5) out.push('WHIP at 1.50+ means runners are consistently reaching base');
  else if (m.recentWhip >= 1.35) out.push('WHIP is trending upward — baserunners are a concern');
  const bb9 = m.inningsPitched > 0 ? (m.baseOnBalls / m.inningsPitched) * 9 : 0;
  if (bb9 >= 4) out.push('Walk rate is very high — command needs improvement');
  else if (bb9 >= 3) out.push('Walking batters at a concerning rate');
  if (m.earnedRuns > 0 && m.inningsPitched > 0 && m.earnedRuns / m.inningsPitched > 0.6) {
    out.push('Allowing earned runs at a high rate per inning');
  }
  return out;
}

// ─── Comparison helpers ───────────────────────────────────────────────────────

export function buildHittingComparisonRows(
  statsA: HittingStats,
  scoreA: number | undefined,
  statsB: HittingStats,
  scoreB: number | undefined
): ComparisonRow[] {
  const cmp = (a: number, b: number, lowerIsBetter = false): 'playerA' | 'playerB' | 'tied' => {
    if (lowerIsBetter) { a = -a; b = -b; }
    if (a > b) return 'playerA';
    if (b > a) return 'playerB';
    return 'tied';
  };

  const avgA = parseAverage(statsA.avg);
  const avgB = parseAverage(statsB.avg);
  const opsA = parseAverage(statsA.ops);
  const opsB = parseAverage(statsB.ops);

  const rows: ComparisonRow[] = [
    { label: 'Batting Avg', playerA: statsA.avg, playerB: statsB.avg, advantage: cmp(avgA, avgB) },
    { label: 'OPS', playerA: statsA.ops, playerB: statsB.ops, advantage: cmp(opsA, opsB) },
    { label: 'OBP', playerA: statsA.obp, playerB: statsB.obp, advantage: cmp(parseAverage(statsA.obp), parseAverage(statsB.obp)) },
    { label: 'SLG', playerA: statsA.slg, playerB: statsB.slg, advantage: cmp(parseAverage(statsA.slg), parseAverage(statsB.slg)) },
    { label: 'Home Runs', playerA: statsA.homeRuns, playerB: statsB.homeRuns, advantage: cmp(statsA.homeRuns, statsB.homeRuns) },
    { label: 'RBI', playerA: statsA.rbi, playerB: statsB.rbi, advantage: cmp(statsA.rbi, statsB.rbi) },
    { label: 'Strikeouts', playerA: statsA.strikeOuts, playerB: statsB.strikeOuts, advantage: cmp(statsA.strikeOuts, statsB.strikeOuts, true) },
    { label: 'Stolen Bases', playerA: statsA.stolenBases, playerB: statsB.stolenBases, advantage: cmp(statsA.stolenBases, statsB.stolenBases) },
  ];
  if (scoreA !== undefined && scoreB !== undefined) {
    rows.push({ label: 'Hot/Cold Score', playerA: scoreA, playerB: scoreB, advantage: cmp(scoreA, scoreB) });
  }
  return rows;
}

export function buildPitchingComparisonRows(
  statsA: PitchingStats,
  scoreA: number | undefined,
  statsB: PitchingStats,
  scoreB: number | undefined
): ComparisonRow[] {
  const cmp = (a: number, b: number, lowerIsBetter = false): 'playerA' | 'playerB' | 'tied' => {
    if (lowerIsBetter) { a = -a; b = -b; }
    if (a > b) return 'playerA';
    if (b > a) return 'playerB';
    return 'tied';
  };

  const rows: ComparisonRow[] = [
    { label: 'ERA', playerA: statsA.era, playerB: statsB.era, advantage: cmp(parseAverage(statsA.era), parseAverage(statsB.era), true) },
    { label: 'WHIP', playerA: statsA.whip, playerB: statsB.whip, advantage: cmp(parseAverage(statsA.whip), parseAverage(statsB.whip), true) },
    { label: 'Strikeouts', playerA: statsA.strikeOuts, playerB: statsB.strikeOuts, advantage: cmp(statsA.strikeOuts, statsB.strikeOuts) },
    { label: 'Walks', playerA: statsA.baseOnBalls, playerB: statsB.baseOnBalls, advantage: cmp(statsA.baseOnBalls, statsB.baseOnBalls, true) },
    { label: 'Wins', playerA: statsA.wins, playerB: statsB.wins, advantage: cmp(statsA.wins, statsB.wins) },
    { label: 'Innings Pitched', playerA: statsA.inningsPitched, playerB: statsB.inningsPitched, advantage: cmp(parseInnings(statsA.inningsPitched), parseInnings(statsB.inningsPitched)) },
    { label: 'Opp. Avg', playerA: statsA.avg, playerB: statsB.avg, advantage: cmp(parseAverage(statsA.avg), parseAverage(statsB.avg), true) },
  ];
  if (scoreA !== undefined && scoreB !== undefined) {
    rows.push({ label: 'Hot/Cold Score', playerA: scoreA, playerB: scoreB, advantage: cmp(scoreA, scoreB) });
  }
  return rows;
}

export function determineWinner(
  rows: ComparisonRow[],
  nameA: string,
  idA: number,
  nameB: string,
  idB: number,
  scoreA: number,
  scoreB: number
): { category: string; playerId: number; reason: string } | null {
  const aWins = rows.filter((r) => r.advantage === 'playerA').length;
  const bWins = rows.filter((r) => r.advantage === 'playerB').length;
  if (aWins === bWins) return null;

  const isA = aWins > bWins;
  return {
    category: 'Overall Season Performance',
    playerId: isA ? idA : idB,
    reason: `${isA ? nameA : nameB} leads in ${isA ? aWins : bWins} of ${rows.length} statistical categories with a Hot/Cold score of ${isA ? scoreA : scoreB}.`,
  };
}

export function determineCareerWinner(
  rows: ComparisonRow[],
  nameA: string,
  idA: number,
  nameB: string,
  idB: number
): { category: string; playerId: number; reason: string } | null {
  const aWins = rows.filter((r) => r.advantage === 'playerA').length;
  const bWins = rows.filter((r) => r.advantage === 'playerB').length;
  if (aWins === bWins) return null;

  const isA = aWins > bWins;
  return {
    category: 'Overall Career Performance',
    playerId: isA ? idA : idB,
    reason: `${isA ? nameA : nameB} leads in ${isA ? aWins : bWins} of ${rows.length} career statistical categories.`,
  };
}
