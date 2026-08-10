import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fetchFromMlb } from '../services/mlbApi';

export const leadersRouter = Router();

const STAT_MAP: Record<string, string> = {
  avg:        'battingAverage',
  homeRuns:   'homeRuns',
  rbi:        'runsBattedIn',
  ops:        'onBasePlusSlugging',
  era:        'earnedRunAverage',
  strikeOuts: 'strikeouts',
  whip:       'walksAndHitsPerInningPitched',
};

export function toLeaderCategory(stat: string): string {
  return STAT_MAP[stat] ?? stat;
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

// GET /api/leaders?group=hitting&stat=avg&season=2026&division=NL+West
leadersRouter.get('/', async (req: Request, res: Response) => {
  const schema = z.object({
    season:   z.string().default(new Date().getFullYear().toString()),
    group:    z.enum(['hitting', 'pitching']).default('hitting'),
    stat:     z.string().default('avg'),
    division: z.string().optional(),
  });

  const parsed = schema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid query parameters.' });
    return;
  }

  const { group, stat, season, division } = parsed.data;
  const leaderCategory = toLeaderCategory(stat);
  const divisionTeams = division ? DIVISION_TEAMS[division] : null;

  try {
    const data = await fetchFromMlb<MlbLeadersResponse>('/stats/leaders', {
      leaderCategories: leaderCategory,
      season,
      sportId: '1',
      statGroup: group,
      playerPool: 'Qualified',
      leaderGameTypes: 'R',
      limit: divisionTeams ? '150' : '20',
      hydrate: 'person,team',
    });

    const allEntries = data.leagueLeaders?.[0]?.leaders ?? [];

    const filtered = divisionTeams
      ? allEntries.filter((e) => divisionTeams.includes(e.team?.abbreviation ?? ''))
      : allEntries;

    const leaders = filtered.slice(0, 50).map((entry, i) => ({
      rank:     divisionTeams ? i + 1 : entry.rank,
      playerId: entry.person.id,
      name:     entry.person.fullName,
      team:     entry.team?.abbreviation ?? entry.team?.name ?? '—',
      position: entry.person.primaryPosition?.abbreviation ?? '—',
      value:    entry.value,
    }));

    res.json({ group, stat, season, division: division ?? 'All MLB', leaders });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to fetch leaders.';
    res.status(502).json({ message: msg });
  }
});
