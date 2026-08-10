// MLB team identity colors, keyed by statsapi team id.
// `dark` always carries white text (banner background); `bright` is the team's
// signature hue, used for rules and accents only — several are too light for text.

export interface TeamColor {
  dark: string;
  bright: string;
  abbr: string;
  name: string;
}

const TEAMS: Record<number, TeamColor> = {
  108: { dark: '#2E1A1A', bright: '#BA0021', abbr: 'LAA', name: 'Los Angeles Angels' },
  109: { dark: '#2B1B1B', bright: '#A71930', abbr: 'AZ', name: 'Arizona Diamondbacks' },
  110: { dark: '#1C1512', bright: '#DF4601', abbr: 'BAL', name: 'Baltimore Orioles' },
  111: { dark: '#0D2B56', bright: '#BD3039', abbr: 'BOS', name: 'Boston Red Sox' },
  112: { dark: '#0E3386', bright: '#CC3433', abbr: 'CHC', name: 'Chicago Cubs' },
  113: { dark: '#2B1416', bright: '#C6011F', abbr: 'CIN', name: 'Cincinnati Reds' },
  114: { dark: '#00385D', bright: '#E31937', abbr: 'CLE', name: 'Cleveland Guardians' },
  115: { dark: '#241E45', bright: '#C4CED4', abbr: 'COL', name: 'Colorado Rockies' },
  116: { dark: '#0C2340', bright: '#FA4616', abbr: 'DET', name: 'Detroit Tigers' },
  117: { dark: '#002D62', bright: '#EB6E1F', abbr: 'HOU', name: 'Houston Astros' },
  118: { dark: '#004687', bright: '#BD9B60', abbr: 'KC', name: 'Kansas City Royals' },
  119: { dark: '#0B3B72', bright: '#EF3E42', abbr: 'LAD', name: 'Los Angeles Dodgers' },
  120: { dark: '#14225A', bright: '#AB0003', abbr: 'WSH', name: 'Washington Nationals' },
  121: { dark: '#002D72', bright: '#FF5910', abbr: 'NYM', name: 'New York Mets' },
  133: { dark: '#003831', bright: '#EFB21E', abbr: 'ATH', name: 'Athletics' },
  134: { dark: '#27251F', bright: '#FDB827', abbr: 'PIT', name: 'Pittsburgh Pirates' },
  135: { dark: '#2F241D', bright: '#FFC425', abbr: 'SD', name: 'San Diego Padres' },
  136: { dark: '#0C2C56', bright: '#005C5C', abbr: 'SEA', name: 'Seattle Mariners' },
  137: { dark: '#27251F', bright: '#FD5A1E', abbr: 'SF', name: 'San Francisco Giants' },
  138: { dark: '#0C2340', bright: '#C41E3A', abbr: 'STL', name: 'St. Louis Cardinals' },
  139: { dark: '#092C5C', bright: '#8FBCE6', abbr: 'TB', name: 'Tampa Bay Rays' },
  140: { dark: '#003278', bright: '#C0111F', abbr: 'TEX', name: 'Texas Rangers' },
  141: { dark: '#134A8E', bright: '#1D2D5C', abbr: 'TOR', name: 'Toronto Blue Jays' },
  142: { dark: '#002B5C', bright: '#D31145', abbr: 'MIN', name: 'Minnesota Twins' },
  143: { dark: '#1A2B4A', bright: '#E81828', abbr: 'PHI', name: 'Philadelphia Phillies' },
  144: { dark: '#13274F', bright: '#CE1141', abbr: 'ATL', name: 'Atlanta Braves' },
  145: { dark: '#27251F', bright: '#C4CED4', abbr: 'CWS', name: 'Chicago White Sox' },
  146: { dark: '#00293B', bright: '#00A3E0', abbr: 'MIA', name: 'Miami Marlins' },
  147: { dark: '#132448', bright: '#C4CED3', abbr: 'NYY', name: 'New York Yankees' },
  158: { dark: '#12284B', bright: '#FFC52F', abbr: 'MIL', name: 'Milwaukee Brewers' },
};

// Falls back to Basevolytics's own green so free agents / missing teams still render.
const FALLBACK: TeamColor = { dark: '#1B2B24', bright: '#00A867', abbr: 'MLB', name: 'Free agent' };

export function teamColor(teamId?: number): TeamColor {
  return (teamId != null && TEAMS[teamId]) || FALLBACK;
}

/**
 * Legible text color for a badge filled with `hex`. The team's own dark color
 * is often too close to its bright one to read (Dodger navy on Dodger red is
 * 2.9:1), so pick near-black or white by whichever contrasts more.
 */
export function contrastText(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const L =
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255);
  // Contrast against white vs. against near-black; take the better one.
  return 1.05 / (L + 0.05) > (L + 0.05) / 0.0578 ? '#FFFFFF' : '#0C1013';
}
