import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fetchFromMlb } from '../services/mlbApi';

export const leadersRouter = Router();

interface StatDef {
  /** MLB `leaderCategories` name. */
  category: string;
  label: string;
  /** Saves/holds leaders are relievers, who never reach "qualified" innings. */
  pool?: 'Qualified' | 'All';
}

export const HITTING_LEADER_STATS: Record<string, StatDef> = {
  avg:        { category: 'battingAverage',     label: 'AVG' },
  homeRuns:   { category: 'homeRuns',           label: 'HR' },
  rbi:        { category: 'runsBattedIn',       label: 'RBI' },
  ops:        { category: 'onBasePlusSlugging', label: 'OPS' },
  obp:        { category: 'onBasePercentage',   label: 'OBP' },
  slg:        { category: 'sluggingPercentage', label: 'SLG' },
  hits:       { category: 'hits',               label: 'H' },
  runs:       { category: 'runs',               label: 'R' },
  doubles:    { category: 'doubles',            label: '2B' },
  triples:    { category: 'triples',            label: '3B' },
  stolenBases:{ category: 'stolenBases',        label: 'SB' },
  walks:      { category: 'walks',              label: 'BB' },
  totalBases: { category: 'totalBases',         label: 'TB' },
};

export const PITCHING_LEADER_STATS: Record<string, StatDef> = {
  era:        { category: 'earnedRunAverage',              label: 'ERA' },
  strikeOuts: { category: 'strikeouts',                    label: 'K' },
  whip:       { category: 'walksAndHitsPerInningPitched',  label: 'WHIP' },
  wins:       { category: 'wins',                          label: 'W' },
  saves:      { category: 'saves',                         label: 'SV', pool: 'All' },
  inningsPitched: { category: 'inningsPitched',            label: 'IP' },
  kPer9:      { category: 'strikeoutsPer9Inn',             label: 'K/9' },
  bbPer9:     { category: 'walksPer9Inn',                  label: 'BB/9' },
  kbb:        { category: 'strikeoutWalkRatio',            label: 'K/BB' },
  oppAvg:     { category: 'battingAverage',                label: 'OPP AVG' },
  winPct:     { category: 'winPercentage',                 label: 'W%' },
  completeGames: { category: 'completeGames',              label: 'CG' },
  shutouts:   { category: 'shutouts',                      label: 'SHO' },
};

export function toLeaderCategory(stat: string): string {
  return HITTING_LEADER_STATS[stat]?.category ?? PITCHING_LEADER_STATS[stat]?.category ?? stat;
}

const DIVISION_TEAMS: Record<string, string[]> = {
  'AL East':    ['NYY', 'BOS', 'TOR', 'TB', 'BAL'],
  'AL Central': ['MIN', 'CLE', 'CWS', 'DET', 'KC'],
  'AL West':    ['HOU', 'LAA', 'SEA', 'TEX', 'ATH'],
  'NL East':    ['ATL', 'NYM', 'PHI', 'MIA', 'WSH'],
  'NL Central': ['CHC', 'MIL', 'STL', 'PIT', 'CIN'],
  'NL West':    ['LAD', 'SF', 'SD', 'AZ', 'COL'],
};

interface MlbLeaderEntry {
  rank: number;
  value: string;
  person: {
    id: number;
    fullName: string;
    primaryPosition?: { abbreviation: string };
  };
  team: {
    id: number;
    name: string;
    abbreviation?: string;
  };
}

interface MlbLeadersResponse {
  leagueLeaders: Array<{
    leaderCategory: string;
    leaders: MlbLeaderEntry[];
  }>;
}

// GET /api/leaders/stats — the stat menu, so the UI never hardcodes it
leadersRouter.get('/stats', (_req: Request, res: Response) => {
  const toList = (defs: Record<string, StatDef>) =>
    Object.entries(defs).map(([value, d]) => ({ value, label: d.label }));
  res.json({ hitting: toList(HITTING_LEADER_STATS), pitching: toList(PITCHING_LEADER_STATS), divisions: ['All MLB', ...Object.keys(DIVISION_TEAMS)] });
});

// GET /api/leaders?group=hitting&stat=avg&season=2026&division=NL+West&limit=20
leadersRouter.get('/', async (req: Request, res: Response) => {
  const schema = z.object({
    season:   z.string().default(new Date().getFullYear().toString()),
    group:    z.enum(['hitting', 'pitching']).default('hitting'),
    stat:     z.string().default('avg'),
    division: z.string().optional(),
    limit:    z.coerce.number().min(5).max(100).default(20),
  });

  const parsed = schema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid query parameters.' });
    return;
  }

  const { group, stat, season, division, limit } = parsed.data;
  const def = (group === 'hitting' ? HITTING_LEADER_STATS : PITCHING_LEADER_STATS)[stat];
  if (!def) {
    res.status(400).json({ message: `Unknown ${group} stat "${stat}".` });
    return;
  }
  const divisionTeams = division && division !== 'All MLB' ? DIVISION_TEAMS[division] : null;

  try {
    const data = await fetchFromMlb<MlbLeadersResponse>('/stats/leaders', {
      leaderCategories: def.category,
      season,
      sportId: '1',
      statGroup: group,
      playerPool: def.pool ?? 'Qualified',
      leaderGameTypes: 'R',
      limit: divisionTeams ? '200' : String(limit),
      hydrate: 'person,team',
    });

    const allEntries = data.leagueLeaders?.[0]?.leaders ?? [];

    const filtered = divisionTeams
      ? allEntries.filter((e) => divisionTeams.includes(e.team?.abbreviation ?? ''))
      : allEntries;

    const leaders = filtered.slice(0, limit).map((entry, i) => ({
      rank:     divisionTeams ? i + 1 : entry.rank,
      playerId: entry.person.id,
      name:     entry.person.fullName,
      teamId:   entry.team?.id ?? null,
      team:     entry.team?.abbreviation ?? entry.team?.name ?? '—',
      position: entry.person.primaryPosition?.abbreviation ?? '—',
      value:    entry.value,
    }));

    res.json({ group, stat, label: def.label, season, division: division ?? 'All MLB', leaders });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to fetch leaders.';
    res.status(502).json({ message: msg });
  }
});
