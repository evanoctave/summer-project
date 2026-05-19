import { useState, useCallback } from 'react';
import { PlayerSearchResult, CompareResponse, StatGroup } from '../lib/types';
import * as api from '../lib/api';
import SearchBar from './SearchBar';
import LoadingState from './LoadingState';
import ErrorState from './ErrorState';
import { ArrowUpRight, Minus } from 'lucide-react';

interface Props {
  defaultPlayerA: PlayerSearchResult | null;
  season: string;
  group: StatGroup;
}

function AdvBadge({ side, adv }: { side: 'playerA' | 'playerB'; adv: string }) {
  if (adv === side) return <ArrowUpRight size={13} className="text-hot-DEFAULT flex-shrink-0" strokeWidth={2.5} />;
  if (adv === 'tied') return <Minus size={13} className="text-ink-muted flex-shrink-0" strokeWidth={2} />;
  return <span className="w-[13px]" />;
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
    <section className="mt-8" id="compare">
      <div className="card overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-border">
          <h2 className="text-base font-bold tracking-tight text-ink">Compare Players</h2>
          <p className="text-sm text-ink-muted mt-0.5">
            Select two players to compare their {season} {group} stats side-by-side.
          </p>
        </div>

        {/* Search row */}
        <div className="p-6 border-b border-border">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <div>
              <label className="stat-label block mb-2">Player A</label>
              <SearchBar
                onPlayerSelect={(p) => { setPlayerA(p); setResult(null); }}
                selectedPlayerId={playerA?.id}
                placeholder="Search player A…"
                compact
              />
              {playerA && (
                <p className="mt-1.5 text-xs text-accent font-medium truncate">{playerA.fullName}</p>
              )}
            </div>
            <div>
              <label className="stat-label block mb-2">Player B</label>
              <SearchBar
                onPlayerSelect={(p) => { setPlayerB(p); setResult(null); }}
                selectedPlayerId={playerB?.id}
                placeholder="Search player B…"
                compact
              />
              {playerB && (
                <p className="mt-1.5 text-xs text-accent font-medium truncate">{playerB.fullName}</p>
              )}
            </div>
          </div>
          <button
            onClick={handleCompare}
            disabled={!playerA || !playerB || isLoading}
            className="btn-primary"
          >
            {isLoading ? 'Comparing…' : 'Compare players'}
          </button>
        </div>

        {isLoading && <LoadingState message="Fetching comparison data…" />}
        {error && <div className="p-6"><ErrorState message={error} onRetry={handleCompare} /></div>}

        {result && !isLoading && (
          <>
            {/* Winner banner */}
            {result.winner ? (
              <div className="px-6 py-4 bg-hot-bg/60 border-b border-hot-DEFAULT/20">
                <p className="text-xs font-bold text-hot-DEFAULT uppercase tracking-widest mb-0.5">
                  {result.winner.category}
                </p>
                <p className="text-sm text-ink">{result.winner.reason}</p>
              </div>
            ) : (
              <div className="px-6 py-4 bg-canvas border-b border-border">
                <p className="text-sm text-ink-secondary">These players are evenly matched across the selected categories.</p>
              </div>
            )}

            {/* Comparison table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-canvas">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-ink">
                      {result.playerA.name}
                      {aWins > 0 && (
                        <span className={`ml-2 text-2xs font-bold ${aWins > bWins ? 'text-hot-DEFAULT' : 'text-ink-muted'}`}>
                          {aWins}W
                        </span>
                      )}
                    </th>
                    <th className="text-center px-4 py-3 stat-label">Stat</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-ink">
                      {result.playerB.name}
                      {bWins > 0 && (
                        <span className={`ml-2 text-2xs font-bold ${bWins > aWins ? 'text-hot-DEFAULT' : 'text-ink-muted'}`}>
                          {bWins}W
                        </span>
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.comparisonRows.map((row, i) => (
                    <tr key={i} className={`border-b border-border/50 hover:bg-canvas/50 transition-colors ${i % 2 === 0 ? '' : 'bg-canvas/30'}`}>
                      <td className={`px-6 py-3 text-sm font-mono ${row.advantage === 'playerA' ? 'font-bold text-ink' : 'text-ink-muted'}`}>
                        <div className="flex items-center gap-1.5">
                          <AdvBadge side="playerA" adv={row.advantage} />
                          {row.playerA}
                        </div>
                      </td>
                      <td className="stat-label text-center px-4 py-3">{row.label}</td>
                      <td className={`px-6 py-3 text-sm font-mono text-right ${row.advantage === 'playerB' ? 'font-bold text-ink' : 'text-ink-muted'}`}>
                        <div className="flex items-center justify-end gap-1.5">
                          {row.playerB}
                          <AdvBadge side="playerB" adv={row.advantage} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
