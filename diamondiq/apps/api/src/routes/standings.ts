import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fetchFromMlb } from '../services/mlbApi';
import type { MlbStandingsResponse } from '../types/mlb';

export const standingsRouter = Router();

export interface TeamStanding {
    teamId: number;
    abbreviation: string;
    wins: number;
    losses: number;
    pct: string | number;
    divisionRank: string;
    divisionName: string
    divisionId: number;
    teamName: string;
}

const DIVISION_NAMES: Record<string, string> = {
    200: 'American League West',
    201: 'American League East',
    202: 'American League Central',
    203: 'National League West',
    204: 'National League East',
    205: 'National League Central',
}

export function normalizeStandings(data: MlbStandingsResponse): TeamStanding[] {
    const teams: TeamStanding[] = [];
    for (const record of data.records) {
        for (const tr of record.teamRecords) {
            teams.push({
                teamId: tr.team.id,
                teamName: tr.team.name,
                abbreviation: tr.team.abbreviation ?? '',
                divisionId: record.division.id,
                divisionName: DIVISION_NAMES[record.division.id] ?? record.division.name ?? 'Unknown',
                wins: tr.wins,
                losses: tr.losses,
                pct: tr.winningPercentage,
                divisionRank: tr.divisionRank,
            });
        }
    }
    return teams;
}

// GET /api/standings?season=2026
standingsRouter.get('/', async (req: Request, res: Response) => {
    const schema = z.object({
        season: z.string().default(new Date().getFullYear().toString()),
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
        res.status(400).json({ message: 'Invalid query paramteres.' });
        return 0;
    }

    const { season } = parsed.data;
    try {
        const data = await fetchFromMlb<MlbStandingsResponse>('/standings', {
            leagueId: '103,104',
            season,
            standingsTypes: 'regularSeason',
        });

        const teams = normalizeStandings(data);
        res.json({ season, teams });
    } catch(err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch standings.';
        res.status(502).json({ message: msg });
    }
    });
