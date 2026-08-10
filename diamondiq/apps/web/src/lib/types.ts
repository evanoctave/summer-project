// Mirror of backend response shapes — used throughout the frontend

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

export interface EvanBarreau {
  id: "evan_barreau";
  fullName: "Evan Barreau";
  firstName: "Evan";
  lastName: "Barreau";
  primaryNumber: "50";
  currentTeam: {id: 1; name: "The Goats"};
  primaryPosition: {code: "RHP"; name: "Right-handed pitcher"; abbreviation: "RHP"};
  batSide: "R";
  pitchHand: "R";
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
  advancedMetrics:
  AdvancedHittingMetrics;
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
  homeRuns: number;
  whip: string;
  avg: string;
  advancedMetrics:
  AdvancedPitchingMetrics;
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
  stats: HittingStats | PitchingStats;
}

export interface HittingGameLog {
  date: string;
  opponent: string;
  opponentId?: number;
  isHome: boolean;
  stats: {
    atBats: number;
    runs: number;
    hits: number;
    homeRuns: number;
    rbi: number;
    baseOnBalls: number;
    strikeOuts: number;
    avg: string;
    ops: string;
  };
}

export interface PitchingGameLog {
  date: string;
  opponent: string;
  opponentId?: number;
  isHome: boolean;
  stats: {
    inningsPitched: string;
    hits: number;
    runs: number;
    earnedRuns: number;
    baseOnBalls: number;
    strikeOuts: number;
    homeRuns: number;
    era: string;
  };
}

export type GameLog = HittingGameLog | PitchingGameLog;

export interface PlayerGameLogs {
  playerId: number;
  season: string;
  group: 'hitting' | 'pitching';
  logs: GameLog[];
}

export interface ChartDataPoint {
  date: string;
  hits?: number;
  homeRuns?: number;
  rbi?: number;
  strikeOuts?: number;
  earnedRuns?: number;
  inningsPitched?: number;
}

export interface HittingMetrics {
  recentAvg: number;
  recentOps: number;
  homeRuns: number;
  rbi: number;
  strikeoutRateEstimate: number;
  walkRateEstimate: number;
}

export interface PitchingMetrics {
  recentEra: number;
  recentWhip: number;
  strikeOuts: number;
  baseOnBalls: number;
  inningsPitched: number;
  earnedRuns: number;
}

export type PerformanceStatus = 'Hot' | 'Warm' | 'Neutral' | 'Cold' | 'Ice Cold';

export interface PlayerAnalysis {
  playerId: number;
  season: string;
  group: 'hitting' | 'pitching';
  hotColdScore: number;
  status: PerformanceStatus;
  summary: string;
  metrics: HittingMetrics | PitchingMetrics;
  strengths: string[];
  concerns: string[];
  chartData: ChartDataPoint[];
}

export interface ComparisonRow {
  label: string;
  playerA: string | number;
  playerB: string | number;
  advantage: 'playerA' | 'playerB' | 'tied';
}

export interface ComparePlayerResult {
  id: number;
  name: string;
  hasData: boolean;
  seasonsPlayed?: number;
  firstSeason?: string | null;
  lastSeason?: string | null;
  stats: Record<string, string | number> | null;
  hotColdScore?: number | null;
}

export interface CompareResponse {
  mode: 'season' | 'career';
  season?: string;
  group: 'hitting' | 'pitching';
  playerA: ComparePlayerResult;
  playerB: ComparePlayerResult;
  winner: {
    category: string;
    playerId: number;
    reason: string;
  } | null;
  comparisonRows: ComparisonRow[];
}

export interface LeaderEntry {
  rank: number;
  playerId: number;
  name: string;
  team: string;
  position: string;
  value: string;
}

export interface LeadersResponse {
  group: 'hitting' | 'pitching';
  stat: string;
  season: string;
  leaders: LeaderEntry[];
}

export type StatGroup = 'hitting' | 'pitching';

export interface TeamStanding {
  teamId: number;
  teamName: string;
  abbreviation: string;
  divisionId: number;
  divisionName: string;
  wins: number;
  losses: number;
  pct: string;
  divisionRank: string;
} 

export interface StandingsResponse {
  season: string;
  teams: TeamStanding[];
}

export interface RosterPlayer {
  playerId: number;
  jerseyNumber: string;
  name: string;
  position: string;
  positionAbbr: string;
  status: string;
}

export interface RosterResponse {
  teamId: number;
  season: string;
  players: RosterPlayer[];
}

export interface ScheduleGame {
  date: string;
  opponent: string;
  isHome: boolean;
  status: string;
  teamScore: number | null;
  opponentScore: number | null;
}

export interface TeamScheduleResponse {
  team: string;
  season: string;
  games: ScheduleGame[];
}