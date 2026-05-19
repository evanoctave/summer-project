import { Router, Request, Response } from 'express';
import { z } from 'zod';
import * as playerService from '../services/playerService';
import * as analysisService from '../services/analysisService';
import { HittingStats, PitchingStats, HittingGameLog, PitchingGameLog } from '../types/player';

export const compareRouter = Router();

// GET /api/compare?playerA=660271&playerB=605141&season=2026&group=hitting
compareRouter.get('/', async (req: Request, res: Response) => {
  const schema = z.object({
    playerA: z.coerce.number().int().positive(),
    playerB: z.coerce.number().int().positive(),
    season: z.string().default(new Date().getFullYear().toString()),
    group: z.enum(['hitting', 'pitching']).default('hitting'),
  });

  const parsed = schema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: 'playerA and playerB must be valid player IDs.' });
    return;
  }

  const { playerA: idA, playerB: idB, season, group } = parsed.data;

  try {
    const [profileA, statsA, logsA, profileB, statsB, logsB] = await Promise.all([
      playerService.getPlayerProfile(idA),
      playerService.getPlayerStats(idA, season, group),
      playerService.getPlayerGameLogs(idA, season, group, 15),
      playerService.getPlayerProfile(idB),
      playerService.getPlayerStats(idB, season, group),
      playerService.getPlayerGameLogs(idB, season, group, 15),
    ]);

    const analysisA = group === 'hitting'
      ? analysisService.analyzeHitter(logsA.logs as HittingGameLog[], statsA.stats as HittingStats)
      : analysisService.analyzePitcher(logsA.logs as PitchingGameLog[], statsA.stats as PitchingStats);

    const analysisB = group === 'hitting'
      ? analysisService.analyzeHitter(logsB.logs as HittingGameLog[], statsB.stats as HittingStats)
      : analysisService.analyzePitcher(logsB.logs as PitchingGameLog[], statsB.stats as PitchingStats);

    const comparisonRows = group === 'hitting'
      ? analysisService.buildHittingComparisonRows(
          statsA.stats as HittingStats, analysisA.hotColdScore,
          statsB.stats as HittingStats, analysisB.hotColdScore
        )
      : analysisService.buildPitchingComparisonRows(
          statsA.stats as PitchingStats, analysisA.hotColdScore,
          statsB.stats as PitchingStats, analysisB.hotColdScore
        );

    const winner = analysisService.determineWinner(
      comparisonRows,
      profileA.fullName, idA,
      profileB.fullName, idB,
      analysisA.hotColdScore, analysisB.hotColdScore
    );

    const statsToRecord = (s: HittingStats | PitchingStats): Record<string, string | number> =>
      Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v as string | number]));

    res.json({
      season,
      group,
      playerA: {
        id: idA,
        name: profileA.fullName,
        stats: statsToRecord(statsA.stats),
        hotColdScore: analysisA.hotColdScore,
      },
      playerB: {
        id: idB,
        name: profileB.fullName,
        stats: statsToRecord(statsB.stats),
        hotColdScore: analysisB.hotColdScore,
      },
      winner,
      comparisonRows,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    res.status(502).json({ message: `Failed to compare players: ${msg}` });
  }
});
