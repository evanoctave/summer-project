import type {
  PlayerSearchResult,
  PlayerProfile,
  PlayerSeasonStats,
  PlayerGameLogs,
  PlayerAnalysis,
  CompareResponse,
  StatGroup,
  LeadersResponse,
  StandingsResponse,
  TeamStanding,
  RosterResponse,
  TeamScheduleResponse,
} from './types';

const BASE_URL: string = import.meta.env.VITE_API_URL ?? '';

async function apiFetch<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`);
  } catch {
    throw new Error(
      'Cannot connect to the Basevolytics API. Make sure the backend server is running on port 4000.'
    );
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) msg = body.message;
    } catch {
      // ignore parse error
    }
    throw new Error(msg);
  }

  return res.json() as Promise<T>;
}

export async function searchPlayers(
  query: string
): Promise<{ query: string; results: PlayerSearchResult[] }> {
  return apiFetch(`/api/players/search?q=${encodeURIComponent(query)}`);
}

export async function getPlayerProfile(playerId: number): Promise<PlayerProfile> {
  return apiFetch(`/api/players/${playerId}/profile`);
}

export async function getPlayerStats(
  playerId: number,
  season: string,
  group: StatGroup
): Promise<PlayerSeasonStats> {
  return apiFetch(`/api/players/${playerId}/stats?season=${season}&group=${group}`);
}

export async function getPlayerGameLogs(
  playerId: number,
  season: string,
  group: StatGroup,
  limit = 15
): Promise<PlayerGameLogs> {
  return apiFetch(`/api/players/${playerId}/gamelogs?season=${season}&group=${group}&limit=${limit}`);
}

export async function getPlayerAnalysis(
  playerId: number,
  season: string,
  group: StatGroup,
  limit = 15
): Promise<PlayerAnalysis> {
  return apiFetch(`/api/players/${playerId}/analysis?season=${season}&group=${group}&limit=${limit}`);
}

export type CompareMode = { mode: 'season'; season: string } | { mode: 'career' };

export async function comparePlayers(
  playerA: number,
  playerB: number,
  group: StatGroup,
  mode: CompareMode
): Promise<CompareResponse> {
  const params = new URLSearchParams({ playerA: String(playerA), playerB: String(playerB), group, mode: mode.mode });
  if (mode.mode === 'season') params.set('season', mode.season);
  return apiFetch(`/api/compare?${params.toString()}`);
}

export async function getLeaders(
  group: StatGroup,
  stat: string,
  season: string,
  division?: string
): Promise<LeadersResponse> {
  const params = new URLSearchParams({ group, stat, season });
  if (division && division !== 'All MLB') params.set('division', division);
  return apiFetch(`/api/leaders?${params.toString()}`);
}

export async function getStandings(season:string):
Promise<StandingsResponse> {
  return apiFetch(`/api/standings?season=${encodeURIComponent(season)}`);
}

export async function getRoster(teamId: number, season: string):
Promise<RosterResponse> {
  return apiFetch(`/api/teams/${teamId}/roster?season=${encodeURIComponent(season)}`);
}

export async function getSchedule(teamName: string, season: string): Promise<TeamScheduleResponse> {
  return apiFetch(`/api/schedule?team=${encodeURIComponent(teamName)}&season=${encodeURIComponent(season)}`);
}