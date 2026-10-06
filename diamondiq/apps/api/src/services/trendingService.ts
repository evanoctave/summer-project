import { fetchFromMlb } from './mlbApi';
import * as playerService from './playerService';
import { analyzeHitter, analyzePitcher } from './analysisService';
import type { HittingStats, PitchingStats, HittingGameLog, PitchingGameLog } from '../types/player';
import type { PerformanceStatus, TrendDirection } from '../types/analysis';
import { TEAM_ABBR } from '../utils/teams';

export interface TrendingPlayer {
  playerId: number;
  name: string;
  teamId: number | null;
  team: string;
  position: string;
  group: 'hitting' | 'pitching';
  hotColdScore: number;
  status: PerformanceStatus;
  trend: TrendDirection;
  /** One-line stat summary for the card, e.g. ".340 / 5 HR / 1.102 OPS". */
  line: string;
  sampleSize: number;
}

export interface TrendingResponse {
  season: string;
  updatedAt: string;
  hot: TrendingPlayer[];
  cold: TrendingPlayer[];
  pool: number;
}

interface LeaderEntry {
  person: { id: number; fullName: string; primaryPosition?: { abbreviation: string } };
  team?: { id: number; name: string; abbreviation?: string };
}
interface LeadersResponse {
  leagueLeaders: Array<{ leaders: LeaderEntry[] }>;
}

const HITTERS = 30;
const PITCHERS = 20;
const CONCURRENCY = 8;
const REFRESH_MS = 10 * 60 * 1000;

let current: TrendingResponse | null = null;
let building: Promise<TrendingResponse> | null = null;
let timer: NodeJS.Timeout | null = null;

const fmt3 = (v: number) => v.toFixed(3).replace(/^0\./, '.');

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R | null>): Promise<R[]> {
  const out: R[] = [];
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const item = items[i++];
      try {
        const r = await fn(item);
        if (r !== null) out.push(r);
      } catch {
        // One bad player shouldn't sink the whole list.
      }
    }
  });
  await Promise.all(workers);
  return out;
}

async function leaderPool(group: 'hitting' | 'pitching', season: string, limit: number): Promise<LeaderEntry[]> {
  const data = await fetchFromMlb<LeadersResponse>('/stats/leaders', {
    leaderCategories: group === 'hitting' ? 'onBasePlusSlugging' : 'earnedRunAverage',
    season,
    sportId: '1',
    statGroup: group,
    playerPool: 'Qualified',
    leaderGameTypes: 'R',
    limit: String(limit),
    hydrate: 'person,team',
  });
  return data.leagueLeaders?.[0]?.leaders ?? [];
}

async function scoreEntry(entry: LeaderEntry, group: 'hitting' | 'pitching', season: string): Promise<TrendingPlayer | null> {
  const id = entry.person.id;
  const [stats, logs] = await Promise.all([
    playerService.getPlayerStats(id, season, group),
    playerService.getPlayerGameLogs(id, season, group, 15),
  ]);
  if (!stats.hasData || logs.logs.length < 5) return null;

  const a = group === 'hitting'
    ? analyzeHitter(logs.logs as HittingGameLog[], stats.stats as HittingStats)
    : analyzePitcher(logs.logs as PitchingGameLog[], stats.stats as PitchingStats);

  const line = group === 'hitting'
    ? (() => { const m = a.metrics as import('../types/analysis').HittingMetrics; return `${fmt3(m.recentAvg)} AVG · ${m.homeRuns} HR · ${fmt3(m.recentOps)} OPS`; })()
    : (() => { const m = a.metrics as import('../types/analysis').PitchingMetrics; return `${m.recentEra.toFixed(2)} ERA · ${m.recentWhip.toFixed(2)} WHIP · ${m.strikeOuts} K`; })();

  return {
    playerId: id,
    name: entry.person.fullName,
    teamId: entry.team?.id ?? null,
    team: entry.team?.abbreviation ?? (entry.team ? TEAM_ABBR[entry.team.id] : '') ?? '',
    position: entry.person.primaryPosition?.abbreviation ?? '—',
    group,
    hotColdScore: a.hotColdScore,
    status: a.status,
    trend: a.trend.direction,
    line,
    sampleSize: a.sampleSize,
  };
}

async function build(season: string): Promise<TrendingResponse> {
  const [hitters, pitchers] = await Promise.all([
    leaderPool('hitting', season, HITTERS),
    leaderPool('pitching', season, PITCHERS),
  ]);

  const [scoredHitters, scoredPitchers] = await Promise.all([
    mapLimit(hitters, CONCURRENCY, (e) => scoreEntry(e, 'hitting', season)),
    mapLimit(pitchers, CONCURRENCY, (e) => scoreEntry(e, 'pitching', season)),
  ]);

  const all = [...scoredHitters, ...scoredPitchers];
  const byScoreDesc = [...all].sort((a, b) => b.hotColdScore - a.hotColdScore);
  const byScoreAsc = [...all].sort((a, b) => a.hotColdScore - b.hotColdScore);

  return {
    season,
    updatedAt: new Date().toISOString(),
    hot: byScoreDesc.slice(0, 12),
    cold: byScoreAsc.slice(0, 6),
    pool: all.length,
  };
}

/** Serves the last built list immediately and rebuilds in the background. */
export async function getTrending(season: string): Promise<TrendingResponse> {
  if (current && current.season === season) {
    if (!building && Date.now() - Date.parse(current.updatedAt) > REFRESH_MS) {
      building = build(season).then((r) => { current = r; return r; }).finally(() => { building = null; });
    }
    return current;
  }
  if (!building) {
    building = build(season).then((r) => { current = r; return r; }).finally(() => { building = null; });
  }
  return building;
}

/** Warm the cache at boot and keep it fresh. */
export function startTrendingRefresh(season: string): void {
  getTrending(season).catch((err) => console.error('[trending] initial build failed:', err instanceof Error ? err.message : err));
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    build(season).then((r) => { current = r; }).catch(() => { /* keep serving the last good list */ });
  }, REFRESH_MS);
  timer.unref();
}
