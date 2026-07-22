import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fetchMlbSchedule } from '../services/sportsBlazeApi';

export const scheduleRouter = Router();

// getStandings returns short club names ("Yankees", "D-backs") but SportsBlaze
// keys games by full name ("New York Yankees"). A suffix match joins the two
// for every club except this one, whose short name isn't a literal suffix.
const NICKNAME_ALIASES: Record<string, string> = { 'D-backs': 'Diamondbacks' };

function matchesTeam(fullName: string, shortName: string): boolean {
    return fullName.endsWith(NICKNAME_ALIASES[shortName] ?? shortName);
}

export interface ScheduleGame {
    date: string;
    opponent: string;
    isHome: boolean;
    status: string;
    teamScore: number | null;
    opponentScore: number | null;
}

// GET /api/schedule?team=<full team name>&season=2026
scheduleRouter.get('/', async (req: Request, res: Response) => {
    const schema = z.object({
        team: z.string().min(1, 'team is required'),
        season: z.string().default(new Date().getFullYear().toString()),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
        res.status(400).json({ message: 'Invalid query parameters.' });
        return;
    }

    const { team, season } = parsed.data;
    try {
        const data = await fetchMlbSchedule(season);

        const games: ScheduleGame[] = data.events
            .filter((e) => e.season.type === 'Regular Season')
            .filter((e) => matchesTeam(e.teams.home.name, team) || matchesTeam(e.teams.away.name, team))
            .map((e) => {
                const isHome = matchesTeam(e.teams.home.name, team);
                const opponent = isHome ? e.teams.away.name : e.teams.home.name;
                return {
                    date: e.date,
                    opponent,
                    isHome,
                    status: e.status,
                    teamScore: e.scores?.total[isHome ? 'home' : 'away'] ?? null,
                    opponentScore: e.scores?.total[isHome ? 'away' : 'home'] ?? null,
                };
            })
            .sort((a, b) => a.date.localeCompare(b.date));

        res.json({ team, season, games });
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch schedule.';
        res.status(502).json({ message: msg });
    }
});
