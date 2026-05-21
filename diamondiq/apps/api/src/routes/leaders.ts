import {Router, Request, Response } from 'express';
import { z } from 'zod';
import { fetchFromMlb } from '../services/mlbApi';

export const leadersRouter = Router();

const STAT_MAP: Record<string, string> = {
    avg: 'battingAverage',
    homeRuns: 'homeRuns',
    rbi: 'runsBattedIn',
    ops: 'onBasePlusSlugging',
    era: 'earnedRunAverage',
    strikeOuts: 'strikeouts',
    whip: 'walksAndHitsPerInningPitched',
};

export function toLeaderCategory(stat: string): string {
    return STAT_MAP[stat] ?? stat;
}

interface MlbLeaderEntry {
    rank: number;
    value: string;
    person: {
        id: number,
        fullName: string;
        primaryPosition?: { abbreviation: string };
        currentTeam?: { name: string };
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

leadersRouter.get('/', async (req: Request, res: Response) => {
    const schema = z.object({
        season: z.string().default(new Date().getFullYear().toString()),
        group: z.enum(['hitting', 'pitching']).default('hitting'),
        stat: z.string().default('avg'),
    });

    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
        res.status(400).json({ message: 'Invalid query parameters.' });
        return;
    }

    const { group, stat, season } = parsed.data;
    const leaderCategory = toLeaderCategory(stat);

    try {
        const data = await fetchFromMlb<MlbLeadersResponse>('/stats/leaders', {
            leaderCategories: leaderCategory,
            season,
            sportId: '1',
            statGroup: group,
            playerPool: 'Qualified',
            leaderGameTypes: 'R',
            limit: '20',
            hydrate: 'person,team',
        });

        const entries = data.leagueLeaders?.[0]?.leaders ?? [];

        const leaders = entries.map((entry) => ({
            rank: entry.rank,
            playerId: entry.person.id,
            name: entry.person.fullName,
            team: entry.team?.abbreviation ?? entry.team?.name ?? '_',
            position: entry.person.primaryPosition?.abbreviation ?? '_',
            value: entry.value,
        }));

        res.json({ group, stat, season, leaders });
    }   catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch leaders.';
        res.status(502).json({message: msg});
    }
});