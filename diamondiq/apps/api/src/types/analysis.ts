export interface HittingMetrics {
  recentAvg: number;
  recentOps: number;
  homeRuns: number;
  rbi: number;
  strikeoutRateEstimate: number;
  walkRateEstimate: number;
}

export interface PitchingMetrics {
  recentEra: number;
  recentWhip: number;
  strikeOuts: number;
  baseOnBalls: number;
  inningsPitched: number;
  earnedRuns: number;
}

export type PerformanceStatus = 'Hot' | 'Warm' | 'Neutral' | 'Cold' | 'Ice Cold';

export interface ChartDataPoint {
  date: string;
  hits?: number;
  homeRuns?: number;
  rbi?: number;
  strikeOuts?: number;
  earnedRuns?: number;
  inningsPitched?: number;
}

export interface PlayerAnalysis {
  playerId: number;
  season: string;
  group: 'hitting' | 'pitching';
  hotColdScore: number;
  status: PerformanceStatus;
  summary: string;
  metrics: HittingMetrics | PitchingMetrics;
  strengths: string[];
  concerns: string[];
  chartData: ChartDataPoint[];
}

export interface ComparisonRow {
  label: string;
  playerA: string | number;
  playerB: string | number;
  advantage: 'playerA' | 'playerB' | 'tied';
}

export interface ComparePlayerSlot {
  id: number;
  name: string;
  stats: Record<string, string | number>;
  hotColdScore: number;
}

export interface CompareResponse {
  season: string;
  group: 'hitting' | 'pitching';
  playerA: ComparePlayerSlot;
  playerB: ComparePlayerSlot;
  winner: {
    category: string;
    playerId: number;
    reason: string;
  } | null;
  comparisonRows: ComparisonRow[];
}
