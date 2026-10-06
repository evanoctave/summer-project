import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getScoreboard, getTeamSchedule } from '../services/scheduleService';
import { todayInEastern } from '../utils/teams';

export const scheduleRouter = Router();

// GET /api/schedule/scoreboard?date=2026-10-06
scheduleRouter.get('/scoreboard', async (req: Request, res: Response) => {
    const schema = z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(todayInEastern()),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
        res.status(400).json({ message: 'date must be YYYY-MM-DD.' });
        return;
    }
    try {
        res.json(await getScoreboard(parsed.data.date));
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch scoreboard.';
        res.status(502).json({ message: msg });
    }
});

// GET /api/schedule?teamId=147&season=2026&gameType=R
scheduleRouter.get('/', async (req: Request, res: Response) => {
    const schema = z.object({
        teamId: z.coerce.number().int().positive(),
        season: z.string().default(new Date().getFullYear().toString()),
        gameType: z.enum(['R', 'P', 'S']).default('R'),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
        res.status(400).json({ message: 'teamId is required.' });
        return;
    }

    const { teamId, season, gameType } = parsed.data;
    try {
        res.json(await getTeamSchedule(teamId, season, gameType));
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch schedule.';
        res.status(502).json({ message: msg });
    }
});
