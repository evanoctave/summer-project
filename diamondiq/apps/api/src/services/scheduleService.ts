import { fetchFromMlb } from './mlbApi';
import { cached } from './cacheService';
import type { MlbScheduleResponse, MlbScheduleGame } from '../types/mlb';
import { TEAM_ABBR, todayInEastern } from '../utils/teams';

export type GameState = 'scheduled' | 'live' | 'final' | 'postponed' | 'other';

export interface ScoreboardSide {
  teamId: number;
  name: string;
  abbr: string;
  runs: number | null;
  hits: number | null;
  errors: number | null;
  record: string | null;
  isWinner: boolean;
  probablePitcher: { id: number; name: string } | null;
}

export interface ScoreboardGame {
  gamePk: number;
  date: string;
  startTime: string;
  state: GameState;
  detailedState: string;
  gameType: string;
  series: string | null;
  seriesGame: string | null;
  venue: string | null;
  inning: number | null;
  inningState: string | null;
  isTopInning: boolean | null;
  outs: number | null;
  home: ScoreboardSide;
  away: ScoreboardSide;
  decisions: {
    winner: string | null;
    loser: string | null;
    save: string | null;
  };
}

export interface TeamScheduleGame {
  gamePk: number;
  date: string;
  startTime: string;
  state: GameState;
  detailedState: string;
  gameType: string;
  opponentId: number;
  opponent: string;
  opponentAbbr: string;
  isHome: boolean;
  teamScore: number | null;
  opponentScore: number | null;
  result: 'W' | 'L' | null;
  series: string | null;
}

function stateOf(g: MlbScheduleGame): GameState {
  const abs = g.status.abstractGameState;
  const det = g.status.detailedState;
  if (abs === 'Live') return 'live';
  if (abs === 'Final') return det.startsWith('Final') || det === 'Game Over' || det === 'Completed Early' ? 'final' : 'other';
  if (det.startsWith('Postponed') || det.startsWith('Cancelled') || det.startsWith('Suspended')) return 'postponed';
  if (abs === 'Preview') return 'scheduled';
  return 'other';
}

function side(g: MlbScheduleGame, which: 'home' | 'away', state: GameState): ScoreboardSide {
  const s = g.teams[which];
  const ls = g.linescore?.teams?.[which];
  const started = state === 'live' || state === 'final';
  return {
    teamId: s.team.id,
    name: s.team.name,
    abbr: s.team.abbreviation ?? TEAM_ABBR[s.team.id] ?? s.team.name.slice(0, 3).toUpperCase(),
    runs: started ? ls?.runs ?? s.score ?? null : null,
    hits: started ? ls?.hits ?? null : null,
    errors: started ? ls?.errors ?? null : null,
    record: s.leagueRecord ? `${s.leagueRecord.wins}-${s.leagueRecord.losses}` : null,
    isWinner: s.isWinner ?? false,
    probablePitcher: s.probablePitcher ? { id: s.probablePitcher.id, name: s.probablePitcher.fullName } : null,
  };
}

function toScoreboardGame(g: MlbScheduleGame): ScoreboardGame {
  const state = stateOf(g);
  return {
    gamePk: g.gamePk,
    date: g.officialDate,
    startTime: g.gameDate,
    state,
    detailedState: g.status.detailedState,
    gameType: g.gameType,
    series: g.seriesDescription && g.seriesDescription !== 'Regular Season' ? g.seriesDescription : null,
    seriesGame: g.seriesGameNumber && g.gamesInSeries && g.gameType !== 'R'
      ? `Game ${g.seriesGameNumber} of ${g.gamesInSeries}` : null,
    venue: g.venue?.name ?? null,
    inning: state === 'live' ? g.linescore?.currentInning ?? null : null,
    inningState: state === 'live' ? g.linescore?.inningState ?? null : null,
    isTopInning: state === 'live' ? g.linescore?.isTopInning ?? null : null,
    outs: state === 'live' ? g.linescore?.outs ?? null : null,
    home: side(g, 'home', state),
    away: side(g, 'away', state),
    decisions: {
      winner: g.decisions?.winner?.fullName ?? null,
      loser: g.decisions?.loser?.fullName ?? null,
      save: g.decisions?.save?.fullName ?? null,
    },
  };
}

/** Every MLB game on a date, with live linescores. Cached briefly so a page
 *  polling every minute doesn't hammer the upstream API. */
export async function getScoreboard(date = todayInEastern()): Promise<{ date: string; games: ScoreboardGame[] }> {
  return cached(`scoreboard:${date}`, 30_000, async () => {
    const data = await fetchFromMlb<MlbScheduleResponse>('/schedule', {
      sportId: '1',
      date,
      hydrate: 'linescore,probablePitcher,decisions,team',
    }, 30_000);
    const games = (data.dates ?? []).flatMap((d) => d.games).map(toScoreboardGame)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    return { date, games };
  });
}

export async function getTeamSchedule(teamId: number, season: string, gameType = 'R'): Promise<{ teamId: number; season: string; games: TeamScheduleGame[] }> {
  const data = await fetchFromMlb<MlbScheduleResponse>('/schedule', {
    sportId: '1',
    teamId: String(teamId),
    season,
    gameType,
    hydrate: 'team',
  });

  // The feed can list a game twice (rescheduled / suspended entries); keep the
  // last copy, which carries the final status.
  const byPk = new Map<number, MlbScheduleGame>();
  for (const g of (data.dates ?? []).flatMap((d) => d.games)) byPk.set(g.gamePk, g);

  const games = [...byPk.values()]
    .map((g): TeamScheduleGame => {
      const isHome = g.teams.home.team.id === teamId;
      const us = isHome ? g.teams.home : g.teams.away;
      const them = isHome ? g.teams.away : g.teams.home;
      const state = stateOf(g);
      const teamScore = state === 'final' || state === 'live' ? us.score ?? null : null;
      const opponentScore = state === 'final' || state === 'live' ? them.score ?? null : null;
      let result: 'W' | 'L' | null = null;
      if (state === 'final' && teamScore !== null && opponentScore !== null && teamScore !== opponentScore) {
        result = teamScore > opponentScore ? 'W' : 'L';
      }
      return {
        gamePk: g.gamePk,
        date: g.officialDate,
        startTime: g.gameDate,
        state,
        detailedState: g.status.detailedState,
        gameType: g.gameType,
        opponentId: them.team.id,
        opponent: them.team.name,
        opponentAbbr: them.team.abbreviation ?? TEAM_ABBR[them.team.id] ?? '',
        isHome,
        teamScore,
        opponentScore,
        result,
        series: g.seriesDescription && g.seriesDescription !== 'Regular Season' ? g.seriesDescription : null,
      };
    })
    // Official date first: a 10 pm Pacific game starts "tomorrow" in UTC.
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  return { teamId, season, games };
}
