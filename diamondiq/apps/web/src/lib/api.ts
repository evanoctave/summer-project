import type {
  PlayerSearchResult,
  PlayerProfile,
  PlayerSeasonStats,
  PlayerCareer,
  PlayerSplits,
  PlayerGameLogs,
  PlayerAnalysis,
  CompareResponse,
  StatGroup,
  LeadersResponse,
  LeaderStatsMenu,
  StandingsResponse,
  RosterResponse,
  TeamInfo,
  TeamSeasonStats,
  TeamScheduleResponse,
  ScoreboardResponse,
  TrendingResponse,
  PlayerSpan,
} from './types';

const BASE_URL: string = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(
      'Cannot connect to the Evolytics API. Make sure the backend server is running on port 4000.',
      0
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
    throw new ApiError(msg, res.status);
  }

  return res.json() as Promise<T>;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') p.set(k, String(v)); });
  const s = p.toString();
  return s ? `?${s}` : '';
};

// ─── Players ─────────────────────────────────────────────────────────────────

export async function searchPlayers(
  query: string,
  signal?: AbortSignal
): Promise<{ query: string; results: PlayerSearchResult[] }> {
  return apiFetch(`/api/players/search${qs({ q: query })}`, signal);
}

export async function getPlayerProfile(playerId: number): Promise<PlayerProfile> {
  return apiFetch(`/api/players/${playerId}/profile`);
}

export async function getPlayerStats(playerId: number, season: string, group: StatGroup): Promise<PlayerSeasonStats> {
  return apiFetch(`/api/players/${playerId}/stats${qs({ season, group })}`);
}

export async function getPlayerCareer(playerId: number, group: StatGroup): Promise<PlayerCareer> {
  return apiFetch(`/api/players/${playerId}/career${qs({ group })}`);
}

export async function getPlayerSplits(playerId: number, season: string, group: StatGroup): Promise<PlayerSplits> {
  return apiFetch(`/api/players/${playerId}/splits${qs({ season, group })}`);
}

export async function getPlayerGameLogs(
  playerId: number,
  season: string,
  group: StatGroup,
  limit = 15
): Promise<PlayerGameLogs> {
  return apiFetch(`/api/players/${playerId}/gamelogs${qs({ season, group, limit })}`);
}

export async function getPlayerAnalysis(
  playerId: number,
  season: string,
  group: StatGroup,
  limit = 15
): Promise<PlayerAnalysis> {
  return apiFetch(`/api/players/${playerId}/analysis${qs({ season, group, limit })}`);
}

// ─── Compare ─────────────────────────────────────────────────────────────────

export type CompareMode =
  | { mode: 'season'; season: string }
  | { mode: 'career' }
  | { mode: 'range'; from: string; to: string };

export async function comparePlayers(
  playerA: number,
  playerB: number,
  group: StatGroup,
  mode: CompareMode
): Promise<CompareResponse> {
  return apiFetch(`/api/compare${qs({
    playerA, playerB, group, mode: mode.mode,
    season: mode.mode === 'season' ? mode.season : undefined,
    from: mode.mode === 'range' ? mode.from : undefined,
    to: mode.mode === 'range' ? mode.to : undefined,
  })}`);
}

export async function getPlayerSpan(playerId: number, group: StatGroup): Promise<PlayerSpan> {
  return apiFetch(`/api/players/${playerId}/span${qs({ group })}`);
}

// ─── Leaders ─────────────────────────────────────────────────────────────────

export async function getLeaderStatsMenu(): Promise<LeaderStatsMenu> {
  return apiFetch('/api/leaders/stats');
}

export async function getLeaders(
  group: StatGroup,
  stat: string,
  season: string,
  division?: string,
  limit = 20
): Promise<LeadersResponse> {
  return apiFetch(`/api/leaders${qs({
    group, stat, season, limit,
    division: division && division !== 'All MLB' ? division : undefined,
  })}`);
}

// ─── Teams ───────────────────────────────────────────────────────────────────

export async function getStandings(season: string): Promise<StandingsResponse> {
  return apiFetch(`/api/standings${qs({ season })}`);
}

export async function getTeam(teamId: number): Promise<TeamInfo> {
  return apiFetch(`/api/teams/${teamId}`);
}

export async function getRoster(teamId: number, season: string): Promise<RosterResponse> {
  return apiFetch(`/api/teams/${teamId}/roster${qs({ season })}`);
}

export async function getTeamStats(teamId: number, season: string): Promise<TeamSeasonStats> {
  return apiFetch(`/api/teams/${teamId}/stats${qs({ season })}`);
}

// ─── Schedule ────────────────────────────────────────────────────────────────

export async function getTeamSchedule(teamId: number, season: string, gameType: 'R' | 'P' = 'R'): Promise<TeamScheduleResponse> {
  return apiFetch(`/api/schedule${qs({ teamId, season, gameType })}`);
}

export async function getScoreboard(date?: string): Promise<ScoreboardResponse> {
  return apiFetch(`/api/schedule/scoreboard${qs({ date })}`);
}

// ─── Trending ────────────────────────────────────────────────────────────────

export async function getTrending(season: string): Promise<TrendingResponse> {
  return apiFetch(`/api/trending${qs({ season })}`);
}
