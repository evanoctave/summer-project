import { useState, useCallback } from 'react';
import { PlayerSearchResult, CompareResponse, StatGroup } from '../lib/types';
import * as api from '../lib/api';
import SearchBar from './SearchBar';
import LoadingState from './LoadingState';
import ErrorState from './ErrorState';

interface Props {
  defaultPlayerA: PlayerSearchResult | null;
  season: string;
  group: StatGroup;
}

function AdvantageCell({ advantage, side }: { advantage: string; side: 'playerA' | 'playerB' }) {
  if (advantage === side) {
    return <span className="text-accent-green font-bold">WIN</span>;
  }
  if (advantage === 'tied') {
    return <span className="text-gray-500">TIE</span>;
  }
  return <span className="text-gray-600">—</span>;
}

export default function ComparePlayers({ defaultPlayerA, season, group }: Props) {
  const [playerA, setPlayerA] = useState<PlayerSearchResult | null>(defaultPlayerA);
  const [playerB, setPlayerB] = useState<PlayerSearchResult | null>(null);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = useCallback(async () => {
    if (!playerA || !playerB) return;
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api.comparePlayers(playerA.id, playerB.id, season, group);
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setIsLoading(false);
    }
  }, [playerA, playerB, season, group]);

  const aWins = result?.comparisonRows.filter((r) => r.advantage === 'playerA').length ?? 0;
  const bWins = result?.comparisonRows.filter((r) => r.advantage === 'playerB').length ?? 0;

  return (
    <div className="mt-8 rounded-lg border border-surface-border bg-surface-800 overflow-hidden">
      <div className="px-5 py-4 border-b border-surface-border">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Compare Players</h2>
        <p className="text-xs text-gray-500 mt-1">Select two players to compare their {season} {group} stats.</p>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1.5 font-medium uppercase tracking-wider">Player A</label>
            <SearchBar
              onPlayerSelect={(p) => { setPlayerA(p); setResult(null); }}
              selectedPlayerId={playerA?.id}
              placeholder="Search player A..."
              compact
            />
            {playerA && (
              <p className="mt-1.5 text-xs text-accent-blue truncate">{playerA.fullName} — {playerA.currentTeam?.name ?? 'N/A'}</p>
            )}
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1.5 font-medium uppercase tracking-wider">Player B</label>
            <SearchBar
              onPlayerSelect={(p) => { setPlayerB(p); setResult(null); }}
              selectedPlayerId={playerB?.id}
              placeholder="Search player B..."
              compact
            />
            {playerB && (
              <p className="mt-1.5 text-xs text-accent-blue truncate">{playerB.fullName} — {playerB.currentTeam?.name ?? 'N/A'}</p>
            )}
          </div>
        </div>

        <button
          onClick={handleCompare}
          disabled={!playerA || !playerB || isLoading}
          className="px-5 py-2 rounded-lg bg-accent-blue text-white text-sm font-medium hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? 'Comparing...' : 'Compare'}
        </button>
      </div>

      {isLoading && <LoadingState message="Fetching comparison data..." />}
      {error && <div className="px-5 pb-5"><ErrorState message={error} onRetry={handleCompare} /></div>}

      {result && !isLoading && (
        <div className="border-t border-surface-border">
          {/* Winner banner */}
          {result.winner && (
            <div className="px-5 py-3 bg-accent-green/5 border-b border-surface-border">
              <p className="text-xs text-accent-green font-semibold uppercase tracking-wider mb-0.5">
                {result.winner.category} — Edge
              </p>
              <p className="text-sm text-gray-300">{result.winner.reason}</p>
            </div>
          )}
          {!result.winner && (
            <div className="px-5 py-3 bg-surface-700 border-b border-surface-border">
              <p className="text-sm text-gray-400">These two players are evenly matched in the selected categories.</p>
            </div>
          )}

          {/* Comparison table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-border">
                  <th className="text-left px-5 py-3 text-xs text-gray-500 font-medium uppercase tracking-wider w-1/4">
                    {result.playerA.name}
                    <span className={`ml-2 text-xs font-bold ${aWins > bWins ? 'text-accent-green' : 'text-gray-600'}`}>
                      ({aWins} W)
                    </span>
                  </th>
                  <th className="text-center px-4 py-3 text-xs text-gray-500 font-medium uppercase tracking-wider">Stat</th>
                  <th className="text-right px-5 py-3 text-xs text-gray-500 font-medium uppercase tracking-wider w-1/4">
                    {result.playerB.name}
                    <span className={`ml-2 text-xs font-bold ${bWins > aWins ? 'text-accent-green' : 'text-gray-600'}`}>
                      ({bWins} W)
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.comparisonRows.map((row, i) => (
                  <tr
                    key={i}
                    className={`border-b border-surface-border/50 ${i % 2 === 0 ? '' : 'bg-surface-700/20'}`}
                  >
                    <td className={`px-5 py-3 font-mono text-sm ${row.advantage === 'playerA' ? 'text-white font-bold' : 'text-gray-500'}`}>
                      <div className="flex items-center gap-2">
                        <AdvantageCell advantage={row.advantage} side="playerA" />
                        {row.playerA}
                      </div>
                    </td>
                    <td className="text-center px-4 py-3 text-xs text-gray-500 font-medium uppercase tracking-wider">
                      {row.label}
                    </td>
                    <td className={`px-5 py-3 font-mono text-sm text-right ${row.advantage === 'playerB' ? 'text-white font-bold' : 'text-gray-500'}`}>
                      <div className="flex items-center justify-end gap-2">
                        {row.playerB}
                        <AdvantageCell advantage={row.advantage} side="playerB" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
