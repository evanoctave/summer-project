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
  primaryNumber?: string;
  birthDate?: string;
  birthCity?: string;
  birthStateProvince?: string;
  birthCountry?: string;
  currentAge?: number;
  height?: string;
  weight?: number;
  active?: boolean;
  currentTeam?: { id: number; name: string };
  primaryPosition?: { name: string; abbreviation: string };
  batSide?: string;
  pitchHand?: string;
  mlbDebutDate?: string;
  draftYear?: number;
}

export interface HittingStats {
  gamesPlayed: number;
  plateAppearances: number;
  atBats: number;
  runs: number;
  hits: number;
  doubles: number;
  triples: number;
  homeRuns: number;
  rbi: number;
  baseOnBalls: number;
  intentionalWalks: number;
  strikeOuts: number;
  stolenBases: number;
  caughtStealing: number;
  hitByPitch: number;
  sacFlies: number;
  sacBunts: number;
  groundIntoDoublePlay: number;
  totalBases: number;
  avg: string;
  obp: string;
  slg: string;
  ops: string;
  babip: string;
  advancedMetrics: AdvancedHittingMetrics;
}

export interface PitchingStats {
  gamesPlayed: number;
  gamesStarted: number;
  gamesFinished: number;
  completeGames: number;
  shutouts: number;
  wins: number;
  losses: number;
  saves: number;
  saveOpportunities: number;
  holds: number;
  blownSaves: number;
  era: string;
  inningsPitched: string;
  hits: number;
  runs: number;
  earnedRuns: number;
  homeRuns: number;
  baseOnBalls: number;
  intentionalWalks: number;
  strikeOuts: number;
  hitBatsmen: number;
  wildPitches: number;
  battersFaced: number;
  whip: string;
  avg: string;
  kPer9: string;
  bbPer9: string;
  hrPer9: string;
  hPer9: string;
  kbb: string;
  winPct: string;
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

/** One row of the Baseball-Reference-style year-by-year table. */
export interface CareerSeasonRow {
  season: string;
  age: number | null;
  teamId: number | null;
  /** "TOT" for the combined row of a traded player's season. */
  teamAbbr: string;
  teamName: string;
  /** Number of clubs for a combined row; 1 otherwise. */
  numTeams: number;
  stats: HittingStats | PitchingStats;
}

export interface PlayerCareer {
  playerId: number;
  group: 'hitting' | 'pitching';
  hasData: boolean;
  seasons: CareerSeasonRow[];
  totals: HittingStats | PitchingStats;
  seasonsPlayed: number;
  firstSeason: string | null;
  lastSeason: string | null;
}

export interface SplitRow {
  code: string;
  label: string;
  stats: HittingStats | PitchingStats;
}

export interface PlayerSplits {
  playerId: number;
  season: string;
  group: 'hitting' | 'pitching';
  homeAway: SplitRow[];
  platoon: SplitRow[];
  byMonth: SplitRow[];
}

export interface HittingGameLogStats {
  plateAppearances: number;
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
  totalBases: number;
  avg: string;
  ops: string;
}

export type PitchingDecision = 'W' | 'L' | 'S' | 'H' | 'BS' | null;

export interface PitchingGameLogStats {
  gameStarted: boolean;
  decision: PitchingDecision;
  inningsPitched: string;
  hits: number;
  runs: number;
  earnedRuns: number;
  baseOnBalls: number;
  strikeOuts: number;
  homeRuns: number;
  pitches: number;
  era: string;
}

export interface HittingGameLog {
  date: string;
  gamePk?: number;
  opponent: string;
  opponentId?: number;
  isHome: boolean;
  teamWon?: boolean;
  stats: HittingGameLogStats;
}

export interface PitchingGameLog {
  date: string;
  gamePk?: number;
  opponent: string;
  opponentId?: number;
  isHome: boolean;
  teamWon?: boolean;
  stats: PitchingGameLogStats;
}

export type GameLog = HittingGameLog | PitchingGameLog;

export interface PlayerGameLogs {
  playerId: number;
  season: string;
  group: 'hitting' | 'pitching';
  /** Total games in the season log before `limit` was applied. */
  total: number;
  logs: GameLog[];
}
