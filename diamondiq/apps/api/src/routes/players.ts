import { Router, Request, Response } from 'express';
import { z } from 'zod';
import * as playerService from '../services/playerService';
import * as analysisService from '../services/analysisService';
import { HittingStats, PitchingStats, HittingGameLog, PitchingGameLog } from '../types/player';

export const playersRouter = Router();

const currentYear = () => new Date().getFullYear().toString();

function parseId(req: Request, res: Response): number | null {
  const playerId = parseInt(req.params.playerId, 10);
  if (isNaN(playerId)) {
    res.status(400).json({ message: 'Invalid player ID.' });
    return null;
  }
  return playerId;
}

// GET /api/players/search?q=
playersRouter.get('/search', async (req: Request, res: Response) => {
  const schema = z.object({ q: z.string().min(2) });
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: 'Query param "q" is required and must be at least 2 characters.' });
    return;
  }

  try {
    const results = await playerService.searchPlayers(parsed.data.q);
    res.json({ query: parsed.data.q, results });
  } catch {
    res.status(502).json({ message: 'Failed to search players. Please try again.' });
  }
});

// GET /api/players/:playerId/profile
playersRouter.get('/:playerId/profile', async (req: Request, res: Response) => {
  const playerId = parseId(req, res);
  if (playerId === null) return;

  try {
    const profile = await playerService.getPlayerProfile(playerId);
    res.json(profile);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to load player profile.';
    if (msg.includes('not found') || msg.includes('404')) {
      res.status(404).json({ message: `Player ${playerId} not found.` });
    } else {
      res.status(502).json({ message: 'Failed to fetch player profile from MLB API.' });
    }
  }
});

// GET /api/players/:playerId/stats?season=2026&group=hitting
playersRouter.get('/:playerId/stats', async (req: Request, res: Response) => {
  const playerId = parseId(req, res);
  if (playerId === null) return;

  const schema = z.object({
    season: z.string().default(currentYear()),
    group: z.enum(['hitting', 'pitching']).default('hitting'),
  });
  const { season, group } = schema.parse(req.query);

  try {
    const stats = await playerService.getPlayerStats(playerId, season, group);
    res.json(stats);
  } catch {
    res.status(502).json({ message: 'Failed to fetch player stats from MLB API.' });
  }
});

// GET /api/players/:playerId/career?group=hitting
playersRouter.get('/:playerId/career', async (req: Request, res: Response) => {
  const playerId = parseId(req, res);
  if (playerId === null) return;

  const schema = z.object({ group: z.enum(['hitting', 'pitching']).default('hitting') });
  const { group } = schema.parse(req.query);

  try {
    const career = await playerService.getPlayerCareer(playerId, group);
    res.json(career);
  } catch {
    res.status(502).json({ message: 'Failed to fetch career stats from MLB API.' });
  }
});

// GET /api/players/:playerId/splits?season=2026&group=hitting
playersRouter.get('/:playerId/splits', async (req: Request, res: Response) => {
  const playerId = parseId(req, res);
  if (playerId === null) return;

  const schema = z.object({
    season: z.string().default(currentYear()),
    group: z.enum(['hitting', 'pitching']).default('hitting'),
  });
  const { season, group } = schema.parse(req.query);

  try {
    const splits = await playerService.getPlayerSplits(playerId, season, group);
    res.json(splits);
  } catch {
    res.status(502).json({ message: 'Failed to fetch splits from MLB API.' });
  }
});

// GET /api/players/:playerId/gamelogs?season=2026&group=hitting&limit=15
playersRouter.get('/:playerId/gamelogs', async (req: Request, res: Response) => {
  const playerId = parseId(req, res);
  if (playerId === null) return;

  const schema = z.object({
    season: z.string().default(currentYear()),
    group: z.enum(['hitting', 'pitching']).default('hitting'),
    limit: z.coerce.number().min(1).max(200).default(15),
  });
  const { season, group, limit } = schema.parse(req.query);

  try {
    const logs = await playerService.getPlayerGameLogs(playerId, season, group, limit);
    res.json(logs);
  } catch {
    res.status(502).json({ message: 'Failed to fetch game logs from MLB API.' });
  }
});

// GET /api/players/:playerId/analysis?season=2026&group=hitting&limit=15
playersRouter.get('/:playerId/analysis', async (req: Request, res: Response) => {
  const playerId = parseId(req, res);
  if (playerId === null) return;

  const schema = z.object({
    season: z.string().default(currentYear()),
    group: z.enum(['hitting', 'pitching']).default('hitting'),
    limit: z.coerce.number().min(3).max(50).default(15),
  });
  const { season, group, limit } = schema.parse(req.query);

  try {
    const [statsResult, logsResult] = await Promise.all([
      playerService.getPlayerStats(playerId, season, group),
      playerService.getPlayerGameLogs(playerId, season, group, limit),
    ]);

    const result = group === 'hitting'
      ? analysisService.analyzeHitter(
          logsResult.logs as HittingGameLog[],
          statsResult.stats as HittingStats,
          limit
        )
      : analysisService.analyzePitcher(
          logsResult.logs as PitchingGameLog[],
          statsResult.stats as PitchingStats,
          limit
        );

    res.json({ playerId, season, group, hasData: statsResult.hasData, ...result });
  } catch {
    res.status(502).json({ message: 'Failed to generate player analysis.' });
  }
});
