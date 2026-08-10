import { Router, Request, Response } from 'express';
import { z } from 'zod';
import * as playerService from '../services/playerService';
import * as analysisService from '../services/analysisService';
import { HittingStats, PitchingStats, HittingGameLog, PitchingGameLog } from '../types/player';

export const compareRouter = Router();

const statsToRecord = (s: HittingStats | PitchingStats): Record<string, string | number> =>
  Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v as string | number]));

// GET /api/compare?playerA=660271&playerB=605141&group=hitting&mode=season&season=2026
// GET /api/compare?playerA=660271&playerB=605141&group=hitting&mode=career
compareRouter.get('/', async (req: Request, res: Response) => {
  const schema = z.object({
    playerA: z.coerce.number().int().positive(),
    playerB: z.coerce.number().int().positive(),
    group: z.enum(['hitting', 'pitching']).default('hitting'),
    mode: z.enum(['season', 'career']).default('season'),
    season: z.string().optional(),
  });

  const parsed = schema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: 'playerA and playerB must be valid player IDs.' });
    return;
  }

  const { playerA: idA, playerB: idB, group, mode } = parsed.data;

  try {
    const [profileA, profileB] = await Promise.all([
      playerService.getPlayerProfile(idA),
      playerService.getPlayerProfile(idB),
    ]);

    if (mode === 'career') {
      const [careerA, careerB] = await Promise.all([
        playerService.getPlayerCareerStats(idA, group),
        playerService.getPlayerCareerStats(idB, group),
      ]);

      const comparisonRows = group === 'hitting'
        ? analysisService.buildHittingComparisonRows(
            careerA.stats as HittingStats, undefined,
            careerB.stats as HittingStats, undefined
          )
        : analysisService.buildPitchingComparisonRows(
            careerA.stats as PitchingStats, undefined,
            careerB.stats as PitchingStats, undefined
          );

      const winner = careerA.hasData && careerB.hasData
        ? analysisService.determineCareerWinner(comparisonRows, profileA.fullName, idA, profileB.fullName, idB)
        : null;

      res.json({
        mode: 'career',
        group,
        playerA: {
          id: idA, name: profileA.fullName, hasData: careerA.hasData,
          seasonsPlayed: careerA.seasonsPlayed, firstSeason: careerA.firstSeason, lastSeason: careerA.lastSeason,
          stats: careerA.hasData ? statsToRecord(careerA.stats) : null,
        },
        playerB: {
          id: idB, name: profileB.fullName, hasData: careerB.hasData,
          seasonsPlayed: careerB.seasonsPlayed, firstSeason: careerB.firstSeason, lastSeason: careerB.lastSeason,
          stats: careerB.hasData ? statsToRecord(careerB.stats) : null,
        },
        winner,
        comparisonRows: careerA.hasData && careerB.hasData ? comparisonRows : [],
      });
      return;
    }

    const season = parsed.data.season ?? new Date().getFullYear().toString();
    const [statsA, statsB] = await Promise.all([
      playerService.getPlayerStats(idA, season, group),
      playerService.getPlayerStats(idB, season, group),
    ]);

    if (!statsA.hasData || !statsB.hasData) {
      res.json({
        mode: 'season',
        season,
        group,
        playerA: { id: idA, name: profileA.fullName, hasData: statsA.hasData, stats: null, hotColdScore: null },
        playerB: { id: idB, name: profileB.fullName, hasData: statsB.hasData, stats: null, hotColdScore: null },
        winner: null,
        comparisonRows: [],
      });
      return;
    }

    const [logsA, logsB] = await Promise.all([
      playerService.getPlayerGameLogs(idA, season, group, 15),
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

    res.json({
      mode: 'season',
      season,
      group,
      playerA: {
        id: idA, name: profileA.fullName, hasData: true,
        stats: statsToRecord(statsA.stats), hotColdScore: analysisA.hotColdScore,
      },
      playerB: {
        id: idB, name: profileB.fullName, hasData: true,
        stats: statsToRecord(statsB.stats), hotColdScore: analysisB.hotColdScore,
      },
      winner,
      comparisonRows,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    res.status(502).json({ message: `Failed to compare players: ${msg}` });
  }
});
