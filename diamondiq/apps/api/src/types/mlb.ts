// Raw shapes from the MLB Stats API — used only inside the backend

export interface MlbPerson {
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
  draftYear?: number;
  currentTeam?: { id: number; name: string };
  primaryPosition?: { code: string; name: string; abbreviation: string };
  batSide?: { code: string; description: string };
  pitchHand?: { code: string; description: string };
  mlbDebutDate?: string;
  stats?: MlbStatGroup[];
}

export interface MlbStatSplit {
  season?: string;
  stat: Record<string, unknown>;
  team?: { id: number; name: string };
  opponent?: { id: number; name: string };
  isHome?: boolean;
  isWin?: boolean;
  date?: string;
  game?: { gamePk: number; gameNumber?: number; dayNight?: string };
  numTeams?: number;
  month?: number;
  split?: { code: string; description: string; sortOrder?: number };
}

export interface MlbStatGroup {
  type: { displayName: string };
  group: { displayName: string };
  splits: MlbStatSplit[];
}

export interface MlbPlayerResponse {
  people: MlbPerson[];
}

export interface MlbStatsResponse {
  stats: MlbStatGroup[];
  people?: MlbPerson[];
}

export interface MlbSearchResponse {
  people?: MlbPerson[];
}

export interface MlbSplitRecord {
  wins: number;
  losses: number;
  type: string;
  pct: string;
}

export interface MlbTeamRecord {
  team: { id: number; name: string; abbreviation?: string };
  wins: number;
  losses: number;
  winningPercentage: string | number;
  divisionRank: string;
  leagueRank?: string;
  wildCardRank?: string;
  gamesBack?: string;
  wildCardGamesBack?: string;
  streak?: { streakCode: string };
  runsScored?: number;
  runsAllowed?: number;
  runDifferential?: number;
  clinchIndicator?: string;
  records?: { splitRecords?: MlbSplitRecord[] };
}

export interface MlbDivisionStanding {
  division: { id: number; name: string };
  teamRecords: MlbTeamRecord[];
}

export interface MlbStandingsResponse {
  records: MlbDivisionStanding[];
}

// ─── Schedule ────────────────────────────────────────────────────────────────

export interface MlbScheduleTeamSide {
  team: { id: number; name: string; abbreviation?: string };
  score?: number;
  isWinner?: boolean;
  leagueRecord?: { wins: number; losses: number; pct: string };
  probablePitcher?: { id: number; fullName: string };
}

export interface MlbScheduleGame {
  gamePk: number;
  gameDate: string;
  officialDate: string;
  gameType: string;
  doubleHeader?: string;
  gameNumber?: number;
  seriesDescription?: string;
  seriesGameNumber?: number;
  gamesInSeries?: number;
  dayNight?: string;
  status: {
    abstractGameState: string;
    detailedState: string;
    codedGameState?: string;
    startTimeTBD?: boolean;
    reason?: string;
  };
  teams: { home: MlbScheduleTeamSide; away: MlbScheduleTeamSide };
  venue?: { id: number; name: string };
  decisions?: {
    winner?: { id: number; fullName: string };
    loser?: { id: number; fullName: string };
    save?: { id: number; fullName: string };
  };
  linescore?: {
    currentInning?: number;
    currentInningOrdinal?: string;
    inningState?: string;
    inningHalf?: string;
    isTopInning?: boolean;
    scheduledInnings?: number;
    balls?: number;
    strikes?: number;
    outs?: number;
    teams?: {
      home?: { runs?: number; hits?: number; errors?: number };
      away?: { runs?: number; hits?: number; errors?: number };
    };
  };
}

export interface MlbScheduleResponse {
  totalGames: number;
  dates: Array<{ date: string; games: MlbScheduleGame[] }>;
}

// ─── Teams ───────────────────────────────────────────────────────────────────

export interface MlbTeam {
  id: number;
  name: string;
  abbreviation?: string;
  teamName?: string;
  locationName?: string;
  firstYearOfPlay?: string;
  venue?: { id: number; name: string };
  league?: { id: number; name: string };
  division?: { id: number; name: string };
}

export interface MlbTeamsResponse {
  teams: MlbTeam[];
}

export interface MlbRosterEntry {
  person: MlbPerson;
  jerseyNumber?: string;
  position: { code: string; name: string; abbreviation: string; type?: string };
  status: { code: string; description: string };
}

export interface MlbRosterResponse {
  roster: MlbRosterEntry[];
}
