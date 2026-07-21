export interface PlayerSearchResult {
  id: number;
  fullName: string;
  firstName: string;
  lastName: string;
  primaryNumber?: string;
  currentTeam?: { id: number; name: string };
  primaryPosition?: { code: string; name: string; abbreviation: string };
  batSide?: string;
  pitchHand?: string;
}

export interface PlayerProfile {
  id: number;
  fullName: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  currentAge?: number;
  height?: string;
  weight?: number;
  currentTeam?: { id: number; name: string };
  primaryPosition?: { name: string; abbreviation: string };
  batSide?: string;
  pitchHand?: string;
  mlbDebutDate?: string;
}

export interface HittingStats {
  gamesPlayed: number;
  atBats: number;
  runs: number;
  hits: number;
  doubles: number;
  triples: number;
  homeRuns: number;
  rbi: number;
  baseOnBalls: number;
  strikeOuts: number;
  stolenBases: number;
  avg: string;
  obp: string;
  slg: string;
  ops: string;
  advancedMetrics: AdvancedHittingMetrics;
}

export interface PitchingStats {
  gamesPlayed: number;
  gamesStarted: number;
  wins: number;
  losses: number;
  era: string;
  inningsPitched: string;
  strikeOuts: number;
  baseOnBalls: number;
  whip: string;
  avg: string;
  homeRuns: number;
  advancedMetrics: AdvancedPitchingMetrics;
}

export interface AdvancedHittingMetrics {
  woba: number | null;
  iso: number | null;
  kPct: number | null;
  bbPct: number | null;
}

export interface AdvancedPitchingMetrics {
  kPct: number | null;
  bbPct: number | null;
  fip: number | null;
}

export interface PlayerSeasonStats {
  playerId: number;
  season: string;
  group: 'hitting' | 'pitching';
  // False when the MLB API has no split for this season — the player didn't
  // play (not yet born, retired, injured all year, etc), distinct from a
  // played-but-scoreless year.
  hasData: boolean;
  stats: HittingStats | PitchingStats;
}

export interface PlayerCareerStats {
  playerId: number;
  group: 'hitting' | 'pitching';
  hasData: boolean;
  seasonsPlayed: number;
  firstSeason: string | null;
  lastSeason: string | null;
  stats: HittingStats | PitchingStats;
}

export interface HittingGameLogStats {
  atBats: number;
  runs: number;
  hits: number;
  doubles: number;
  triples: number;
  homeRuns: number;
  rbi: number;
  baseOnBalls: number;
  strikeOuts: number;
  avg: string;
  ops: string;
}

export interface PitchingGameLogStats {
  inningsPitched: string;
  hits: number;
  runs: number;
  earnedRuns: number;
  baseOnBalls: number;
  strikeOuts: number;
  homeRuns: number;
  era: string;
}

export interface HittingGameLog {
  date: string;
  opponent: string;
  opponentId?: number;
  isHome: boolean;
  stats: HittingGameLogStats;
}

export interface PitchingGameLog {
  date: string;
  opponent: string;
  opponentId?: number;
  isHome: boolean;
  stats: PitchingGameLogStats;
}

export type GameLog = HittingGameLog | PitchingGameLog;

export interface PlayerGameLogs {
  playerId: number;
  season: string;
  group: 'hitting' | 'pitching';
  logs: GameLog[];
}
