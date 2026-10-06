import { Router, Request, Response } from 'express';
import { z } from 'zod';
import * as playerService from '../services/playerService';
import * as analysisService from '../services/analysisService';
import { HittingStats, PitchingStats, HittingGameLog, PitchingGameLog } from '../types/player';

export const compareRouter = Router();

const statsToRecord = (s: HittingStats | PitchingStats): Record<string, string | number> =>
  Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v as string | number]));

const buildRows = (
  group: 'hitting' | 'pitching',
  a: HittingStats | PitchingStats, scoreA: number | undefined,
  b: HittingStats | PitchingStats, scoreB: number | undefined
) => group === 'hitting'
  ? analysisService.buildHittingComparisonRows(a as HittingStats, scoreA, b as HittingStats, scoreB)
  : analysisService.buildPitchingComparisonRows(a as PitchingStats, scoreA, b as PitchingStats, scoreB);

// GET /api/compare?playerA=&playerB=&group=hitting&mode=season&season=2026
// GET /api/compare?playerA=&playerB=&group=hitting&mode=career
// GET /api/compare?playerA=&playerB=&group=hitting&mode=range&from=2019&to=2024
compareRouter.get('/', async (req: Request, res: Response) => {
  const schema = z.object({
    playerA: z.coerce.number().int().positive(),
    playerB: z.coerce.number().int().positive(),
    group: z.enum(['hitting', 'pitching']).default('hitting'),
    mode: z.enum(['season', 'career', 'range']).default('season'),
    season: z.string().optional(),
    from: z.string().regex(/^\d{4}$/).optional(),
    to: z.string().regex(/^\d{4}$/).optional(),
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

      const comparisonRows = buildRows(group, careerA.stats, undefined, careerB.stats, undefined);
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

    if (mode === 'range') {
      const { from, to } = parsed.data;
      if (!from || !to) {
        res.status(400).json({ message: 'from and to (YYYY) are required for a range comparison.' });
        return;
      }
      const [rangeA, rangeB] = await Promise.all([
        playerService.getPlayerRangeStats(idA, group, from, to),
        playerService.getPlayerRangeStats(idB, group, from, to),
      ]);

      const comparisonRows = buildRows(group, rangeA.stats, undefined, rangeB.stats, undefined);
      const winner = rangeA.hasData && rangeB.hasData
        ? analysisService.determineRangeWinner(comparisonRows, profileA.fullName, idA, profileB.fullName, idB, rangeA.from, rangeA.to)
        : null;

      const slot = (id: number, name: string, r: typeof rangeA) => ({
        id, name, hasData: r.hasData,
        seasonsPlayed: r.seasonsIncluded.length,
        seasonsIncluded: r.seasonsIncluded,
        firstSeason: r.firstSeason, lastSeason: r.lastSeason,
        stats: r.hasData ? statsToRecord(r.stats) : null,
      });

      res.json({
        mode: 'range',
        from: rangeA.from,
        to: rangeA.to,
        group,
        playerA: slot(idA, profileA.fullName, rangeA),
        playerB: slot(idB, profileB.fullName, rangeB),
        winner,
        comparisonRows: rangeA.hasData && rangeB.hasData ? comparisonRows : [],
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

    const comparisonRows = buildRows(group, statsA.stats, analysisA.hotColdScore, statsB.stats, analysisB.hotColdScore);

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
