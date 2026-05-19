import { StatGroup } from '../lib/types';

const SEASONS = ['2026', '2025', '2024', '2023'];

interface Props {
  season: string;
  onSeasonChange: (s: string) => void;
  group: StatGroup;
  onGroupChange: (g: StatGroup) => void;
}

export default function Header({ season, onSeasonChange, group, onGroupChange }: Props) {
  return (
    <header className="border-b border-surface-border bg-surface-800 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xl font-bold tracking-tight text-white">DiamondIQ</span>
          <span className="ml-3 text-xs text-gray-500 hidden sm:inline">
            MLB player trends, comparisons, and performance insights
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Season selector */}
          <select
            value={season}
            onChange={(e) => onSeasonChange(e.target.value)}
            className="bg-surface-700 border border-surface-border text-sm text-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-accent-blue"
          >
            {SEASONS.map((s) => (
              <option key={s} value={s}>{s} Season</option>
            ))}
          </select>

          {/* Hitting / Pitching toggle */}
          <div className="flex rounded overflow-hidden border border-surface-border text-sm">
            <button
              onClick={() => onGroupChange('hitting')}
              className={`px-3 py-1.5 transition-colors ${
                group === 'hitting'
                  ? 'bg-accent-blue text-white font-medium'
                  : 'bg-surface-700 text-gray-400 hover:text-gray-200'
              }`}
            >
              Hitting
            </button>
            <button
              onClick={() => onGroupChange('pitching')}
              className={`px-3 py-1.5 transition-colors ${
                group === 'pitching'
                  ? 'bg-accent-blue text-white font-medium'
                  : 'bg-surface-700 text-gray-400 hover:text-gray-200'
              }`}
            >
              Pitching
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
