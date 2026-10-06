import { fetchFromMlb } from './mlbApi';
import {
  MlbSearchResponse,
  MlbPlayerResponse,
  MlbStatsResponse,
  MlbStatSplit,
  MlbPerson,
} from '../types/mlb';
import {
  PlayerSearchResult,
  PlayerProfile,
  PlayerSeasonStats,
  PlayerCareerStats,
  PlayerCareer,
  CareerSeasonRow,
  PlayerSplits,
  SplitRow,
  PlayerGameLogs,
  HittingStats,
  PitchingStats,
  HittingGameLog,
  PitchingGameLog,
  PitchingDecision,
} from '../types/player';
import { parseNumber, parseAverage, formatAvgString, safeString, parseInnings } from '../utils/normalizeStats';
import { sortLogsByDateDesc } from '../utils/dateUtils';
import {
  calcISO,
  calcBBPctHitting,
  calcKPctHitting,
  calcWOBA,
  calcFIP,
  calcKPctPitching,
  calcBBPctPitching,
} from '../utils/calcAdvancedMetrics';
import { TEAM_ABBR } from '../utils/teams';
import { aggregateHitting, aggregatePitching } from '../utils/aggregateStats';

// ─── Fallback list (used when search API is unavailable) ────────────────────

const FALLBACK_PLAYERS: PlayerSearchResult[] = [
  { id: 660271, fullName: 'Shohei Ohtani', firstName: 'Shohei', lastName: 'Ohtani', primaryNumber: '17', currentTeam: { id: 119, name: 'Los Angeles Dodgers' }, primaryPosition: { code: 'Y', name: 'Two-Way Player', abbreviation: 'TWP' }, batSide: 'L', pitchHand: 'R' },
  { id: 605141, fullName: 'Mookie Betts', firstName: 'Mookie', lastName: 'Betts', primaryNumber: '50', currentTeam: { id: 119, name: 'Los Angeles Dodgers' }, primaryPosition: { code: 'SS', name: 'Shortstop', abbreviation: 'SS' }, batSide: 'R', pitchHand: 'R' },
  { id: 592450, fullName: 'Aaron Judge', firstName: 'Aaron', lastName: 'Judge', primaryNumber: '99', currentTeam: { id: 147, name: 'New York Yankees' }, primaryPosition: { code: 'RF', name: 'Right Field', abbreviation: 'RF' }, batSide: 'R', pitchHand: 'R' },
  { id: 518692, fullName: 'Freddie Freeman', firstName: 'Freddie', lastName: 'Freeman', primaryNumber: '5', currentTeam: { id: 119, name: 'Los Angeles Dodgers' }, primaryPosition: { code: '1B', name: 'First Base', abbreviation: '1B' }, batSide: 'L', pitchHand: 'R' },
  { id: 545361, fullName: 'Mike Trout', firstName: 'Mike', lastName: 'Trout', primaryNumber: '27', currentTeam: { id: 108, name: 'Los Angeles Angels' }, primaryPosition: { code: 'CF', name: 'Center Field', abbreviation: 'CF' }, batSide: 'R', pitchHand: 'R' },
  { id: 665742, fullName: 'Juan Soto', firstName: 'Juan', lastName: 'Soto', primaryNumber: '22', currentTeam: { id: 121, name: 'New York Mets' }, primaryPosition: { code: 'RF', name: 'Right Field', abbreviation: 'RF' }, batSide: 'L', pitchHand: 'L' },
  { id: 677594, fullName: 'Ronald Acuna Jr.', firstName: 'Ronald', lastName: 'Acuna Jr.', primaryNumber: '13', currentTeam: { id: 144, name: 'Atlanta Braves' }, primaryPosition: { code: 'RF', name: 'Right Field', abbreviation: 'RF' }, batSide: 'R', pitchHand: 'R' },
  { id: 547180, fullName: 'Bryce Harper', firstName: 'Bryce', lastName: 'Harper', primaryNumber: '3', currentTeam: { id: 143, name: 'Philadelphia Phillies' }, primaryPosition: { code: '1B', name: 'First Base', abbreviation: '1B' }, batSide: 'L', pitchHand: 'R' },
  { id: 543037, fullName: 'Gerrit Cole', firstName: 'Gerrit', lastName: 'Cole', primaryNumber: '45', currentTeam: { id: 147, name: 'New York Yankees' }, primaryPosition: { code: 'SP', name: 'Starting Pitcher', abbreviation: 'SP' }, batSide: 'R', pitchHand: 'R' },
  { id: 477132, fullName: 'Clayton Kershaw', firstName: 'Clayton', lastName: 'Kershaw', primaryNumber: '22', currentTeam: { id: 119, name: 'Los Angeles Dodgers' }, primaryPosition: { code: 'SP', name: 'Starting Pitcher', abbreviation: 'SP' }, batSide: 'L', pitchHand: 'L' },
  { id: 669456, fullName: 'Corbin Burnes', firstName: 'Corbin', lastName: 'Burnes', primaryNumber: '39', currentTeam: { id: 109, name: 'Arizona Diamondbacks' }, primaryPosition: { code: 'SP', name: 'Starting Pitcher', abbreviation: 'SP' }, batSide: 'R', pitchHand: 'R' },
  { id: 554430, fullName: 'Zack Wheeler', firstName: 'Zack', lastName: 'Wheeler', primaryNumber: '45', currentTeam: { id: 143, name: 'Philadelphia Phillies' }, primaryPosition: { code: 'SP', name: 'Starting Pitcher', abbreviation: 'SP' }, batSide: 'L', pitchHand: 'R' },
];

// ─── Search ──────────────────────────────────────────────────────────────────

export async function searchPlayers(query: string): Promise<PlayerSearchResult[]> {
  try {
    // /people/search omits currentTeam unless asked to hydrate it.
    const data = await fetchFromMlb<MlbSearchResponse>('/people/search', {
      names: query,
      hydrate: 'currentTeam',
    });
    if (data.people && data.people.length > 0) {
      // Active big-leaguers first, then everyone else alphabetically — the
      // raw API order is arbitrary and buries current stars under namesakes.
      return data.people
        .map(normalizePerson)
        .sort((a, b) => {
          const aActive = a.currentTeam ? 0 : 1;
          const bActive = b.currentTeam ? 0 : 1;
          if (aActive !== bActive) return aActive - bActive;
          return a.fullName.localeCompare(b.fullName);
        })
        .slice(0, 25);
    }
  } catch {
    // Fall through to fallback
  }
  return filterFallback(query);
}

function filterFallback(query: string): PlayerSearchResult[] {
  const q = query.toLowerCase();
  return FALLBACK_PLAYERS.filter((p) => p.fullName.toLowerCase().includes(q));
}

function normalizePerson(p: MlbPerson): PlayerSearchResult {
  return {
    id: p.id,
    fullName: p.fullName,
    firstName: p.firstName,
    lastName: p.lastName,
    primaryNumber: p.primaryNumber,
    currentTeam: p.currentTeam ? { id: p.currentTeam.id, name: p.currentTeam.name } : undefined,
    primaryPosition: p.primaryPosition,
    batSide: p.batSide?.code,
    pitchHand: p.pitchHand?.code,
  };
}

// ─── Profile

export async function getPlayerProfile(playerId: number): Promise<PlayerProfile> {
  const data = await fetchFromMlb<MlbPlayerResponse>(`/people/${playerId}`, {
    hydrate: 'currentTeam',
  });
  const p = data.people?.[0];
  if (!p) throw new Error(`Player ${playerId} not found`);

  return {
    id: p.id,
    fullName: p.fullName,
    firstName: p.firstName,
    lastName: p.lastName,
    primaryNumber: p.primaryNumber,
    birthDate: p.birthDate,
    birthCity: p.birthCity,
    birthStateProvince: p.birthStateProvince,
    birthCountry: p.birthCountry,
    currentAge: p.currentAge,
    height: p.height,
    weight: p.weight,
    active: p.active,
    currentTeam: p.currentTeam ? { id: p.currentTeam.id, name: p.currentTeam.name } : undefined,
    primaryPosition: p.primaryPosition
      ? { name: p.primaryPosition.name, abbreviation: p.primaryPosition.abbreviation }
      : undefined,
    batSide: p.batSide?.code,
    pitchHand: p.pitchHand?.code,
    mlbDebutDate: p.mlbDebutDate,
    draftYear: p.draftYear,
  };
}

// ─── Season stats ─────────────────────────────────────────────────────────────

export async function getPlayerStats(
  playerId: number,
  season: string,
  group: 'hitting' | 'pitching'
): Promise<PlayerSeasonStats> {
  const data = await fetchFromMlb<MlbStatsResponse>(`/people/${playerId}/stats`, {
    stats: 'season',
    group,
    season,
  });

  const statGroup = data.stats?.[0];
  const split = statGroup?.splits?.[0];

  if (!split) {
    return {
      playerId,
      season,
      group,
      hasData: false,
      stats: group === 'hitting' ? emptyHittingStats() : emptyPitchingStats(),
    };
  }

  return {
    playerId,
    season,
    group,
    hasData: true,
    stats: group === 'hitting'
      ? normalizeHittingStats(split.stat)
      : normalizePitchingStats(split.stat),
  };
}

// ─── Career stats ─────────────────────────────────────────────────────────────

export async function getPlayerCareerStats(
  playerId: number,
  group: 'hitting' | 'pitching'
): Promise<PlayerCareerStats> {
  const career = await getPlayerCareer(playerId, group);
  return {
    playerId,
    group,
    hasData: career.hasData,
    seasonsPlayed: career.seasonsPlayed,
    firstSeason: career.firstSeason,
    lastSeason: career.lastSeason,
    stats: career.totals,
  };
}

/** Year-by-year table plus career totals — the Baseball-Reference view. */
export async function getPlayerCareer(
  playerId: number,
  group: 'hitting' | 'pitching'
): Promise<PlayerCareer> {
  const [careerData, yearByYearData] = await Promise.all([
    fetchFromMlb<MlbStatsResponse>(`/people/${playerId}/stats`, { stats: 'career', group }),
    fetchFromMlb<MlbStatsResponse>(`/people/${playerId}/stats`, { stats: 'yearByYear', group }),
  ]);

  const normalize = (stat: Record<string, unknown>) =>
    group === 'hitting' ? normalizeHittingStats(stat) : normalizePitchingStats(stat);

  const rows: CareerSeasonRow[] = (yearByYearData.stats?.[0]?.splits ?? [])
    .filter((s) => !!s.season)
    .map((s) => {
      const numTeams = parseNumber(s.numTeams) || 1;
      const teamId = s.team?.id ?? null;
      return {
        season: s.season as string,
        age: s.stat.age != null ? parseNumber(s.stat.age) : null,
        teamId,
        teamAbbr: numTeams > 1 ? 'TOT' : (teamId != null ? TEAM_ABBR[teamId] ?? abbreviate(s.team?.name) : '—'),
        teamName: numTeams > 1 ? `${numTeams} teams` : s.team?.name ?? '—',
        numTeams,
        stats: normalize(s.stat),
      };
    })
    .sort((a, b) => {
      if (a.season !== b.season) return a.season.localeCompare(b.season);
      // Per-club rows first, then the combined "TOT" row, like B-Ref.
      return a.numTeams - b.numTeams;
    });

  const seasons = [...new Set(rows.map((r) => r.season))].sort();
  const split = careerData.stats?.[0]?.splits?.[0];

  return {
    playerId,
    group,
    hasData: !!split,
    seasons: rows,
    totals: split ? normalize(split.stat) : (group === 'hitting' ? emptyHittingStats() : emptyPitchingStats()),
    seasonsPlayed: seasons.length,
    firstSeason: seasons[0] ?? null,
    lastSeason: seasons[seasons.length - 1] ?? null,
  };
}

function abbreviate(name?: string): string {
  if (!name) return '—';
  return name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 3);
}

// ─── Splits ───────────────────────────────────────────────────────────────────

const MONTH_NAMES = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export async function getPlayerSplits(
  playerId: number,
  season: string,
  group: 'hitting' | 'pitching'
): Promise<PlayerSplits> {
  const [situational, monthly] = await Promise.all([
    fetchFromMlb<MlbStatsResponse>(`/people/${playerId}/stats`, {
      stats: 'statSplits', group, season, sitCodes: 'h,a,vl,vr',
    }),
    fetchFromMlb<MlbStatsResponse>(`/people/${playerId}/stats`, {
      stats: 'byMonth', group, season,
    }),
  ]);

  const normalize = (stat: Record<string, unknown>) =>
    group === 'hitting' ? normalizeHittingStats(stat) : normalizePitchingStats(stat);

  const sit = (situational.stats?.[0]?.splits ?? []).map((s): SplitRow => ({
    code: s.split?.code ?? '',
    label: s.split?.description ?? s.split?.code ?? '',
    stats: normalize(s.stat),
  }));

  const labelFor: Record<string, string> = {
    h: 'Home', a: 'Away',
    vl: group === 'hitting' ? 'vs LHP' : 'vs LHB',
    vr: group === 'hitting' ? 'vs RHP' : 'vs RHB',
  };
  sit.forEach((r) => { r.label = labelFor[r.code] ?? r.label; });

  const byMonth = (monthly.stats?.[0]?.splits ?? [])
    .filter((s) => s.month != null)
    .sort((a, b) => parseNumber(a.month) - parseNumber(b.month))
    .map((s): SplitRow => ({
      code: `m${s.month}`,
      label: MONTH_NAMES[parseNumber(s.month)] ?? `Month ${s.month}`,
      stats: normalize(s.stat),
    }));

  return {
    playerId,
    season,
    group,
    homeAway: sit.filter((r) => r.code === 'h' || r.code === 'a'),
    platoon: sit.filter((r) => r.code === 'vl' || r.code === 'vr'),
    byMonth,
  };
}

// ─── Game logs ────────────────────────────────────────────────────────────────

export async function getPlayerGameLogs(
  playerId: number,
  season: string,
  group: 'hitting' | 'pitching',
  limit = 15
): Promise<PlayerGameLogs> {
  const data = await fetchFromMlb<MlbStatsResponse>(`/people/${playerId}/stats`, {
    stats: 'gameLog',
    group,
    season,
  });

  const splits = data.stats?.[0]?.splits ?? [];
  const sorted = sortLogsByDateDesc(
    splits.map((s) => ({ ...s, date: s.date ?? '' }))
  );
  const sliced = sorted.slice(0, limit);

  const logs = sliced.map((s) =>
    group === 'hitting'
      ? normalizeHittingGameLog(s)
      : normalizePitchingGameLog(s)
  );

  return { playerId, season, group, total: sorted.length, logs };
}

// ─── Normalizers ─────────────────────────────────────────────────────────────

export function normalizeHittingStats(stat: Record<string, unknown>): HittingStats {
  const atBats = parseNumber(stat.atBats);
  const baseOnBalls = parseNumber(stat.baseOnBalls);
  const strikeOuts = parseNumber(stat.strikeOuts);
  const hits = parseNumber(stat.hits);
  const doubles = parseNumber(stat.doubles);
  const triples = parseNumber(stat.triples);
  const homeRuns = parseNumber(stat.homeRuns);
  const singles = hits - doubles - triples - homeRuns;
  const slg = parseAverage(stat.slg);
  const avg = parseAverage(stat.avg);
  const plateAppearances = parseNumber(stat.plateAppearances) || atBats + baseOnBalls;

  return {
    gamesPlayed: parseNumber(stat.gamesPlayed),
    plateAppearances,
    atBats,
    runs: parseNumber(stat.runs),
    hits,
    doubles,
    triples,
    homeRuns,
    rbi: parseNumber(stat.rbi),
    baseOnBalls,
    intentionalWalks: parseNumber(stat.intentionalWalks),
    strikeOuts,
    stolenBases: parseNumber(stat.stolenBases),
    caughtStealing: parseNumber(stat.caughtStealing),
    hitByPitch: parseNumber(stat.hitByPitch),
    sacFlies: parseNumber(stat.sacFlies),
    sacBunts: parseNumber(stat.sacBunts),
    groundIntoDoublePlay: parseNumber(stat.groundIntoDoublePlay),
    totalBases: parseNumber(stat.totalBases) || singles + 2 * doubles + 3 * triples + 4 * homeRuns,
    avg: formatAvgString(stat.avg),
    obp: formatAvgString(stat.obp),
    slg: formatAvgString(stat.slg),
    ops: formatAvgString(stat.ops),
    babip: formatAvgString(stat.babip),
    advancedMetrics: {
      woba: calcWOBA(baseOnBalls, singles, doubles, triples, homeRuns, atBats),
      iso: calcISO(slg, avg),
      kPct: calcKPctHitting(strikeOuts, atBats, baseOnBalls),
      bbPct: calcBBPctHitting(baseOnBalls, atBats),
    },
  };
}

export function normalizePitchingStats(stat: Record<string, unknown>): PitchingStats {
  const strikeOuts = parseNumber(stat.strikeOuts);
  const baseOnBalls = parseNumber(stat.baseOnBalls);
  const homeRuns = parseNumber(stat.homeRuns);
  const hits = parseNumber(stat.hits);
  const ipDecimal = parseInnings(stat.inningsPitched);
  const wins = parseNumber(stat.wins);
  const losses = parseNumber(stat.losses);

  return {
    gamesPlayed: parseNumber(stat.gamesPlayed),
    gamesStarted: parseNumber(stat.gamesStarted),
    gamesFinished: parseNumber(stat.gamesFinished),
    completeGames: parseNumber(stat.completeGames),
    shutouts: parseNumber(stat.shutouts),
    wins,
    losses,
    saves: parseNumber(stat.saves),
    saveOpportunities: parseNumber(stat.saveOpportunities),
    holds: parseNumber(stat.holds),
    blownSaves: parseNumber(stat.blownSaves),
    era: safeString(stat.era, '0.00'),
    inningsPitched: safeString(stat.inningsPitched, '0.0'),
    hits,
    runs: parseNumber(stat.runs),
    earnedRuns: parseNumber(stat.earnedRuns),
    homeRuns,
    baseOnBalls,
    intentionalWalks: parseNumber(stat.intentionalWalks),
    strikeOuts,
    hitBatsmen: parseNumber(stat.hitBatsmen),
    wildPitches: parseNumber(stat.wildPitches),
    battersFaced: parseNumber(stat.battersFaced),
    whip: safeString(stat.whip, '0.00'),
    avg: formatAvgString(stat.avg),
    kPer9: safeString(stat.strikeoutsPer9Inn, ipDecimal > 0 ? ((strikeOuts / ipDecimal) * 9).toFixed(2) : '0.00'),
    bbPer9: safeString(stat.walksPer9Inn, ipDecimal > 0 ? ((baseOnBalls / ipDecimal) * 9).toFixed(2) : '0.00'),
    hrPer9: safeString(stat.homeRunsPer9, ipDecimal > 0 ? ((homeRuns / ipDecimal) * 9).toFixed(2) : '0.00'),
    hPer9: safeString(stat.hitsPer9Inn, ipDecimal > 0 ? ((hits / ipDecimal) * 9).toFixed(2) : '0.00'),
    kbb: safeString(stat.strikeoutWalkRatio, baseOnBalls > 0 ? (strikeOuts / baseOnBalls).toFixed(2) : '—'),
    winPct: formatAvgString(stat.winPercentage ?? (wins + losses > 0 ? (wins / (wins + losses)).toFixed(3) : '.000')),
    advancedMetrics: {
      kPct: calcKPctPitching(strikeOuts, ipDecimal, hits, baseOnBalls),
      bbPct: calcBBPctPitching(baseOnBalls, ipDecimal, hits),
      fip: calcFIP(homeRuns, baseOnBalls, strikeOuts, ipDecimal),
    },
  };
}

function normalizeHittingGameLog(split: MlbStatSplit): HittingGameLog {
  const s = split.stat;
  const hits = parseNumber(s.hits);
  const doubles = parseNumber(s.doubles);
  const triples = parseNumber(s.triples);
  const homeRuns = parseNumber(s.homeRuns);
  return {
    date: split.date ?? 'Unknown',
    gamePk: split.game?.gamePk,
    opponent: split.opponent?.name ?? 'Unknown',
    opponentId: split.opponent?.id,
    isHome: split.isHome ?? false,
    teamWon: split.isWin,
    stats: {
      plateAppearances: parseNumber(s.plateAppearances),
      atBats: parseNumber(s.atBats),
      runs: parseNumber(s.runs),
      hits,
      doubles,
      triples,
      homeRuns,
      rbi: parseNumber(s.rbi),
      baseOnBalls: parseNumber(s.baseOnBalls),
      strikeOuts: parseNumber(s.strikeOuts),
      stolenBases: parseNumber(s.stolenBases),
      totalBases: parseNumber(s.totalBases) || (hits - doubles - triples - homeRuns) + 2 * doubles + 3 * triples + 4 * homeRuns,
      avg: formatAvgString(s.avg),
      ops: formatAvgString(s.ops),
    },
  };
}

function decisionOf(s: Record<string, unknown>): PitchingDecision {
  if (parseNumber(s.wins) > 0) return 'W';
  if (parseNumber(s.losses) > 0) return 'L';
  if (parseNumber(s.saves) > 0) return 'S';
  if (parseNumber(s.blownSaves) > 0) return 'BS';
  if (parseNumber(s.holds) > 0) return 'H';
  return null;
}

function normalizePitchingGameLog(split: MlbStatSplit): PitchingGameLog {
  const s = split.stat;
  return {
    date: split.date ?? 'Unknown',
    gamePk: split.game?.gamePk,
    opponent: split.opponent?.name ?? 'Unknown',
    opponentId: split.opponent?.id,
    isHome: split.isHome ?? false,
    teamWon: split.isWin,
    stats: {
      gameStarted: parseNumber(s.gamesStarted) > 0,
      decision: decisionOf(s),
      inningsPitched: safeString(s.inningsPitched, '0.0'),
      hits: parseNumber(s.hits),
      runs: parseNumber(s.runs),
      earnedRuns: parseNumber(s.earnedRuns),
      baseOnBalls: parseNumber(s.baseOnBalls),
      strikeOuts: parseNumber(s.strikeOuts),
      homeRuns: parseNumber(s.homeRuns),
      pitches: parseNumber(s.numberOfPitches),
      era: safeString(s.era, '0.00'),
    },
  };
}

// ─── Empty stat shapes (for players with no data yet this season) ─────────────

export function emptyHittingStats(): HittingStats {
  return {
    gamesPlayed: 0, plateAppearances: 0, atBats: 0, runs: 0, hits: 0, doubles: 0, triples: 0,
    homeRuns: 0, rbi: 0, baseOnBalls: 0, intentionalWalks: 0, strikeOuts: 0,
    stolenBases: 0, caughtStealing: 0, hitByPitch: 0, sacFlies: 0, sacBunts: 0,
    groundIntoDoublePlay: 0, totalBases: 0,
    avg: '.000', obp: '.000', slg: '.000', ops: '.000', babip: '.000',
    advancedMetrics: { woba: null, iso: null, kPct: null, bbPct: null },
  };
}

export function emptyPitchingStats(): PitchingStats {
  return {
    gamesPlayed: 0, gamesStarted: 0, gamesFinished: 0, completeGames: 0, shutouts: 0,
    wins: 0, losses: 0, saves: 0, saveOpportunities: 0, holds: 0, blownSaves: 0,
    era: '0.00', inningsPitched: '0.0',
    hits: 0, runs: 0, earnedRuns: 0, homeRuns: 0, baseOnBalls: 0, intentionalWalks: 0,
    strikeOuts: 0, hitBatsmen: 0, wildPitches: 0, battersFaced: 0,
    whip: '0.00', avg: '.000',
    kPer9: '0.00', bbPer9: '0.00', hrPer9: '0.00', hPer9: '0.00', kbb: '—', winPct: '.000',
    advancedMetrics: { kPct: null, bbPct: null, fip: null },
  };
}

// ─── Season-range stats ───────────────────────────────────────────────────────

export interface PlayerRangeStats {
  playerId: number;
  group: 'hitting' | 'pitching';
  from: string;
  to: string;
  /** Seasons that actually had data inside the range. */
  seasonsIncluded: string[];
  /** The player's whole span, so a UI can bound its pickers. */
  firstSeason: string | null;
  lastSeason: string | null;
  hasData: boolean;
  stats: HittingStats | PitchingStats;
}

/** Aggregate every season from `from` to `to` inclusive. Traded seasons use
 *  the combined "TOT" row so nothing is double-counted. */
export async function getPlayerRangeStats(
  playerId: number,
  group: 'hitting' | 'pitching',
  from: string,
  to: string
): Promise<PlayerRangeStats> {
  const career = await getPlayerCareer(playerId, group);
  const lo = Math.min(Number(from), Number(to));
  const hi = Math.max(Number(from), Number(to));

  const bySeason = new Map<string, CareerSeasonRow>();
  for (const row of career.seasons) {
    const y = Number(row.season);
    if (y < lo || y > hi) continue;
    const existing = bySeason.get(row.season);
    if (!existing || row.numTeams > existing.numTeams) bySeason.set(row.season, row);
  }
  const rows = [...bySeason.values()].sort((a, b) => a.season.localeCompare(b.season));

  const stats = group === 'hitting'
    ? aggregateHitting(rows.map((r) => r.stats as HittingStats))
    : aggregatePitching(rows.map((r) => r.stats as PitchingStats));

  return {
    playerId,
    group,
    from: String(lo),
    to: String(hi),
    seasonsIncluded: rows.map((r) => r.season),
    firstSeason: career.firstSeason,
    lastSeason: career.lastSeason,
    hasData: rows.length > 0,
    stats,
  };
}
