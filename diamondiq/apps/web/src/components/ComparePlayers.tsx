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

// Earliest season with a valid stats split in the MLB Stats API
// (confirmed via /api/v1/seasons/all — the National League's first year).
const MIN_SEASON = 1876;
const MAX_SEASON = new Date().getFullYear();

function AdvBadge({ side, adv }: { side: 'playerA' | 'playerB'; adv: string }) {
  if (adv === side) return <ArrowUpRight size={13} className="text-hot-DEFAULT flex-shrink-0" strokeWidth={2.5} />;
  if (adv === 'tied') return <Minus size={13} className="text-ink-muted flex-shrink-0" strokeWidth={2} />;
  return <span className="w-[13px]" />;
}

export default function ComparePlayers({ defaultPlayerA, season, group }: Props) {
  const [playerA, setPlayerA] = useState<PlayerSearchResult | null>(defaultPlayerA);
  const [playerB, setPlayerB] = useState<PlayerSearchResult | null>(null);
  const [mode, setMode] = useState<'season' | 'career'>('season');
  const [year, setYear] = useState(season);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const yearNum = Number(year);
  const yearValid = year.trim() !== '' && Number.isInteger(yearNum) && yearNum >= MIN_SEASON && yearNum <= MAX_SEASON;

  const handleCompare = useCallback(async () => {
    if (!playerA || !playerB) return;
    if (mode === 'season' && !yearValid) return;
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api.comparePlayers(
        playerA.id, playerB.id, group,
        mode === 'season' ? { mode: 'season', season: year } : { mode: 'career' }
      );
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setIsLoading(false);
    }
  }, [playerA, playerB, group, mode, year, yearValid]);

  const aWins = result?.comparisonRows.filter((r) => r.advantage === 'playerA').length ?? 0;
  const bWins = result?.comparisonRows.filter((r) => r.advantage === 'playerB').length ?? 0;

  const missingMessages = result
    ? [
        !result.playerA.hasData
          ? result.mode === 'season'
            ? `${result.playerA.name} did not play in ${result.season}.`
            : `${result.playerA.name} has no career ${group} stats.`
          : null,
        !result.playerB.hasData
          ? result.mode === 'season'
            ? `${result.playerB.name} did not play in ${result.season}.`
            : `${result.playerB.name} has no career ${group} stats.`
          : null,
      ].filter((m): m is string => m !== null)
    : [];

  return (
    <section className="mt-8" id="compare">
      <div className="card">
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
            </div>
            <div>
              <label className="stat-label block mb-2">Player B</label>
              <SearchBar
                onPlayerSelect={(p) => { setPlayerB(p); setResult(null); }}
                selectedPlayerId={playerB?.id}
                placeholder="Search player B…"
                compact
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-5">
            <div className="flex rounded-xl overflow-hidden border border-border text-xs font-semibold">
              <button
                onClick={() => setMode('season')}
                className={`px-3 py-1.5 transition-colors duration-150 ${mode === 'season' ? 'bg-accent text-white' : 'bg-white text-ink-secondary hover:bg-canvas'}`}
              >
                Season
              </button>
              <button
                onClick={() => setMode('career')}
                className={`px-3 py-1.5 transition-colors duration-150 ${mode === 'career' ? 'bg-accent text-white' : 'bg-white text-ink-secondary hover:bg-canvas'}`}
              >
                Career
              </button>
            </div>

            {mode === 'season' && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={MIN_SEASON}
                  max={MAX_SEASON}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  aria-label="Season year"
                  className={`input-base h-9 w-24 px-3 text-sm ${!yearValid ? 'border-cold-DEFAULT' : ''}`}
                />
                <span className="text-2xs text-ink-muted">{MIN_SEASON}–{MAX_SEASON}</span>
              </div>
            )}
          </div>

          <button
            onClick={handleCompare}
            disabled={!playerA || !playerB || isLoading || (mode === 'season' && !yearValid)}
            className="btn-primary"
          >
            {isLoading ? 'Comparing…' : 'Compare players'}
          </button>
        </div>

        {isLoading && <LoadingState message="Fetching comparison data…" />}
        {error && <div className="p-6"><ErrorState message={error} onRetry={handleCompare} /></div>}

        {result && !isLoading && missingMessages.length > 0 && (
          <div className="px-6 py-4 bg-cold-bg border-b border-cold-DEFAULT/20 rounded-b-2xl">
            {missingMessages.map((m) => (
              <p key={m} className="text-sm text-ink-secondary">{m}</p>
            ))}
          </div>
        )}

        {result && !isLoading && missingMessages.length === 0 && (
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
            <div className="overflow-x-auto overflow-y-hidden rounded-b-2xl">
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
                      {result.mode === 'career' && (
                        <p className="text-2xs font-normal text-ink-muted normal-case mt-0.5">
                          {result.playerA.seasonsPlayed} season{result.playerA.seasonsPlayed === 1 ? '' : 's'}
                        </p>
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
                      {result.mode === 'career' && (
                        <p className="text-2xs font-normal text-ink-muted normal-case mt-0.5">
                          {result.playerB.seasonsPlayed} season{result.playerB.seasonsPlayed === 1 ? '' : 's'}
                        </p>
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
