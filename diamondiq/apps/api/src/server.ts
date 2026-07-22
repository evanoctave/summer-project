import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { healthRouter } from './routes/health';
import { playersRouter } from './routes/players';
import { compareRouter } from './routes/compare';
import { leadersRouter } from './routes/leaders';
import { standingsRouter } from './routes/standings';
import { rosterRouter } from './routes/roster';
import { scheduleRouter } from './routes/schedule';

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(cors());
app.use(express.json());

app.use('/health', healthRouter);
app.use('/api/players', playersRouter);
app.use('/api/leaders', leadersRouter);
app.use('/api/compare', compareRouter);
app.use('/api/standings', standingsRouter);
app.use('/api/teams/:teamId/roster', rosterRouter);
app.use('/api/schedule', scheduleRouter);

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Basevolytics API Error]', err.message);
  res.status(500).json({ message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Basevolytics API running at http://localhost:${PORT}`);
});
