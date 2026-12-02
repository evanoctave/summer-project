import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { getTrending } from '../services/trendingService';

export const trendingRouter = Router();

// GET /api/trending?season=2026
trendingRouter.get('/', async (req: Request, res: Response) => {
  const schema = z.object({ season: z.string().default(new Date().getFullYear().toString()) });
  const query = schema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ message: 'Invalid query parameters.' });
    return;
  }
  const { season } = query.data;
  try {
    res.json(await getTrending(season));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to build trending list.';
    res.status(502).json({ message: msg });
  }
});
