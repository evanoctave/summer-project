import {
  HittingMetrics,
  PitchingMetrics,
  ChartDataPoint,
  ComparisonRow,
  ScoreComponent,
  ScoreTrend,
  SeasonDelta,
  PerformanceStatus,
} from '../types/analysis';
import {
  HittingStats,
  PitchingStats,
  HittingGameLog,
  PitchingGameLog,
} from '../types/player';
import { parseAverage, parseInnings } from '../utils/normalizeStats';
import { formatShortDate } from '../utils/dateUtils';
import { scoreHitter, scorePitcher, getHotColdStatus, trendDirection } from '../utils/hotColdScore';
import { LEAGUE_2026 } from '../utils/leagueBaseline';

export interface AnalysisResult {
  sampleSize: number;
  hotColdScore: number;
  status: PerformanceStatus;
  metrics: HittingMetrics | PitchingMetrics;
  components: ScoreComponent[];
  trend: ScoreTrend;
  seasonDelta: SeasonDelta | null;
  summary: string;
  strengths: string[];
  concerns: string[];
  chartData: ChartDataPoint[];
}

// ─── Hitter analysis ──────────────────────────────────────────────────────────

export function hitterMetricsFromLogs(logs: HittingGameLog[]): HittingMetrics {
  const sum = (f: (g: HittingGameLog) => number) => logs.reduce((s, g) => s + f(g), 0);
  const ab = sum((g) => g.stats.atBats);
  const h = sum((g) => g.stats.hits);
  const hr = sum((g) => g.stats.homeRuns);
  const rbi = sum((g) => g.stats.rbi);
  const bb = sum((g) => g.stats.baseOnBalls);
  const so = sum((g) => g.stats.strikeOuts);
  const d = sum((g) => g.stats.doubles);
  const t = sum((g) => g.stats.triples);
  const pa = sum((g) => g.stats.plateAppearances) || ab + bb;

  const singles = h - d - t - hr;
  const tb = singles + 2 * d + 3 * t + 4 * hr;
  const avg = ab > 0 ? h / ab : 0;
  const obp = ab + bb > 0 ? (h + bb) / (ab + bb) : 0;
  const slg = ab > 0 ? tb / ab : 0;

  return {
    games: logs.length,
    recentAvg: avg,
    recentObp: obp,
    recentSlg: slg,
    recentOps: obp + slg,
    homeRuns: hr,
    rbi,
    hits: h,
    atBats: ab,
    strikeoutRateEstimate: pa > 0 ? so / pa : 0,
    walkRateEstimate: pa > 0 ? bb / pa : 0,
  };
}

function hitterMetricsFromSeason(s: HittingStats): HittingMetrics {
  const pa = s.plateAppearances || s.atBats + s.baseOnBalls;
  return {
    games: s.gamesPlayed,
    recentAvg: parseAverage(s.avg),
    recentObp: parseAverage(s.obp),
    recentSlg: parseAverage(s.slg),
    recentOps: parseAverage(s.ops),
    homeRuns: s.homeRuns,
    rbi: s.rbi,
    hits: s.hits,
    atBats: s.atBats,
    strikeoutRateEstimate: pa > 0 ? s.strikeOuts / pa : 0,
    walkRateEstimate: pa > 0 ? s.baseOnBalls / pa : 0,
  };
}

export function analyzeHitter(
  logs: HittingGameLog[],
  seasonStats: HittingStats,
  limit = 15
): AnalysisResult {
  const recent = logs.slice(0, limit);
  const n = recent.length;

  const metrics = n === 0 ? hitterMetricsFromSeason(seasonStats) : hitterMetricsFromLogs(recent);
  const { score, components } = scoreHitter(metrics);
  const status = getHotColdStatus(score);

  const windowScore = (k: number) =>
    recent.length >= Math.min(k, 3) && recent.length > 0
      ? scoreHitter(hitterMetricsFromLogs(recent.slice(0, k))).score
      : null;
  const trend: ScoreTrend = {
    last5: windowScore(5),
    last10: windowScore(10),
    last15: windowScore(15),
    direction: trendDirection(windowScore(5), windowScore(15)),
  };

  const seasonOps = parseAverage(seasonStats.ops);
  const seasonDelta: SeasonDelta | null = n > 0 && seasonStats.atBats > 0
    ? { label: 'OPS', recent: metrics.recentOps, season: seasonOps, delta: metrics.recentOps - seasonOps, direction: 'higher' }
    : null;

  return {
    sampleSize: n,
    hotColdScore: score,
    status,
    metrics,
    components,
    trend,
    seasonDelta,
    summary: generateHitterSummary(n, status, metrics, trend),
    strengths: generateHitterStrengths(metrics),
    concerns: generateHitterConcerns(metrics),
    chartData: buildHitterChartData(recent),
  };
}

// ─── Pitcher analysis ─────────────────────────────────────────────────────────

export function pitcherMetricsFromLogs(logs: PitchingGameLog[], seasonStats: PitchingStats): PitchingMetrics {
  const sum = (f: (g: PitchingGameLog) => number) => logs.reduce((s, g) => s + f(g), 0);
  const ip = sum((g) => parseInnings(g.stats.inningsPitched));
  const er = sum((g) => g.stats.earnedRuns);
  const h = sum((g) => g.stats.hits);
  const bb = sum((g) => g.stats.baseOnBalls);
  const so = sum((g) => g.stats.strikeOuts);
  const starts = logs.filter((g) => g.stats.gameStarted).length;
  const clean = logs.filter((g) => g.stats.earnedRuns === 0).length;

  const role = inferRole(seasonStats, starts, logs.length);

  return {
    games: logs.length,
    role,
    recentEra: ip > 0 ? (er / ip) * 9 : parseAverage(seasonStats.era),
    recentWhip: ip > 0 ? (bb + h) / ip : parseAverage(seasonStats.whip),
    strikeOuts: so,
    baseOnBalls: bb,
    hits: h,
    inningsPitched: ip,
    earnedRuns: er,
    kPer9: ip > 0 ? (so / ip) * 9 : 0,
    bbPer9: ip > 0 ? (bb / ip) * 9 : 0,
    ipPerOuting: logs.length > 0 ? ip / logs.length : 0,
    cleanOutingRate: logs.length > 0 ? clean / logs.length : null,
  };
}

function pitcherMetricsFromSeason(s: PitchingStats): PitchingMetrics {
  const ip = parseInnings(s.inningsPitched);
  const era = parseAverage(s.era);
  return {
    games: s.gamesPlayed,
    role: inferRole(s, s.gamesStarted, s.gamesPlayed),
    recentEra: era,
    recentWhip: parseAverage(s.whip),
    strikeOuts: s.strikeOuts,
    baseOnBalls: s.baseOnBalls,
    hits: s.hits,
    inningsPitched: ip,
    earnedRuns: s.earnedRuns || (ip > 0 ? Math.round((era * ip) / 9) : 0),
    kPer9: ip > 0 ? (s.strikeOuts / ip) * 9 : 0,
    bbPer9: ip > 0 ? (s.baseOnBalls / ip) * 9 : 0,
    ipPerOuting: s.gamesPlayed > 0 ? ip / s.gamesPlayed : 0,
    cleanOutingRate: null,
  };
}

function inferRole(season: PitchingStats, startsInSample: number, gamesInSample: number): 'starter' | 'reliever' {
  if (gamesInSample > 0) return startsInSample / gamesInSample >= 0.5 ? 'starter' : 'reliever';
  if (season.gamesPlayed > 0) return season.gamesStarted / season.gamesPlayed >= 0.5 ? 'starter' : 'reliever';
  return 'starter';
}

export function analyzePitcher(
  logs: PitchingGameLog[],
  seasonStats: PitchingStats,
  limit = 15
): AnalysisResult {
  const recent = logs.slice(0, limit);
  const n = recent.length;

  const metrics = n === 0 ? pitcherMetricsFromSeason(seasonStats) : pitcherMetricsFromLogs(recent, seasonStats);
  const { score, components } = scorePitcher(metrics);
  const status = getHotColdStatus(score);

  const windowScore = (k: number) =>
    recent.length > 0
      ? scorePitcher(pitcherMetricsFromLogs(recent.slice(0, k), seasonStats)).score
      : null;
  const trend: ScoreTrend = {
    last5: windowScore(5),
    last10: windowScore(10),
    last15: windowScore(15),
    direction: trendDirection(windowScore(5), windowScore(15)),
  };

  const seasonEra = parseAverage(seasonStats.era);
  const seasonDelta: SeasonDelta | null = n > 0 && parseInnings(seasonStats.inningsPitched) > 0
    ? { label: 'ERA', recent: metrics.recentEra, season: seasonEra, delta: metrics.recentEra - seasonEra, direction: 'lower' }
    : null;

  return {
    sampleSize: n,
    hotColdScore: score,
    status,
    metrics,
    components,
    trend,
    seasonDelta,
    summary: generatePitcherSummary(n, status, metrics, trend),
    strengths: generatePitcherStrengths(metrics),
    concerns: generatePitcherConcerns(metrics),
    chartData: buildPitcherChartData(recent, seasonStats),
  };
}

// ─── Chart data ───────────────────────────────────────────────────────────────

function buildHitterChartData(logs: HittingGameLog[]): ChartDataPoint[] {
  const chrono = [...logs].reverse();
  return chrono.map((g, i) => {
    const window = chrono.slice(Math.max(0, i - 4), i + 1);
    return {
      date: formatShortDate(g.date),
      opponent: g.opponent,
      hits: g.stats.hits,
      homeRuns: g.stats.homeRuns,
      rbi: g.stats.rbi,
      totalBases: g.stats.totalBases,
      rollingScore: scoreHitter(hitterMetricsFromLogs(window)).score,
    };
  });
}

function buildPitcherChartData(logs: PitchingGameLog[], season: PitchingStats): ChartDataPoint[] {
  const chrono = [...logs].reverse();
  return chrono.map((g, i) => {
    const window = chrono.slice(Math.max(0, i - 4), i + 1);
    return {
      date: formatShortDate(g.date),
      opponent: g.opponent,
      strikeOuts: g.stats.strikeOuts,
      earnedRuns: g.stats.earnedRuns,
      inningsPitched: Number(parseInnings(g.stats.inningsPitched).toFixed(2)),
      baseOnBalls: g.stats.baseOnBalls,
      rollingScore: scorePitcher(pitcherMetricsFromLogs(window, season)).score,
    };
  });
}

// ─── Summaries ────────────────────────────────────────────────────────────────

const fmt3 = (v: number) => v.toFixed(3).replace(/^0\./, '.');

function trendClause(t: ScoreTrend, noun: string): string {
  if (t.direction === 'heating') return ` The last five ${noun} have been even better.`;
  if (t.direction === 'cooling') return ` The last five ${noun} have cooled off.`;
  return '';
}

function generateHitterSummary(games: number, status: string, m: HittingMetrics, t: ScoreTrend): string {
  const span = games > 0 ? `the last ${games} games` : 'the season so far';
  const line = `${fmt3(m.recentAvg)} with a ${fmt3(m.recentOps)} OPS, ${m.homeRuns} HR and ${m.rbi} RBI`;
  const tone: Record<string, string> = {
    'Hot': 'elite production',
    'Warm': 'solidly above-average production',
    'Neutral': 'roughly league-average production',
    'Cold': 'below-average production',
    'Ice Cold': 'a deep slump',
  };
  return `Over ${span}: ${line} — ${tone[status]}.${trendClause(t, 'games')}`;
}

function generatePitcherSummary(games: number, status: string, m: PitchingMetrics, t: ScoreTrend): string {
  const span = games > 0 ? `the last ${games} outings` : 'the season so far';
  const line = `${m.recentEra.toFixed(2)} ERA and ${m.recentWhip.toFixed(2)} WHIP over ${m.inningsPitched.toFixed(1)} IP with ${m.strikeOuts} K`;
  const tone: Record<string, string> = {
    'Hot': 'dominant stuff',
    'Warm': 'quality work',
    'Neutral': 'league-average results',
    'Cold': 'struggles with command and run prevention',
    'Ice Cold': 'results well below their standard',
  };
  return `Over ${span}: ${line} — ${tone[status]}.${trendClause(t, 'outings')}`;
}

// ─── Strengths ────────────────────────────────────────────────────────────────

const H = LEAGUE_2026.hitting;
const P = LEAGUE_2026.pitching;

function generateHitterStrengths(m: HittingMetrics): string[] {
  const out: string[] = [];
  const per15 = (v: number) => (m.games > 0 ? (v * 15) / m.games : v);
  if (m.recentAvg >= 0.3) out.push(`Hitting ${fmt3(m.recentAvg)} — well above the ${fmt3(H.avg)} league average`);
  if (m.recentOps >= 0.9) out.push(`${fmt3(m.recentOps)} OPS clears the .900 elite line`);
  else if (m.recentOps >= H.ops + 0.08) out.push(`${fmt3(m.recentOps)} OPS is comfortably above average`);
  if (per15(m.homeRuns) >= 4) out.push(`${m.homeRuns} HR in the sample — real power`);
  if (per15(m.rbi) >= 12) out.push(`Driving in runs: ${m.rbi} RBI`);
  if (m.walkRateEstimate >= 0.12) out.push(`Patient at the plate (${(m.walkRateEstimate * 100).toFixed(1)}% walk rate)`);
  if (m.strikeoutRateEstimate <= 0.16) out.push(`Rarely strikes out (${(m.strikeoutRateEstimate * 100).toFixed(1)}% K rate)`);
  return out.length > 0 ? out : ['Holding down a regular spot in the lineup'];
}

function generatePitcherStrengths(m: PitchingMetrics): string[] {
  const out: string[] = [];
  if (m.recentEra <= 2.5) out.push(`${m.recentEra.toFixed(2)} ERA is ace territory`);
  else if (m.recentEra <= 3.3) out.push(`${m.recentEra.toFixed(2)} ERA is well below the ${P.era.toFixed(2)} league average`);
  if (m.recentWhip <= 1.05) out.push(`${m.recentWhip.toFixed(2)} WHIP — very few baserunners`);
  if (m.kPer9 >= 10.5) out.push(`Missing bats: ${m.kPer9.toFixed(1)} K/9`);
  if (m.bbPer9 <= 2.0 && m.inningsPitched >= 5) out.push(`Elite command — ${m.bbPer9.toFixed(1)} BB/9`);
  if (m.role === 'starter' && m.ipPerOuting >= 6.3) out.push(`Working deep: ${m.ipPerOuting.toFixed(1)} innings per start`);
  if (m.role === 'reliever' && m.cleanOutingRate !== null && m.cleanOutingRate >= 0.85) {
    out.push(`${Math.round(m.cleanOutingRate * 100)}% of outings scoreless`);
  }
  return out.length > 0 ? out : ['Taking the ball every turn'];
}

// ─── Concerns ─────────────────────────────────────────────────────────────────

function generateHitterConcerns(m: HittingMetrics): string[] {
  const out: string[] = [];
  const per15 = (v: number) => (m.games > 0 ? (v * 15) / m.games : v);
  if (m.recentAvg < 0.2) out.push(`Average has sunk to ${fmt3(m.recentAvg)}`);
  else if (m.recentAvg < 0.23) out.push(`Average is a soft ${fmt3(m.recentAvg)}`);
  if (m.strikeoutRateEstimate > 0.3) out.push(`Striking out in ${(m.strikeoutRateEstimate * 100).toFixed(0)}% of plate appearances`);
  else if (m.strikeoutRateEstimate > 0.26) out.push('Strikeout rate is running above league average');
  if (m.recentOps < 0.62) out.push(`${fmt3(m.recentOps)} OPS — very little production`);
  else if (m.recentOps < H.ops - 0.05) out.push(`${fmt3(m.recentOps)} OPS is below league average`);
  if (m.homeRuns === 0 && m.games >= 8) out.push('No home runs in the sample');
  else if (per15(m.homeRuns) < 1 && m.games >= 8) out.push('Power has gone quiet');
  if (m.walkRateEstimate < 0.05) out.push(`Rarely walking (${(m.walkRateEstimate * 100).toFixed(1)}%)`);
  return out;
}

function generatePitcherConcerns(m: PitchingMetrics): string[] {
  const out: string[] = [];
  if (m.recentEra >= 5.5) out.push(`${m.recentEra.toFixed(2)} ERA — getting hit hard`);
  else if (m.recentEra >= P.era + 0.6) out.push(`${m.recentEra.toFixed(2)} ERA is above league average`);
  if (m.recentWhip >= 1.5) out.push(`${m.recentWhip.toFixed(2)} WHIP — traffic on the bases every inning`);
  else if (m.recentWhip >= 1.38) out.push('WHIP is trending upward');
  if (m.bbPer9 >= 4.5) out.push(`Command is off: ${m.bbPer9.toFixed(1)} BB/9`);
  else if (m.bbPer9 >= 3.6) out.push('Walks are creeping up');
  if (m.kPer9 < 6.5 && m.inningsPitched >= 5) out.push(`Not missing bats (${m.kPer9.toFixed(1)} K/9)`);
  if (m.role === 'starter' && m.ipPerOuting < 4.5 && m.games >= 3) out.push('Short outings are taxing the bullpen');
  return out;
}

// ─── Comparison helpers ───────────────────────────────────────────────────────

const cmp = (a: number, b: number, lowerIsBetter = false): 'playerA' | 'playerB' | 'tied' => {
  if (lowerIsBetter) { a = -a; b = -b; }
  if (a > b) return 'playerA';
  if (b > a) return 'playerB';
  return 'tied';
};

export function buildHittingComparisonRows(
  statsA: HittingStats,
  scoreA: number | undefined,
  statsB: HittingStats,
  scoreB: number | undefined
): ComparisonRow[] {
  const rows: ComparisonRow[] = [
    { label: 'Games', playerA: statsA.gamesPlayed, playerB: statsB.gamesPlayed, advantage: 'tied' },
    { label: 'Batting Avg', playerA: statsA.avg, playerB: statsB.avg, advantage: cmp(parseAverage(statsA.avg), parseAverage(statsB.avg)) },
    { label: 'OBP', playerA: statsA.obp, playerB: statsB.obp, advantage: cmp(parseAverage(statsA.obp), parseAverage(statsB.obp)) },
    { label: 'SLG', playerA: statsA.slg, playerB: statsB.slg, advantage: cmp(parseAverage(statsA.slg), parseAverage(statsB.slg)) },
    { label: 'OPS', playerA: statsA.ops, playerB: statsB.ops, advantage: cmp(parseAverage(statsA.ops), parseAverage(statsB.ops)) },
    { label: 'Hits', playerA: statsA.hits, playerB: statsB.hits, advantage: cmp(statsA.hits, statsB.hits) },
    { label: 'Doubles', playerA: statsA.doubles, playerB: statsB.doubles, advantage: cmp(statsA.doubles, statsB.doubles) },
    { label: 'Home Runs', playerA: statsA.homeRuns, playerB: statsB.homeRuns, advantage: cmp(statsA.homeRuns, statsB.homeRuns) },
    { label: 'RBI', playerA: statsA.rbi, playerB: statsB.rbi, advantage: cmp(statsA.rbi, statsB.rbi) },
    { label: 'Runs', playerA: statsA.runs, playerB: statsB.runs, advantage: cmp(statsA.runs, statsB.runs) },
    { label: 'Walks', playerA: statsA.baseOnBalls, playerB: statsB.baseOnBalls, advantage: cmp(statsA.baseOnBalls, statsB.baseOnBalls) },
    { label: 'Strikeouts', playerA: statsA.strikeOuts, playerB: statsB.strikeOuts, advantage: cmp(statsA.strikeOuts, statsB.strikeOuts, true) },
    { label: 'Stolen Bases', playerA: statsA.stolenBases, playerB: statsB.stolenBases, advantage: cmp(statsA.stolenBases, statsB.stolenBases) },
  ];
  const wA = statsA.advancedMetrics.woba, wB = statsB.advancedMetrics.woba;
  if (wA !== null && wB !== null) {
    rows.push({ label: 'wOBA', playerA: fmt3(wA), playerB: fmt3(wB), advantage: cmp(wA, wB) });
  }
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
  const rows: ComparisonRow[] = [
    { label: 'Games', playerA: statsA.gamesPlayed, playerB: statsB.gamesPlayed, advantage: 'tied' },
    { label: 'W-L', playerA: `${statsA.wins}-${statsA.losses}`, playerB: `${statsB.wins}-${statsB.losses}`, advantage: cmp(statsA.wins - statsA.losses, statsB.wins - statsB.losses) },
    { label: 'ERA', playerA: statsA.era, playerB: statsB.era, advantage: cmp(parseAverage(statsA.era), parseAverage(statsB.era), true) },
    { label: 'WHIP', playerA: statsA.whip, playerB: statsB.whip, advantage: cmp(parseAverage(statsA.whip), parseAverage(statsB.whip), true) },
    { label: 'Innings', playerA: statsA.inningsPitched, playerB: statsB.inningsPitched, advantage: cmp(parseInnings(statsA.inningsPitched), parseInnings(statsB.inningsPitched)) },
    { label: 'Strikeouts', playerA: statsA.strikeOuts, playerB: statsB.strikeOuts, advantage: cmp(statsA.strikeOuts, statsB.strikeOuts) },
    { label: 'K/9', playerA: statsA.kPer9, playerB: statsB.kPer9, advantage: cmp(parseAverage(statsA.kPer9), parseAverage(statsB.kPer9)) },
    { label: 'BB/9', playerA: statsA.bbPer9, playerB: statsB.bbPer9, advantage: cmp(parseAverage(statsA.bbPer9), parseAverage(statsB.bbPer9), true) },
    { label: 'HR/9', playerA: statsA.hrPer9, playerB: statsB.hrPer9, advantage: cmp(parseAverage(statsA.hrPer9), parseAverage(statsB.hrPer9), true) },
    { label: 'Opp. Avg', playerA: statsA.avg, playerB: statsB.avg, advantage: cmp(parseAverage(statsA.avg), parseAverage(statsB.avg), true) },
    { label: 'Saves', playerA: statsA.saves, playerB: statsB.saves, advantage: cmp(statsA.saves, statsB.saves) },
  ];
  const fA = statsA.advancedMetrics.fip, fB = statsB.advancedMetrics.fip;
  if (fA !== null && fB !== null) {
    rows.push({ label: 'FIP', playerA: fA.toFixed(2), playerB: fB.toFixed(2), advantage: cmp(fA, fB, true) });
  }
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
  const contested = rows.filter((r) => r.advantage !== 'tied').length;

  const isA = aWins > bWins;
  return {
    category: 'Overall Season Performance',
    playerId: isA ? idA : idB,
    reason: `${isA ? nameA : nameB} leads ${isA ? aWins : bWins} of ${contested} contested categories and carries a Hot/Cold score of ${isA ? scoreA : scoreB}.`,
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
  const contested = rows.filter((r) => r.advantage !== 'tied').length;

  const isA = aWins > bWins;
  return {
    category: 'Overall Career Performance',
    playerId: isA ? idA : idB,
    reason: `${isA ? nameA : nameB} leads ${isA ? aWins : bWins} of ${contested} contested career categories.`,
  };
}

export function determineRangeWinner(
  rows: ComparisonRow[],
  nameA: string,
  idA: number,
  nameB: string,
  idB: number,
  from: string,
  to: string
): { category: string; playerId: number; reason: string } | null {
  const aWins = rows.filter((r) => r.advantage === 'playerA').length;
  const bWins = rows.filter((r) => r.advantage === 'playerB').length;
  if (aWins === bWins) return null;
  const contested = rows.filter((r) => r.advantage !== 'tied').length;

  const isA = aWins > bWins;
  const span = from === to ? from : `${from}–${to}`;
  return {
    category: `Overall Performance, ${span}`,
    playerId: isA ? idA : idB,
    reason: `${isA ? nameA : nameB} leads ${isA ? aWins : bWins} of ${contested} contested categories across ${span}.`,
  };
}
