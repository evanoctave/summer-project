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
  PlayerGameLogs,
  HittingStats,
  PitchingStats,
  HittingGameLog,
  PitchingGameLog,
} from '../types/player';
import { parseNumber, parseAverage, formatAvgString, safeString, parseInnings, } from '../utils/normalizeStats';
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

// ─── Fallback list (used when search API is unavailable) ────────────────────

const FALLBACK_PLAYERS: PlayerSearchResult[] = [
  { id: 660271, fullName: 'Shohei Ohtani', firstName: 'Shohei', lastName: 'Ohtani', primaryNumber: '17', currentTeam: { id: 119, name: 'Los Angeles Dodgers' }, primaryPosition: { code: 'Y', name: 'Two-Way Player', abbreviation: 'TWP' }, batSide: 'L', pitchHand: 'R' },
  { id: 605141, fullName: 'Mookie Betts', firstName: 'Mookie', lastName: 'Betts', primaryNumber: '50', currentTeam: { id: 119, name: 'Los Angeles Dodgers' }, primaryPosition: { code: 'SS', name: 'Shortstop', abbreviation: 'SS' }, batSide: 'R', pitchHand: 'R' },
  { id: 592450, fullName: 'Aaron Judge', firstName: 'Aaron', lastName: 'Judge', primaryNumber: '99', currentTeam: { id: 147, name: 'New York Yankees' }, primaryPosition: { code: 'RF', name: 'Right Field', abbreviation: 'RF' }, batSide: 'R', pitchHand: 'R' },
  { id: 518692, fullName: 'Freddie Freeman', firstName: 'Freddie', lastName: 'Freeman', primaryNumber: '5', currentTeam: { id: 119, name: 'Los Angeles Dodgers' }, primaryPosition: { code: '1B', name: 'First Base', abbreviation: '1B' }, batSide: 'L', pitchHand: 'R' },
  { id: 545361, fullName: 'Mike Trout', firstName: 'Mike', lastName: 'Trout', primaryNumber: '27', currentTeam: { id: 108, name: 'Los Angeles Angels' }, primaryPosition: { code: 'CF', name: 'Center Field', abbreviation: 'CF' }, batSide: 'R', pitchHand: 'R' },
  { id: 665742, fullName: 'Juan Soto', firstName: 'Juan', lastName: 'Soto', primaryNumber: '22', currentTeam: { id: 147, name: 'New York Yankees' }, primaryPosition: { code: 'RF', name: 'Right Field', abbreviation: 'RF' }, batSide: 'L', pitchHand: 'L' },
  { id: 677594, fullName: 'Ronald Acuna Jr.', firstName: 'Ronald', lastName: 'Acuna Jr.', primaryNumber: '13', currentTeam: { id: 144, name: 'Atlanta Braves' }, primaryPosition: { code: 'RF', name: 'Right Field', abbreviation: 'RF' }, batSide: 'R', pitchHand: 'R' },
  { id: 547180, fullName: 'Bryce Harper', firstName: 'Bryce', lastName: 'Harper', primaryNumber: '3', currentTeam: { id: 143, name: 'Philadelphia Phillies' }, primaryPosition: { code: '1B', name: 'First Base', abbreviation: '1B' }, batSide: 'L', pitchHand: 'R' },
  { id: 543037, fullName: 'Gerrit Cole', firstName: 'Gerrit', lastName: 'Cole', primaryNumber: '45', currentTeam: { id: 147, name: 'New York Yankees' }, primaryPosition: { code: 'SP', name: 'Starting Pitcher', abbreviation: 'SP' }, batSide: 'R', pitchHand: 'R' },
  { id: 477132, fullName: 'Clayton Kershaw', firstName: 'Clayton', lastName: 'Kershaw', primaryNumber: '22', currentTeam: { id: 119, name: 'Los Angeles Dodgers' }, primaryPosition: { code: 'SP', name: 'Starting Pitcher', abbreviation: 'SP' }, batSide: 'L', pitchHand: 'L' },
  { id: 669456, fullName: 'Corbin Burnes', firstName: 'Corbin', lastName: 'Burnes', primaryNumber: '39', currentTeam: { id: 110, name: 'Baltimore Orioles' }, primaryPosition: { code: 'SP', name: 'Starting Pitcher', abbreviation: 'SP' }, batSide: 'R', pitchHand: 'R' },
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
      return data.people.map(normalizePerson);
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
    currentTeam: p.currentTeam,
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
    birthDate: p.birthDate,
    currentAge: p.currentAge,
    height: p.height,
    weight: p.weight,
    currentTeam: p.currentTeam,
    primaryPosition: p.primaryPosition
      ? { name: p.primaryPosition.name, abbreviation: p.primaryPosition.abbreviation }
      : undefined,
    batSide: p.batSide?.code,
    pitchHand: p.pitchHand?.code,
    mlbDebutDate: p.mlbDebutDate,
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
  const [careerData, yearByYearData] = await Promise.all([
    fetchFromMlb<MlbStatsResponse>(`/people/${playerId}/stats`, { stats: 'career', group }),
    fetchFromMlb<MlbStatsResponse>(`/people/${playerId}/stats`, { stats: 'yearByYear', group }),
  ]);

  const seasons = [...new Set(
    (yearByYearData.stats?.[0]?.splits ?? [])
      .map((s) => s.season)
      .filter((s): s is string => !!s)
  )].sort();

  const split = careerData.stats?.[0]?.splits?.[0];

  return {
    playerId,
    group,
    hasData: !!split,
    seasonsPlayed: seasons.length,
    firstSeason: seasons[0] ?? null,
    lastSeason: seasons[seasons.length - 1] ?? null,
    stats: split
      ? (group === 'hitting' ? normalizeHittingStats(split.stat) : normalizePitchingStats(split.stat))
      : (group === 'hitting' ? emptyHittingStats() : emptyPitchingStats()),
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
  ).slice(0, limit);

  const logs = sorted.map((s) =>
    group === 'hitting'
      ? normalizeHittingGameLog(s)
      : normalizePitchingGameLog(s)
  );

  return { playerId, season, group, logs };
}

// ─── Normalizers ─────────────────────────────────────────────────────────────

function normalizeHittingStats(stat: Record<string, unknown>): HittingStats {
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

    return {
      gamesPlayed: parseNumber(stat.gamesPlayed),
      atBats,
      runs: parseNumber(stat.runs),
      hits,
      doubles,
      triples,
      homeRuns,
      rbi: parseNumber(stat.rbi),
      baseOnBalls,
      strikeOuts,
      stolenBases: parseNumber(stat.stolenBases),
      avg: formatAvgString(stat.avg),
      obp: formatAvgString(stat.obp),
      slg: formatAvgString(stat.slg),
      ops: formatAvgString(stat.ops),
      advancedMetrics: {
        woba: calcWOBA(baseOnBalls, singles, doubles, triples,
          homeRuns, atBats),
          iso: calcISO(slg, avg),
          kPct: calcKPctHitting(strikeOuts, atBats, baseOnBalls),
          bbPct: calcBBPctHitting(baseOnBalls, atBats),
      },
    };
  }

function normalizePitchingStats(stat: Record<string, unknown>):
PitchingStats {
  const strikeOuts = parseNumber(stat.strikeOuts);
  const baseOnBalls = parseNumber(stat.baseOnBalls);
  const homeRuns = parseNumber(stat.homeRuns);
  const hits = parseNumber(stat.hits);
  const ipDecimal = parseInnings(stat.inningsPitched);

  return {
    gamesPlayed: parseNumber(stat.gamesPlayed),
    gamesStarted: parseNumber(stat.gamesStarted),
    wins: parseNumber(stat.wins),
    losses: parseNumber(stat.losses),
    era: safeString(stat.era, '0.00'),
    inningsPitched: safeString(stat.inningsPitched, '0.0'),
    strikeOuts,
    baseOnBalls,
    homeRuns,
    whip: safeString(stat.whip, '0.00'),
    avg: formatAvgString(stat.avg),
    advancedMetrics: {
      kPct: calcKPctPitching(strikeOuts, ipDecimal, hits, baseOnBalls),
      bbPct: calcBBPctPitching(baseOnBalls, ipDecimal, hits),
      fip: calcFIP(homeRuns, baseOnBalls, strikeOuts, ipDecimal),
    },
  };
}

function normalizeHittingGameLog(split: MlbStatSplit): HittingGameLog {
  const s = split.stat;
  return {
    date: split.date ?? 'Unknown',
    opponent: split.opponent?.name ?? 'Unknown',
    opponentId: split.opponent?.id,
    isHome: split.isHome ?? false,
    stats: {
      atBats: parseNumber(s.atBats),
      runs: parseNumber(s.runs),
      hits: parseNumber(s.hits),
      doubles: parseNumber(s.doubles),
      triples: parseNumber(s.triples),
      homeRuns: parseNumber(s.homeRuns),
      rbi: parseNumber(s.rbi),
      baseOnBalls: parseNumber(s.baseOnBalls),
      strikeOuts: parseNumber(s.strikeOuts),
      avg: formatAvgString(s.avg),
      ops: formatAvgString(s.ops),
    },
  };
}

function normalizePitchingGameLog(split: MlbStatSplit): PitchingGameLog {
  const s = split.stat;
  return {
    date: split.date ?? 'Unknown',
    opponent: split.opponent?.name ?? 'Unknown',
    opponentId: split.opponent?.id,
    isHome: split.isHome ?? false,
    stats: {
      inningsPitched: safeString(s.inningsPitched, '0.0'),
      hits: parseNumber(s.hits),
      runs: parseNumber(s.runs),
      earnedRuns: parseNumber(s.earnedRuns),
      baseOnBalls: parseNumber(s.baseOnBalls),
      strikeOuts: parseNumber(s.strikeOuts),
      homeRuns: parseNumber(s.homeRuns),
      era: safeString(s.era, '0.00'),
    },
  };
}

// ─── Empty stat shapes (for players with no data yet this season) ─────────────

function emptyHittingStats(): HittingStats {
  return {
    gamesPlayed: 0, atBats: 0, runs: 0, hits: 0, doubles: 0,
    triples: 0,
    homeRuns: 0, rbi: 0, baseOnBalls: 0, strikeOuts: 0,
    stolenBases: 0,
    avg: '.000', obp: '.000', slg: '.000', ops: '.000',
    advancedMetrics: { woba: null, iso: null, kPct: null, bbPct: null },
  };
}

function emptyPitchingStats():
PitchingStats {
  return {
    gamesPlayed: 0, gamesStarted: 0, wins: 0, losses: 0,
    era: '0.00', inningsPitched: '0.0',
    strikeOuts: 0, 
    baseOnBalls: 0, homeRuns: 0, whip: '0.00',
    avg: '.000',
    advancedMetrics: { kPct: null, bbPct: null, fip: null },
  };
}
