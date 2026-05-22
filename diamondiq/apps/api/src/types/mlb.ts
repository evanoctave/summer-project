// Raw shapes from the MLB Stats API — used only inside the backend

export interface MlbPerson {
  id: number;
  fullName: string;
  firstName: string;
  lastName: string;
  primaryNumber?: string;
  birthDate?: string;
  currentAge?: number;
  height?: string;
  weight?: number;
  active?: boolean;
  currentTeam?: { id: number; name: string };
  primaryPosition?: { code: string; name: string; abbreviation: string };
  batSide?: { code: string; description: string };
  pitchHand?: { code: string; description: string };
  mlbDebutDate?: string;
}

export interface MlbStatSplit {
  season?: string;
  stat: Record<string, unknown>;
  team?: { id: number; name: string };
  opponent?: { id: number; name: string };
  isHome?: boolean;
  date?: string;
  game?: { gamePk: number };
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

export interface MlbTeamRecord {
  team: {id: number, name: string; abbreviation?: string};
  wins: number;
  losses: number;
  winningPercentage: number;
  divisionRank: string;
}

export interface MlbDivisionStanding {
  division: { id: number; name: string };
  teamRecords: MlbTeamRecord[];
}

export interface MlbStandingsResponse {
  records: MlbDivisionStanding[];
}