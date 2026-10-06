import type { HittingStats, PitchingStats, StatGroup } from './types';
import { fmtRate } from './formatters';

export interface StatColumn<T> {
  key: string;
  label: string;
  /** Full name for the tooltip. */
  title: string;
  get: (s: T) => string | number;
  /** Numeric value for "best in column" highlighting; omit to skip. */
  num?: (s: T) => number;
  /** Lower is better (ERA, K, etc). */
  lowerIsBetter?: boolean;
  /** Only show in the wide (full) layout. */
  wide?: boolean;
}

const n = (v: string) => parseFloat(v.replace(/^\./, '0.').replace(/^-\./, '-0.')) || 0;

export const HITTING_COLUMNS: StatColumn<HittingStats>[] = [
  { key: 'g',    label: 'G',    title: 'Games',                 get: (s) => s.gamesPlayed },
  { key: 'pa',   label: 'PA',   title: 'Plate appearances',     get: (s) => s.plateAppearances, wide: true },
  { key: 'ab',   label: 'AB',   title: 'At bats',               get: (s) => s.atBats },
  { key: 'r',    label: 'R',    title: 'Runs',                  get: (s) => s.runs,      num: (s) => s.runs },
  { key: 'h',    label: 'H',    title: 'Hits',                  get: (s) => s.hits,      num: (s) => s.hits },
  { key: '2b',   label: '2B',   title: 'Doubles',               get: (s) => s.doubles,   num: (s) => s.doubles },
  { key: '3b',   label: '3B',   title: 'Triples',               get: (s) => s.triples,   num: (s) => s.triples, wide: true },
  { key: 'hr',   label: 'HR',   title: 'Home runs',             get: (s) => s.homeRuns,  num: (s) => s.homeRuns },
  { key: 'rbi',  label: 'RBI',  title: 'Runs batted in',        get: (s) => s.rbi,       num: (s) => s.rbi },
  { key: 'sb',   label: 'SB',   title: 'Stolen bases',          get: (s) => s.stolenBases, num: (s) => s.stolenBases },
  { key: 'cs',   label: 'CS',   title: 'Caught stealing',       get: (s) => s.caughtStealing, wide: true },
  { key: 'bb',   label: 'BB',   title: 'Walks',                 get: (s) => s.baseOnBalls, num: (s) => s.baseOnBalls },
  { key: 'so',   label: 'SO',   title: 'Strikeouts',            get: (s) => s.strikeOuts, num: (s) => s.strikeOuts, lowerIsBetter: true },
  { key: 'avg',  label: 'AVG',  title: 'Batting average',       get: (s) => s.avg,  num: (s) => n(s.avg) },
  { key: 'obp',  label: 'OBP',  title: 'On-base percentage',    get: (s) => s.obp,  num: (s) => n(s.obp) },
  { key: 'slg',  label: 'SLG',  title: 'Slugging percentage',   get: (s) => s.slg,  num: (s) => n(s.slg) },
  { key: 'ops',  label: 'OPS',  title: 'On-base plus slugging', get: (s) => s.ops,  num: (s) => n(s.ops) },
  { key: 'tb',   label: 'TB',   title: 'Total bases',           get: (s) => s.totalBases, num: (s) => s.totalBases, wide: true },
  { key: 'gidp', label: 'GDP',  title: 'Grounded into double play', get: (s) => s.groundIntoDoublePlay, wide: true },
  { key: 'hbp',  label: 'HBP',  title: 'Hit by pitch',          get: (s) => s.hitByPitch, wide: true },
  { key: 'sf',   label: 'SF',   title: 'Sacrifice flies',       get: (s) => s.sacFlies, wide: true },
  { key: 'ibb',  label: 'IBB',  title: 'Intentional walks',     get: (s) => s.intentionalWalks, wide: true },
  { key: 'babip',label: 'BABIP',title: 'Batting average on balls in play', get: (s) => s.babip, wide: true },
  { key: 'woba', label: 'wOBA', title: 'Weighted on-base average', get: (s) => s.advancedMetrics.woba === null ? '—' : fmtRate(s.advancedMetrics.woba), num: (s) => s.advancedMetrics.woba ?? 0, wide: true },
  { key: 'iso',  label: 'ISO',  title: 'Isolated power',        get: (s) => s.advancedMetrics.iso === null ? '—' : fmtRate(s.advancedMetrics.iso), num: (s) => s.advancedMetrics.iso ?? 0, wide: true },
];

export const PITCHING_COLUMNS: StatColumn<PitchingStats>[] = [
  { key: 'w',    label: 'W',    title: 'Wins',                  get: (s) => s.wins,   num: (s) => s.wins },
  { key: 'l',    label: 'L',    title: 'Losses',                get: (s) => s.losses, num: (s) => s.losses, lowerIsBetter: true },
  { key: 'wpct', label: 'W%',   title: 'Winning percentage',    get: (s) => s.winPct, wide: true },
  { key: 'era',  label: 'ERA',  title: 'Earned run average',    get: (s) => s.era,    num: (s) => n(s.era), lowerIsBetter: true },
  { key: 'g',    label: 'G',    title: 'Games',                 get: (s) => s.gamesPlayed },
  { key: 'gs',   label: 'GS',   title: 'Games started',         get: (s) => s.gamesStarted },
  { key: 'cg',   label: 'CG',   title: 'Complete games',        get: (s) => s.completeGames, wide: true },
  { key: 'sho',  label: 'SHO',  title: 'Shutouts',              get: (s) => s.shutouts, wide: true },
  { key: 'sv',   label: 'SV',   title: 'Saves',                 get: (s) => s.saves,  num: (s) => s.saves },
  { key: 'hld',  label: 'HLD',  title: 'Holds',                 get: (s) => s.holds, wide: true },
  { key: 'ip',   label: 'IP',   title: 'Innings pitched',       get: (s) => s.inningsPitched, num: (s) => n(s.inningsPitched) },
  { key: 'h',    label: 'H',    title: 'Hits allowed',          get: (s) => s.hits },
  { key: 'r',    label: 'R',    title: 'Runs allowed',          get: (s) => s.runs, wide: true },
  { key: 'er',   label: 'ER',   title: 'Earned runs',           get: (s) => s.earnedRuns },
  { key: 'hr',   label: 'HR',   title: 'Home runs allowed',     get: (s) => s.homeRuns, num: (s) => s.homeRuns, lowerIsBetter: true },
  { key: 'bb',   label: 'BB',   title: 'Walks',                 get: (s) => s.baseOnBalls, num: (s) => s.baseOnBalls, lowerIsBetter: true },
  { key: 'so',   label: 'SO',   title: 'Strikeouts',            get: (s) => s.strikeOuts, num: (s) => s.strikeOuts },
  { key: 'hbp',  label: 'HBP',  title: 'Hit batters',           get: (s) => s.hitBatsmen, wide: true },
  { key: 'bf',   label: 'BF',   title: 'Batters faced',         get: (s) => s.battersFaced, wide: true },
  { key: 'whip', label: 'WHIP', title: 'Walks + hits per inning', get: (s) => s.whip, num: (s) => n(s.whip), lowerIsBetter: true },
  { key: 'k9',   label: 'K/9',  title: 'Strikeouts per nine',   get: (s) => s.kPer9, num: (s) => n(s.kPer9) },
  { key: 'bb9',  label: 'BB/9', title: 'Walks per nine',        get: (s) => s.bbPer9, num: (s) => n(s.bbPer9), lowerIsBetter: true },
  { key: 'hr9',  label: 'HR/9', title: 'Home runs per nine',    get: (s) => s.hrPer9, wide: true },
  { key: 'kbb',  label: 'K/BB', title: 'Strikeout-to-walk ratio', get: (s) => s.kbb, wide: true },
  { key: 'oavg', label: 'OPP AVG', title: 'Opponent batting average', get: (s) => s.avg, wide: true },
  { key: 'fip',  label: 'FIP',  title: 'Fielding independent pitching', get: (s) => s.advancedMetrics.fip === null ? '—' : s.advancedMetrics.fip.toFixed(2), num: (s) => s.advancedMetrics.fip ?? 99, lowerIsBetter: true, wide: true },
];

export function columnsFor(group: StatGroup, wide: boolean): StatColumn<HittingStats | PitchingStats>[] {
  const cols = (group === 'hitting' ? HITTING_COLUMNS : PITCHING_COLUMNS) as StatColumn<HittingStats | PitchingStats>[];
  return wide ? cols : cols.filter((c) => !c.wide);
}

/** Index of the best row per column, for highlighting in a comparison table. */
export function bestRowByColumn<T>(rows: T[], cols: StatColumn<T>[], minRows = 2): Record<string, number> {
  const out: Record<string, number> = {};
  if (rows.length < minRows) return out;
  for (const c of cols) {
    if (!c.num) continue;
    let bestIdx = -1;
    let best = 0;
    rows.forEach((r, i) => {
      const v = c.num!(r);
      if (bestIdx === -1 || (c.lowerIsBetter ? v < best : v > best)) {
        best = v;
        bestIdx = i;
      }
    });
    // A tie isn't a "best".
    const ties = rows.filter((r) => c.num!(r) === best).length;
    if (bestIdx >= 0 && ties === 1) out[c.key] = bestIdx;
  }
  return out;
}
