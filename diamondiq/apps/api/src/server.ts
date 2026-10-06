import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { healthRouter } from './routes/health';
import { playersRouter } from './routes/players';
import { compareRouter } from './routes/compare';
import { leadersRouter } from './routes/leaders';
import { standingsRouter } from './routes/standings';
import { teamsRouter } from './routes/teams';
import { scheduleRouter } from './routes/schedule';
import { trendingRouter } from './routes/trending';
import { startTrendingRefresh } from './services/trendingService';

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(cors());
app.use(express.json());

app.use('/health', healthRouter);
app.use('/api/players', playersRouter);
app.use('/api/leaders', leadersRouter);
app.use('/api/compare', compareRouter);
app.use('/api/standings', standingsRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/schedule', scheduleRouter);
app.use('/api/trending', trendingRouter);

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ message: 'Unknown API route.' });
});

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Basevolytics API Error]', err.message);
  res.status(500).json({ message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Basevolytics API running at http://localhost:${PORT}`);
  if (process.env.TRENDING_WARMUP !== 'off') {
    startTrendingRefresh(new Date().getFullYear().toString());
  }
});
