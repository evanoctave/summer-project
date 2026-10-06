/** MLB club abbreviations keyed by statsapi team id (2026 clubs). */
export const TEAM_ABBR: Record<number, string> = {
  108: 'LAA', 109: 'AZ', 110: 'BAL', 111: 'BOS', 112: 'CHC', 113: 'CIN', 114: 'CLE',
  115: 'COL', 116: 'DET', 117: 'HOU', 118: 'KC', 119: 'LAD', 120: 'WSH', 121: 'NYM',
  133: 'ATH', 134: 'PIT', 135: 'SD', 136: 'SEA', 137: 'SF', 138: 'STL', 139: 'TB',
  140: 'TEX', 141: 'TOR', 142: 'MIN', 143: 'PHI', 144: 'ATL', 145: 'CWS', 146: 'MIA',
  147: 'NYY', 158: 'MIL',
};

export const DIVISION_NAMES: Record<number, string> = {
  200: 'American League West',
  201: 'American League East',
  202: 'American League Central',
  203: 'National League West',
  204: 'National League East',
  205: 'National League Central',
};

/** Today's date in the league's home time zone, as YYYY-MM-DD. */
export function todayInEastern(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}
