import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Minus, Trophy } from 'lucide-react';
import type { PlayerSearchResult, CompareResponse, StatGroup } from '../lib/types';
import * as api from '../lib/api';
import SearchBar from './SearchBar';
import LoadingState from './LoadingState';
import ErrorState from './ErrorState';
import Segmented from './Segmented';
import Headshot from './Headshot';
import ScoreRing from './ScoreRing';
import { getHotColdStatusClient, resolveStatGroup } from '../lib/playerType';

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
  const [params, setParams] = useSearchParams();
  const [playerA, setPlayerA] = useState<PlayerSearchResult | null>(defaultPlayerA);
  const [playerB, setPlayerB] = useState<PlayerSearchResult | null>(null);
  const [mode, setMode] = useState<'season' | 'career'>((params.get('mode') as 'season' | 'career') || 'season');
  const [year, setYear] = useState(params.get('season') ?? season);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Two pitchers get a pitching comparison whatever the header toggle says;
  // two hitters get hitting. Only a mixed pair (or two-way players) follow it.
  const effectiveGroup: StatGroup = (() => {
    if (!playerA || !playerB) return group;
    const a = resolveStatGroup(playerA.primaryPosition?.abbreviation, group);
    const b = resolveStatGroup(playerB.primaryPosition?.abbreviation, group);
    return a === b ? a : group;
  })();

  const yearNum = Number(year);
  const yearValid = year.trim() !== '' && Number.isInteger(yearNum) && yearNum >= MIN_SEASON && yearNum <= MAX_SEASON;

  // Shareable: /compare?a=ID&b=ID&mode=season&season=2026
  useEffect(() => {
    const a = Number(params.get('a'));
    const b = Number(params.get('b'));
    if (!playerA && a) {
      api.getPlayerProfile(a).then((p) => setPlayerA({ id: p.id, fullName: p.fullName, firstName: p.firstName, lastName: p.lastName, currentTeam: p.currentTeam, primaryPosition: p.primaryPosition ? { code: '', ...p.primaryPosition } : undefined })).catch(() => {});
    }
    if (!playerB && b) {
      api.getPlayerProfile(b).then((p) => setPlayerB({ id: p.id, fullName: p.fullName, firstName: p.firstName, lastName: p.lastName, currentTeam: p.currentTeam, primaryPosition: p.primaryPosition ? { code: '', ...p.primaryPosition } : undefined })).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCompare = useCallback(async () => {
    if (!playerA || !playerB) return;
    if (mode === 'season' && !yearValid) return;
    setIsLoading(true);
    setError(null);
    setResult(null);
    setParams((p) => {
      p.set('a', String(playerA.id)); p.set('b', String(playerB.id)); p.set('mode', mode);
      if (mode === 'season') p.set('season', year); else p.delete('season');
      return p;
    }, { replace: true });
    try {
      const data = await api.comparePlayers(
        playerA.id, playerB.id, effectiveGroup,
        mode === 'season' ? { mode: 'season', season: year } : { mode: 'career' }
      );
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setIsLoading(false);
    }
  }, [playerA, playerB, effectiveGroup, mode, year, yearValid, setParams]);

  // Auto-run when both players arrive via the URL.
  useEffect(() => {
    if (playerA && playerB && !result && !isLoading && params.get('a') && params.get('b')) {
      handleCompare();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerA, playerB]);

  const aWins = result?.comparisonRows.filter((r) => r.advantage === 'playerA').length ?? 0;
  const bWins = result?.comparisonRows.filter((r) => r.advantage === 'playerB').length ?? 0;

  const missingMessages = result
    ? [
        !result.playerA.hasData
          ? result.mode === 'season'
            ? `${result.playerA.name} did not play in ${result.season}.`
            : `${result.playerA.name} has no career ${result.group} stats.`
          : null,
        !result.playerB.hasData
          ? result.mode === 'season'
            ? `${result.playerB.name} did not play in ${result.season}.`
            : `${result.playerB.name} has no career ${result.group} stats.`
          : null,
      ].filter((m): m is string => m !== null)
    : [];

  const PlayerHead = ({ p, wins, other, score, align }: { p: CompareResponse['playerA']; wins: number; other: number; score?: number | null; align: 'left' | 'right' }) => (
    <div className={`flex items-center gap-3 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
      <Headshot id={p.id} name={p.name} sizeClass="w-12 h-12" className="bg-canvas-raised ring-2 ring-white shadow-card" fallback={<span className="text-xs font-bold text-ink-muted">{p.name.slice(0, 2)}</span>} />
      <div className="min-w-0">
        <Link to={`/player/${p.id}`} className="font-display text-lg sm:text-xl font-extrabold uppercase text-ink leading-none hover:text-accent transition-colors block truncate">{p.name}</Link>
        <p className="text-2xs text-ink-muted mt-1">
          {result?.mode === 'career' ? `${p.seasonsPlayed} season${p.seasonsPlayed === 1 ? '' : 's'} · ${p.firstSeason}–${p.lastSeason}` : `${result?.season} season`}
          {wins > 0 && <span className={`ml-2 font-bold ${wins > other ? 'text-hot-text' : 'text-ink-muted'}`}>{wins} {wins === 1 ? 'win' : 'wins'}</span>}
        </p>
      </div>
      {typeof score === 'number' && (
        <ScoreRing score={score} status={getHotColdStatusClient(score)} size={52} showLabel={false} />
      )}
    </div>
  );

  return (
    <section className="mt-8" id="compare">
      <div className="card">
        {/* Search row */}
        <div className="p-6 border-b border-border">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-4 mb-5 items-end">
            <div>
              <label className="stat-label block mb-2">Player A</label>
              <SearchBar
                onPlayerSelect={(p) => { setPlayerA(p); setResult(null); }}
                selectedPlayerId={playerA?.id}
                initialQuery={playerA?.fullName}
                placeholder="Search player A…"
                compact
              />
            </div>
            <span className="hidden sm:block font-display text-2xl font-extrabold text-ink-muted pb-1.5">VS</span>
            <div>
              <label className="stat-label block mb-2">Player B</label>
              <SearchBar
                onPlayerSelect={(p) => { setPlayerB(p); setResult(null); }}
                selectedPlayerId={playerB?.id}
                initialQuery={playerB?.fullName}
                placeholder="Search player B…"
                compact
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              options={[{ value: 'season', label: 'Season' }, { value: 'career', label: 'Career' }]}
              value={mode}
              onChange={setMode}
              ariaLabel="Comparison mode"
            />

            {mode === 'season' && (
              <div className="flex items-center gap-2 animate-fade">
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

            {playerA && playerB && (
              <span className="text-2xs font-semibold uppercase tracking-widest text-ink-muted">
                {effectiveGroup} comparison
              </span>
            )}
            <button
              onClick={handleCompare}
              disabled={!playerA || !playerB || isLoading || (mode === 'season' && !yearValid)}
              className="btn-primary ml-auto"
            >
              {isLoading ? 'Comparing…' : 'Compare players'}
            </button>
          </div>
        </div>

        {isLoading && <LoadingState message="Fetching comparison data…" />}
        {error && <div className="p-6"><ErrorState message={error} onRetry={handleCompare} /></div>}

        {result && !isLoading && missingMessages.length > 0 && (
          <div className="px-6 py-4 bg-cold-bg border-b border-cold-DEFAULT/20 rounded-b-2xl animate-rise">
            {missingMessages.map((m) => (
              <p key={m} className="text-sm text-ink-secondary">{m}</p>
            ))}
          </div>
        )}

        {result && !isLoading && missingMessages.length === 0 && (
          <div className="animate-rise">
            {/* Heads */}
            <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-border">
              <PlayerHead p={result.playerA} wins={aWins} other={bWins} score={result.playerA.hotColdScore} align="left" />
              <PlayerHead p={result.playerB} wins={bWins} other={aWins} score={result.playerB.hotColdScore} align="right" />
            </div>

            {/* Winner banner */}
            {result.winner ? (
              <div className="px-6 py-4 bg-hot-bg/60 border-b border-hot-DEFAULT/20 flex items-start gap-3">
                <Trophy size={16} className="text-hot-DEFAULT mt-0.5 flex-shrink-0" strokeWidth={2.2} />
                <div>
                  <p className="text-xs font-bold text-hot-DEFAULT uppercase tracking-widest mb-0.5">
                    {result.winner.category}
                  </p>
                  <p className="text-sm text-ink">{result.winner.reason}</p>
                </div>
              </div>
            ) : (
              <div className="px-6 py-4 bg-canvas border-b border-border">
                <p className="text-sm text-ink-secondary">These players are evenly matched across the selected categories.</p>
              </div>
            )}

            {/* Comparison table */}
            <div className="overflow-x-auto overflow-y-hidden rounded-b-2xl">
              <table className="w-full stagger-rows">
                <thead>
                  <tr className="border-b border-border bg-canvas">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-ink">{result.playerA.name}</th>
                    <th className="text-center px-4 py-3 stat-label">Stat</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-ink">{result.playerB.name}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.comparisonRows.map((row, i) => (
                    <tr key={row.label} className={`border-b border-border/50 hover:bg-canvas/50 transition-colors ${i % 2 === 0 ? '' : 'bg-canvas/30'}`} style={{ ['--i' as string]: i }}>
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
          </div>
        )}
      </div>
    </section>
  );
}
