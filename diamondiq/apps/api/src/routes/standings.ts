import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fetchFromMlb } from '../services/mlbApi';
import type { MlbStandingsResponse, MlbSplitRecord } from '../types/mlb';
import { DIVISION_NAMES } from '../utils/teams';

export const standingsRouter = Router();

export interface TeamStanding {
    teamId: number;
    teamName: string;
    abbreviation: string;
    divisionId: number;
    divisionName: string;
    league: 'AL' | 'NL';
    wins: number;
    losses: number;
    pct: string | number;
    divisionRank: string;
    leagueRank: string;
    wildCardRank: string | null;
    gamesBack: string;
    wildCardGamesBack: string;
    streak: string;
    lastTen: string;
    home: string;
    away: string;
    runsScored: number;
    runsAllowed: number;
    runDifferential: number;
    /** MLB clinch flag: x (playoffs), y (division), z (best record), w (wild card), e (eliminated). */
    clinch: string | null;
}

const rec = (splits: MlbSplitRecord[] | undefined, type: string): string => {
    const s = splits?.find((r) => r.type === type);
    return s ? `${s.wins}-${s.losses}` : '—';
};

export function normalizeStandings(data: MlbStandingsResponse): TeamStanding[] {
    const teams: TeamStanding[] = [];
    for (const record of data.records) {
        for (const tr of record.teamRecords) {
            const divisionName = DIVISION_NAMES[record.division.id] ?? record.division.name ?? 'Unknown';
            teams.push({
                teamId: tr.team.id,
                teamName: tr.team.name,
                abbreviation: tr.team.abbreviation ?? '',
                divisionId: record.division.id,
                divisionName,
                league: divisionName.startsWith('American') ? 'AL' : 'NL',
                wins: tr.wins,
                losses: tr.losses,
                pct: tr.winningPercentage,
                divisionRank: tr.divisionRank,
                leagueRank: tr.leagueRank ?? '',
                wildCardRank: tr.wildCardRank ?? null,
                gamesBack: tr.gamesBack ?? '-',
                wildCardGamesBack: tr.wildCardGamesBack ?? '-',
                streak: tr.streak?.streakCode ?? '—',
                lastTen: rec(tr.records?.splitRecords, 'lastTen'),
                home: rec(tr.records?.splitRecords, 'home'),
                away: rec(tr.records?.splitRecords, 'away'),
                runsScored: tr.runsScored ?? 0,
                runsAllowed: tr.runsAllowed ?? 0,
                runDifferential: tr.runDifferential ?? (tr.runsScored ?? 0) - (tr.runsAllowed ?? 0),
                clinch: tr.clinchIndicator ?? null,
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
        res.status(400).json({ message: 'Invalid query parameters.' });
        return;
    }

    const { season } = parsed.data;
    try {
        const data = await fetchFromMlb<MlbStandingsResponse>('/standings', {
            leagueId: '103,104',
            season,
            standingsTypes: 'regularSeason',
            hydrate: 'team',
        });

        const teams = normalizeStandings(data);
        res.json({ season, teams });
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch standings.';
        res.status(502).json({ message: msg });
    }
});
