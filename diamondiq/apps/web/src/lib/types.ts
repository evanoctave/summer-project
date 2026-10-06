// Mirror of backend response shapes — used throughout the frontend

export type StatGroup = 'hitting' | 'pitching';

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
  group: StatGroup;
  hasData: boolean;
  stats: HittingStats | PitchingStats;
}

export interface CareerSeasonRow {
  season: string;
  age: number | null;
  teamId: number | null;
  teamAbbr: string;
  teamName: string;
  numTeams: number;
  stats: HittingStats | PitchingStats;
}

export interface PlayerCareer {
  playerId: number;
  group: StatGroup;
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
  group: StatGroup;
  homeAway: SplitRow[];
  platoon: SplitRow[];
  byMonth: SplitRow[];
}

export interface HittingGameLog {
  date: string;
  gamePk?: number;
  opponent: string;
  opponentId?: number;
  isHome: boolean;
  teamWon?: boolean;
  stats: {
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
  };
}

export type PitchingDecision = 'W' | 'L' | 'S' | 'H' | 'BS' | null;

export interface PitchingGameLog {
  date: string;
  gamePk?: number;
  opponent: string;
  opponentId?: number;
  isHome: boolean;
  teamWon?: boolean;
  stats: {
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
  };
}

export type GameLog = HittingGameLog | PitchingGameLog;

export interface PlayerGameLogs {
  playerId: number;
  season: string;
  group: StatGroup;
  total: number;
  logs: GameLog[];
}

export interface ChartDataPoint {
  date: string;
  opponent?: string;
  hits?: number;
  homeRuns?: number;
  rbi?: number;
  totalBases?: number;
  strikeOuts?: number;
  earnedRuns?: number;
  inningsPitched?: number;
  baseOnBalls?: number;
  rollingScore?: number;
}

export interface HittingMetrics {
  games: number;
  recentAvg: number;
  recentObp: number;
  recentSlg: number;
  recentOps: number;
  homeRuns: number;
  rbi: number;
  hits: number;
  atBats: number;
  strikeoutRateEstimate: number;
  walkRateEstimate: number;
}

export interface PitchingMetrics {
  games: number;
  role: 'starter' | 'reliever';
  recentEra: number;
  recentWhip: number;
  strikeOuts: number;
  baseOnBalls: number;
  hits: number;
  inningsPitched: number;
  earnedRuns: number;
  kPer9: number;
  bbPer9: number;
  ipPerOuting: number;
  cleanOutingRate: number | null;
}

export type PerformanceStatus = 'Hot' | 'Warm' | 'Neutral' | 'Cold' | 'Ice Cold';
export type TrendDirection = 'heating' | 'cooling' | 'steady';

export interface ScoreComponent {
  key: string;
  label: string;
  value: number;
  display: string;
  contribution: number;
  max: number;
  direction: 'higher' | 'lower';
  average: number;
  averageDisplay: string;
}

export interface ScoreTrend {
  last5: number | null;
  last10: number | null;
  last15: number | null;
  direction: TrendDirection;
}

export interface SeasonDelta {
  label: string;
  recent: number;
  season: number;
  delta: number;
  direction: 'higher' | 'lower';
}

export interface PlayerAnalysis {
  playerId: number;
  season: string;
  group: StatGroup;
  hasData: boolean;
  sampleSize: number;
  hotColdScore: number;
  status: PerformanceStatus;
  summary: string;
  metrics: HittingMetrics | PitchingMetrics;
  components: ScoreComponent[];
  trend: ScoreTrend;
  seasonDelta: SeasonDelta | null;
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
  /** Range mode: the seasons that fell inside the range and had data. */
  seasonsIncluded?: string[];
  firstSeason?: string | null;
  lastSeason?: string | null;
  stats: Record<string, string | number> | null;
  hotColdScore?: number | null;
}

export interface PlayerSpan {
  playerId: number;
  group: StatGroup;
  firstSeason: string | null;
  lastSeason: string | null;
  seasons: string[];
}

export interface CompareResponse {
  mode: 'season' | 'career' | 'range';
  season?: string;
  from?: string;
  to?: string;
  group: StatGroup;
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
  teamId: number | null;
  team: string;
  position: string;
  value: string;
}

export interface LeadersResponse {
  group: StatGroup;
  stat: string;
  label: string;
  season: string;
  division: string;
  leaders: LeaderEntry[];
}

export interface LeaderStatOption {
  value: string;
  label: string;
}

export interface LeaderStatsMenu {
  hitting: LeaderStatOption[];
  pitching: LeaderStatOption[];
  divisions: string[];
}

export interface TeamStanding {
  teamId: number;
  teamName: string;
  abbreviation: string;
  divisionId: number;
  divisionName: string;
  league: 'AL' | 'NL';
  wins: number;
  losses: number;
  pct: string;
  divisionRank: string;
  leagueRank: string;
  wildCardRank: string | null;
  gamesBack: string;
  wildCardGamesBack: string;
  streak: string;
  lastTen: string;
  home: string;
  away: string;
  runsScored: number;
  runsAllowed: number;
  runDifferential: number;
  clinch: string | null;
}

export interface StandingsResponse {
  season: string;
  teams: TeamStanding[];
}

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

export interface RosterResponse {
  teamId: number;
  season: string;
  players: RosterPlayer[];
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

export interface TeamSeasonStats {
  teamId: number;
  season: string;
  hitting: HittingStats;
  pitching: PitchingStats;
  hasData: boolean;
}

export type GameState = 'scheduled' | 'live' | 'final' | 'postponed' | 'other';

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

export interface TeamScheduleResponse {
  teamId: number;
  season: string;
  games: TeamScheduleGame[];
}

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
  decisions: { winner: string | null; loser: string | null; save: string | null };
}

export interface ScoreboardResponse {
  date: string;
  games: ScoreboardGame[];
}

export interface TrendingPlayer {
  playerId: number;
  name: string;
  teamId: number | null;
  team: string;
  position: string;
  group: StatGroup;
  hotColdScore: number;
  status: PerformanceStatus;
  trend: TrendDirection;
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
