import { fetchFromMlb } from './mlbApi';
import type { MlbRosterResponse, MlbTeamsResponse, MlbStatsResponse } from '../types/mlb';
import type { HittingStats, PitchingStats } from '../types/player';
import { normalizeHittingStats, normalizePitchingStats, emptyHittingStats, emptyPitchingStats } from './playerService';
import { TEAM_ABBR } from '../utils/teams';

export interface RosterKeyStats {
  hitting?: { avg: string; homeRuns: number; rbi: number; ops: string; gamesPlayed: number };
  pitching?: { era: string; inningsPitched: string; strikeOuts: number; whip: string; wins: number; losses: number; saves: number };
}

export interface RosterPlayer {
  playerId: number;
  name: string;
  jerseyNumber: string;
  position: string;
  positionAbbr: string;
  positionType: string;
  status: string;
  batSide: string | null;
  pitchHand: string | null;
  age: number | null;
  keyStats: RosterKeyStats;
}

export interface TeamInfo {
  teamId: number;
  name: string;
  abbreviation: string;
  clubName: string;
  location: string;
  venue: string | null;
  league: string | null;
  division: string | null;
  firstYear: string | null;
}

export async function getTeamInfo(teamId: number): Promise<TeamInfo> {
  const data = await fetchFromMlb<MlbTeamsResponse>(`/teams/${teamId}`, {}, 60 * 60 * 1000);
  const t = data.teams?.[0];
  if (!t) throw new Error(`Team ${teamId} not found`);
  return {
    teamId: t.id,
    name: t.name,
    abbreviation: t.abbreviation ?? TEAM_ABBR[t.id] ?? '',
    clubName: t.teamName ?? t.name,
    location: t.locationName ?? '',
    venue: t.venue?.name ?? null,
    league: t.league?.name ?? null,
    division: t.division?.name ?? null,
    firstYear: t.firstYearOfPlay ?? null,
  };
}

export async function getRoster(teamId: number, season: string): Promise<{ teamId: number; season: string; players: RosterPlayer[] }> {
  const data = await fetchFromMlb<MlbRosterResponse>(`/teams/${teamId}/roster`, {
    rosterType: 'active',
    season,
    hydrate: `person(stats(type=season,group=[hitting,pitching],season=${season}))`,
  });

  const players: RosterPlayer[] = (data.roster ?? []).map((entry) => {
    const p = entry.person;
    const keyStats: RosterKeyStats = {};
    for (const g of p.stats ?? []) {
      const stat = g.splits?.[0]?.stat;
      if (!stat) continue;
      if (g.group.displayName === 'hitting') {
        const h = normalizeHittingStats(stat);
        if (h.plateAppearances > 0) keyStats.hitting = { avg: h.avg, homeRuns: h.homeRuns, rbi: h.rbi, ops: h.ops, gamesPlayed: h.gamesPlayed };
      } else if (g.group.displayName === 'pitching') {
        const pi = normalizePitchingStats(stat);
        if (pi.gamesPlayed > 0) keyStats.pitching = { era: pi.era, inningsPitched: pi.inningsPitched, strikeOuts: pi.strikeOuts, whip: pi.whip, wins: pi.wins, losses: pi.losses, saves: pi.saves };
      }
    }
    return {
      playerId: p.id,
      name: p.fullName,
      jerseyNumber: entry.jerseyNumber ?? '',
      position: entry.position.name,
      positionAbbr: entry.position.abbreviation,
      positionType: entry.position.type ?? '',
      status: entry.status?.description ?? 'Active',
      batSide: p.batSide?.code ?? null,
      pitchHand: p.pitchHand?.code ?? null,
      age: p.currentAge ?? null,
      keyStats,
    };
  });

  players.sort((a, b) => a.name.localeCompare(b.name));
  return { teamId, season, players };
}

export interface TeamSeasonStats {
  teamId: number;
  season: string;
  hitting: HittingStats;
  pitching: PitchingStats;
  hasData: boolean;
}

export async function getTeamStats(teamId: number, season: string): Promise<TeamSeasonStats> {
  const data = await fetchFromMlb<MlbStatsResponse>(`/teams/${teamId}/stats`, {
    stats: 'season',
    group: 'hitting,pitching',
    season,
  });
  let hitting = emptyHittingStats();
  let pitching = emptyPitchingStats();
  let hasData = false;
  for (const g of data.stats ?? []) {
    const stat = g.splits?.[0]?.stat;
    if (!stat) continue;
    hasData = true;
    if (g.group.displayName === 'hitting') hitting = normalizeHittingStats(stat);
    if (g.group.displayName === 'pitching') pitching = normalizePitchingStats(stat);
  }
  return { teamId, season, hitting, pitching, hasData };
}
