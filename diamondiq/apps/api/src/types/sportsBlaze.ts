// Raw shapes from the SportsBlaze schedule API — used only inside the backend

export interface SportsBlazeTeam {
  id: string;
  name: string;
  abbreviation: string;
}

export interface SportsBlazeEvent {
  season: { year: number; type: string };
  teams: { home: SportsBlazeTeam; away: SportsBlazeTeam };
  date: string;
  status: string;
  scores?: { total: { away: number; home?: number } };
}

export interface SportsBlazeSchedule {
  updated: string;
  events: SportsBlazeEvent[];
}
