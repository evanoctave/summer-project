import type { HittingStats, PitchingStats } from '../types/player';
import { parseInnings } from './normalizeStats';
import { calcWOBA, calcISO, calcKPctHitting, calcBBPctHitting, calcFIP, calcKPctPitching, calcBBPctPitching } from './calcAdvancedMetrics';

const rate3 = (num: number, den: number): string =>
  den > 0 ? (num / den).toFixed(3).replace(/^0\./, '.') : '.000';
const two = (v: number): string => v.toFixed(2);

/** Innings as decimal → "123.1" notation (thirds of an inning). */
export function formatInnings(ip: number): string {
  const whole = Math.floor(ip + 1e-9);
  const thirds = Math.round((ip - whole) * 3);
  if (thirds === 3) return `${whole + 1}.0`;
  return `${whole}.${thirds}`;
}

/** Sum several hitting lines and recompute every rate from the totals. */
export function aggregateHitting(rows: HittingStats[]): HittingStats {
  const sum = (f: (r: HittingStats) => number) => rows.reduce((s, r) => s + f(r), 0);
  const atBats = sum((r) => r.atBats);
  const hits = sum((r) => r.hits);
  const doubles = sum((r) => r.doubles);
  const triples = sum((r) => r.triples);
  const homeRuns = sum((r) => r.homeRuns);
  const baseOnBalls = sum((r) => r.baseOnBalls);
  const hitByPitch = sum((r) => r.hitByPitch);
  const sacFlies = sum((r) => r.sacFlies);
  const sacBunts = sum((r) => r.sacBunts);
  const strikeOuts = sum((r) => r.strikeOuts);
  const singles = hits - doubles - triples - homeRuns;
  const totalBases = singles + 2 * doubles + 3 * triples + 4 * homeRuns;
  const plateAppearances = sum((r) => r.plateAppearances) || atBats + baseOnBalls + hitByPitch + sacFlies + sacBunts;
  const obpDen = atBats + baseOnBalls + hitByPitch + sacFlies;
  const avg = atBats > 0 ? hits / atBats : 0;
  const obp = obpDen > 0 ? (hits + baseOnBalls + hitByPitch) / obpDen : 0;
  const slg = atBats > 0 ? totalBases / atBats : 0;
  const bip = atBats - strikeOuts - homeRuns + sacFlies;

  return {
    gamesPlayed: sum((r) => r.gamesPlayed),
    plateAppearances,
    atBats,
    runs: sum((r) => r.runs),
    hits,
    doubles,
    triples,
    homeRuns,
    rbi: sum((r) => r.rbi),
    baseOnBalls,
    intentionalWalks: sum((r) => r.intentionalWalks),
    strikeOuts,
    stolenBases: sum((r) => r.stolenBases),
    caughtStealing: sum((r) => r.caughtStealing),
    hitByPitch,
    sacFlies,
    sacBunts,
    groundIntoDoublePlay: sum((r) => r.groundIntoDoublePlay),
    totalBases,
    avg: rate3(hits, atBats),
    obp: rate3(hits + baseOnBalls + hitByPitch, obpDen),
    slg: rate3(totalBases, atBats),
    ops: (obp + slg).toFixed(3).replace(/^0\./, '.').replace(/^1\./, '1.'),
    babip: rate3(hits - homeRuns, bip),
    advancedMetrics: {
      woba: calcWOBA(baseOnBalls, singles, doubles, triples, homeRuns, atBats),
      iso: calcISO(slg, avg),
      kPct: calcKPctHitting(strikeOuts, atBats, baseOnBalls),
      bbPct: calcBBPctHitting(baseOnBalls, atBats),
    },
  };
}

/** Sum several pitching lines and recompute every rate from the totals. */
export function aggregatePitching(rows: PitchingStats[]): PitchingStats {
  const sum = (f: (r: PitchingStats) => number) => rows.reduce((s, r) => s + f(r), 0);
  const ip = rows.reduce((s, r) => s + parseInnings(r.inningsPitched), 0);
  const hits = sum((r) => r.hits);
  const earnedRuns = sum((r) => r.earnedRuns);
  const homeRuns = sum((r) => r.homeRuns);
  const baseOnBalls = sum((r) => r.baseOnBalls);
  const strikeOuts = sum((r) => r.strikeOuts);
  const wins = sum((r) => r.wins);
  const losses = sum((r) => r.losses);
  const battersFaced = sum((r) => r.battersFaced);
  const per9 = (v: number) => (ip > 0 ? two((v / ip) * 9) : '0.00');
  // Opponent AVG needs at-bats against, which the season line doesn't carry;
  // approximate from batters faced minus walks, HBP and sacrifices.
  const hitBatsmen = sum((r) => r.hitBatsmen);
  const abAgainst = battersFaced - baseOnBalls - hitBatsmen;

  return {
    gamesPlayed: sum((r) => r.gamesPlayed),
    gamesStarted: sum((r) => r.gamesStarted),
    gamesFinished: sum((r) => r.gamesFinished),
    completeGames: sum((r) => r.completeGames),
    shutouts: sum((r) => r.shutouts),
    wins,
    losses,
    saves: sum((r) => r.saves),
    saveOpportunities: sum((r) => r.saveOpportunities),
    holds: sum((r) => r.holds),
    blownSaves: sum((r) => r.blownSaves),
    era: ip > 0 ? two((earnedRuns / ip) * 9) : '0.00',
    inningsPitched: formatInnings(ip),
    hits,
    runs: sum((r) => r.runs),
    earnedRuns,
    homeRuns,
    baseOnBalls,
    intentionalWalks: sum((r) => r.intentionalWalks),
    strikeOuts,
    hitBatsmen,
    wildPitches: sum((r) => r.wildPitches),
    battersFaced,
    whip: ip > 0 ? two((baseOnBalls + hits) / ip) : '0.00',
    avg: abAgainst > 0 ? rate3(hits, abAgainst) : '.000',
    kPer9: per9(strikeOuts),
    bbPer9: per9(baseOnBalls),
    hrPer9: per9(homeRuns),
    hPer9: per9(hits),
    kbb: baseOnBalls > 0 ? two(strikeOuts / baseOnBalls) : '—',
    winPct: rate3(wins, wins + losses),
    advancedMetrics: {
      kPct: calcKPctPitching(strikeOuts, ip, hits, baseOnBalls),
      bbPct: calcBBPctPitching(baseOnBalls, ip, hits),
      fip: calcFIP(homeRuns, baseOnBalls, strikeOuts, ip),
    },
  };
}
