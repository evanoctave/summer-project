import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getTeamInfo, getRoster, getTeamStats } from '../services/teamService';

export const teamsRouter = Router();

const seasonSchema = z.object({
    season: z.string().default(new Date().getFullYear().toString()),
});

function parseTeamId(req: Request, res: Response): number | null {
    const id = Number(req.params.teamId);
    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ message: 'teamId must be numeric.' });
        return null;
    }
    return id;
}

// GET /api/teams/:teamId
teamsRouter.get('/:teamId', async (req: Request, res: Response) => {
    const teamId = parseTeamId(req, res);
    if (teamId === null) return;
    try {
        res.json(await getTeamInfo(teamId));
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch team.';
        res.status(msg.includes('not found') ? 404 : 502).json({ message: msg });
    }
});

// GET /api/teams/:teamId/roster?season=2026
teamsRouter.get('/:teamId/roster', async (req: Request, res: Response) => {
    const teamId = parseTeamId(req, res);
    if (teamId === null) return;
    const { season } = seasonSchema.parse(req.query);
    try {
        res.json(await getRoster(teamId, season));
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch roster.';
        res.status(502).json({ message: msg });
    }
});

// GET /api/teams/:teamId/stats?season=2026
teamsRouter.get('/:teamId/stats', async (req: Request, res: Response) => {
    const teamId = parseTeamId(req, res);
    if (teamId === null) return;
    const { season } = seasonSchema.parse(req.query);
    try {
        res.json(await getTeamStats(teamId, season));
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch team stats.';
        res.status(502).json({ message: msg });
    }
});
