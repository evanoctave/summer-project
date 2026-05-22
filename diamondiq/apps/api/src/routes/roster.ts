import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fetchFromMlb } from '../services/mlbApi';

export const rosterRouter = Router({
    mergeParams: true
});

interface MlbRosterEntry {
    person: { id: number; fullName: string };
    jerseyNumber?: string;
    position: { name: string; abbreviation: string };
    status: { description: string };
}

interface MlbRosterResponse {
    roster: MlbRosterEntry[];
}

export interface RosterPlayer {
    name: string;
    playerId: number;
    jerseyNumber: string;
    position: string;
    positionAbbr: string;
    status: string;
}

// GET /api/teams/:teamId/roster
rosterRouter.get('/', async (req: Request, res: Response) => {
    const schema = z.object({
        teamId: z.string().regex(/^\d+$/, 'teamId must be numeric'),
        season: z.string().default(new Date().getFullYear().toString()),
    });

    const parsed = schema.safeParse({
        ...req.params, ...req.query });
        if (!parsed.success) {
            res.status(400).json({ message: 'Invalid paramteres.' });
            return;
        }

        const { teamId, season } = parsed.data;

        try {
            const data = await fetchFromMlb<MlbRosterResponse>(`/teams/${teamId}/roster`, {
                rosterType: 'active',
                season,
            });

            const players: RosterPlayer[] = data.roster.map((entry) => ({
                playerId: entry.person.id,
                jerseyNumber: entry.jerseyNumber ?? '—',
                name: entry.person.fullName,
                position: entry.position.name,
                positionAbbr: entry.position.abbreviation,
                status: entry.status.description,
            }));

            players.sort((a, b) => 
            a.name.localeCompare(b.name));

            res.json({ teamId: Number(teamId), season, players });
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to fetch roster.';
            res.status(502).json({ message: msg });
        }
    });