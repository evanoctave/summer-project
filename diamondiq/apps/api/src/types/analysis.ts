export interface HittingMetrics {
  /** Games in the sample (0 means season stats were used as a fallback). */
  games: number;
  recentAvg: number;
  recentObp: number;
  recentSlg: number;
  recentOps: number;
  homeRuns: number;
  rbi: number;
  hits: number;
  atBats: number;
  strikeoutRateEstimate: number;
  walkRateEstimate: number;
}

export type PitcherRole = 'starter' | 'reliever';

export interface PitchingMetrics {
  games: number;
  role: PitcherRole;
  recentEra: number;
  recentWhip: number;
  strikeOuts: number;
  baseOnBalls: number;
  hits: number;
  inningsPitched: number;
  earnedRuns: number;
  kPer9: number;
  bbPer9: number;
  /** Innings per appearance in the sample. */
  ipPerOuting: number;
  /** Share of appearances with zero earned runs; null without game logs. */
  cleanOutingRate: number | null;
}

export type PerformanceStatus = 'Hot' | 'Warm' | 'Neutral' | 'Cold' | 'Ice Cold';

export type TrendDirection = 'heating' | 'cooling' | 'steady';

export interface ScoreComponent {
  key: string;
  label: string;
  /** Raw metric value. */
  value: number;
  /** Formatted for display, e.g. ".312" or "9.4". */
  display: string;
  /** Signed points added to the base of 50. */
  contribution: number;
  /** Largest absolute contribution this component can make. */
  max: number;
  /** Which way is good. */
  direction: 'higher' | 'lower';
  /** League-average anchor shown as the 0 mark. */
  average: number;
  averageDisplay: string;
}

export interface ScoreTrend {
  last5: number | null;
  last10: number | null;
  last15: number | null;
  direction: TrendDirection;
}

export interface SeasonDelta {
  /** Which stat the delta is on ("OPS" for hitters, "ERA" for pitchers). */
  label: string;
  recent: number;
  season: number;
  delta: number;
  direction: 'higher' | 'lower';
}

export interface ChartDataPoint {
  date: string;
  opponent?: string;
  hits?: number;
  homeRuns?: number;
  rbi?: number;
  totalBases?: number;
  strikeOuts?: number;
  earnedRuns?: number;
  inningsPitched?: number;
  baseOnBalls?: number;
  /** Rolling score across the window ending at this game. */
  rollingScore?: number;
}

export interface PlayerAnalysis {
  playerId: number;
  season: string;
  group: 'hitting' | 'pitching';
  sampleSize: number;
  hotColdScore: number;
  status: PerformanceStatus;
  summary: string;
  metrics: HittingMetrics | PitchingMetrics;
  components: ScoreComponent[];
  trend: ScoreTrend;
  seasonDelta: SeasonDelta | null;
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
