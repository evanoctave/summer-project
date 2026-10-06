import { useState, useCallback, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowUpRight, Minus, Trophy } from 'lucide-react';
import type { PlayerSearchResult, CompareResponse, StatGroup, PlayerSpan } from '../lib/types';
import * as api from '../lib/api';
import SearchBar from './SearchBar';
import LoadingState from './LoadingState';
import ErrorState from './ErrorState';
import Segmented from './Segmented';
import Headshot from './Headshot';
import ScoreRing from './ScoreRing';
import { getHotColdStatusClient, resolveStatGroup } from '../lib/playerType';
import { teamColor } from '../lib/teamColors';

interface Props {
  defaultPlayerA: PlayerSearchResult | null;
  season: string;
  group: StatGroup;
}

type Mode = 'season' | 'range' | 'career';

// Earliest season with a valid stats split in the MLB Stats API
// (confirmed via /api/v1/seasons/all — the National League's first year).
const MIN_SEASON = 1876;
const MAX_SEASON = new Date().getFullYear();

function AdvBadge({ side, adv }: { side: 'playerA' | 'playerB'; adv: string }) {
  if (adv === side) return <ArrowUpRight size={13} className="text-hot-DEFAULT flex-shrink-0" strokeWidth={2.5} />;
  if (adv === 'tied') return <Minus size={13} className="text-ink-muted flex-shrink-0" strokeWidth={2} />;
  return <span className="w-[13px]" />;
}

function toSearchResult(p: Awaited<ReturnType<typeof api.getPlayerProfile>>): PlayerSearchResult {
  return {
    id: p.id, fullName: p.fullName, firstName: p.firstName, lastName: p.lastName,
    currentTeam: p.currentTeam,
    primaryPosition: p.primaryPosition ? { code: '', ...p.primaryPosition } : undefined,
  };
}

/**
 * Two-thumb year picker drawn over a timeline of both careers, so the user
 * sees exactly which seasons each player contributes to the window.
 */
function RangePicker({
  spanA, spanB, nameA, nameB, colorA, colorB, from, to, onChange,
}: {
  spanA: PlayerSpan; spanB: PlayerSpan; nameA: string; nameB: string; colorA: string; colorB: string;
  from: number; to: number; onChange: (from: number, to: number) => void;
}) {
  const aFirst = Number(spanA.firstSeason), aLast = Number(spanA.lastSeason);
  const bFirst = Number(spanB.firstSeason), bLast = Number(spanB.lastSeason);
  const min = Math.min(aFirst, bFirst);
  const max = Math.max(aLast, bLast);
  const span = Math.max(1, max - min);
  const pct = (y: number) => ((y - min) / span) * 100;
  const overlapFrom = Math.max(aFirst, bFirst);
  const overlapTo = Math.min(aLast, bLast);
  const hasOverlap = overlapFrom <= overlapTo;
  const years = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  const setFrom = (v: number) => onChange(Math.min(v, to), to);
  const setTo = (v: number) => onChange(from, Math.max(v, from));

  const Bar = ({ first, last, color, label, spanInfo }: { first: number; last: number; color: string; label: string; spanInfo: PlayerSpan }) => {
    const inWindow = spanInfo.seasons.filter((s) => Number(s) >= from && Number(s) <= to).length;
    return (
      <div className="grid grid-cols-[110px_1fr_70px] sm:grid-cols-[150px_1fr_90px] items-center gap-3 text-xs">
        <span className="truncate font-semibold text-ink">{label}</span>
        <div className="relative h-3 rounded-full bg-canvas-raised">
          <span
            className="absolute top-0 bottom-0 rounded-full opacity-30"
            style={{ left: `${pct(first)}%`, width: `${Math.max(1.5, pct(last) - pct(first))}%`, backgroundColor: color }}
          />
          {/* seasons with data, as ticks — gaps show injuries / missed years */}
          {spanInfo.seasons.map((s) => {
            const y = Number(s);
            const active = y >= from && y <= to;
            return (
              <span
                key={s}
                className="absolute top-0 bottom-0 transition-opacity duration-300"
                style={{ left: `${pct(y)}%`, width: `${Math.max(1.5, 100 / span)}%`, backgroundColor: color, opacity: active ? 1 : 0.25, borderRadius: 2 }}
                title={s}
              />
            );
          })}
        </div>
        <span className="text-ink-muted tabular-nums text-right">{inWindow} season{inWindow === 1 ? '' : 's'}</span>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-border bg-canvas/60 p-4 flex flex-col gap-3 animate-rise">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-2xs uppercase tracking-widest text-ink-muted font-semibold">
          Seasons <span className="text-ink font-bold">{from}</span> – <span className="text-ink font-bold">{to}</span>
          <span className="ml-2 font-normal normal-case tracking-normal">({to - from + 1}-year window)</span>
        </p>
        <div className="flex gap-1.5 flex-wrap">
          {hasOverlap && <button className="pill text-2xs py-1 px-2.5" onClick={() => onChange(overlapFrom, overlapTo)}>Overlap</button>}
          <button className="pill text-2xs py-1 px-2.5" onClick={() => onChange(aFirst, aLast)}>{nameA.split(' ').pop()}'s career</button>
          <button className="pill text-2xs py-1 px-2.5" onClick={() => onChange(bFirst, bLast)}>{nameB.split(' ').pop()}'s career</button>
          <button className="pill text-2xs py-1 px-2.5" onClick={() => onChange(min, max)}>Everything</button>
        </div>
      </div>

      <Bar first={aFirst} last={aLast} color={colorA} label={nameA} spanInfo={spanA} />
      <Bar first={bFirst} last={bLast} color={colorB} label={nameB} spanInfo={spanB} />

      {/* Window + handles */}
      <div className="grid grid-cols-[110px_1fr_70px] sm:grid-cols-[150px_1fr_90px] items-center gap-3">
        <span className="text-2xs text-ink-muted tabular-nums">{min}</span>
        <div className="relative h-8">
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-border" />
          <div
            className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-accent transition-[left,width] duration-200"
            style={{ left: `${pct(from)}%`, width: `${pct(to) - pct(from)}%` }}
          />
          <input
            type="range" min={min} max={max} value={from} step={1}
            onChange={(e) => setFrom(Number(e.target.value))}
            aria-label="From season"
            className="range-thumb absolute inset-0 w-full"
          />
          <input
            type="range" min={min} max={max} value={to} step={1}
            onChange={(e) => setTo(Number(e.target.value))}
            aria-label="To season"
            className="range-thumb absolute inset-0 w-full"
          />
        </div>
        <span className="text-2xs text-ink-muted tabular-nums text-right">{max}</span>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <label className="text-ink-muted">From</label>
        <select value={from} onChange={(e) => setFrom(Number(e.target.value))} className="input-base h-8 w-24 px-2 text-xs rounded-lg" aria-label="From season">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <label className="text-ink-muted">to</label>
        <select value={to} onChange={(e) => setTo(Number(e.target.value))} className="input-base h-8 w-24 px-2 text-xs rounded-lg" aria-label="To season">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
    </div>
  );
}

export default function ComparePlayers({ defaultPlayerA, season, group }: Props) {
  const [params, setParams] = useSearchParams();
  const [playerA, setPlayerA] = useState<PlayerSearchResult | null>(defaultPlayerA);
  const [playerB, setPlayerB] = useState<PlayerSearchResult | null>(null);
  const initialMode = (['season', 'range', 'career'] as Mode[]).includes(params.get('mode') as Mode) ? (params.get('mode') as Mode) : 'season';
  const [mode, setMode] = useState<Mode>(initialMode);
  const [year, setYear] = useState(params.get('season') ?? season);
  const [range, setRange] = useState<{ from: number; to: number } | null>(
    params.get('from') && params.get('to') ? { from: Number(params.get('from')), to: Number(params.get('to')) } : null
  );
  const [spans, setSpans] = useState<{ a: PlayerSpan; b: PlayerSpan } | null>(null);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Two pitchers get a pitching comparison whatever the header toggle says;
  // two hitters get hitting. Only a mixed pair (or two-way players) follow it.
  const effectiveGroup: StatGroup = useMemo(() => {
    if (!playerA || !playerB) return group;
    const a = resolveStatGroup(playerA.primaryPosition?.abbreviation, group);
    const b = resolveStatGroup(playerB.primaryPosition?.abbreviation, group);
    return a === b ? a : group;
  }, [playerA, playerB, group]);

  const yearNum = Number(year);
  const yearValid = year.trim() !== '' && Number.isInteger(yearNum) && yearNum >= MIN_SEASON && yearNum <= MAX_SEASON;

  // Shareable: /compare?a=ID&b=ID&mode=range&from=2019&to=2024
  useEffect(() => {
    const a = Number(params.get('a'));
    const b = Number(params.get('b'));
    if (!playerA && a) api.getPlayerProfile(a).then((p) => setPlayerA(toSearchResult(p))).catch(() => {});
    if (!playerB && b) api.getPlayerProfile(b).then((p) => setPlayerB(toSearchResult(p))).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Career spans bound the range picker. Fetched once per pair + group.
  useEffect(() => {
    if (!playerA || !playerB) { setSpans(null); return; }
    let cancelled = false;
    Promise.all([api.getPlayerSpan(playerA.id, effectiveGroup), api.getPlayerSpan(playerB.id, effectiveGroup)])
      .then(([a, b]) => {
        if (cancelled) return;
        setSpans({ a, b });
        if (!a.firstSeason || !b.firstSeason) return;
        // Default window: the years they were both active, else everything.
        setRange((r) => {
          if (r) return r;
          const of = Math.max(Number(a.firstSeason), Number(b.firstSeason));
          const ot = Math.min(Number(a.lastSeason), Number(b.lastSeason));
          return of <= ot
            ? { from: of, to: ot }
            : { from: Math.min(Number(a.firstSeason), Number(b.firstSeason)), to: Math.max(Number(a.lastSeason), Number(b.lastSeason)) };
        });
      })
      .catch(() => { if (!cancelled) setSpans(null); });
    return () => { cancelled = true; };
  }, [playerA, playerB, effectiveGroup]);

  const rangeReady = mode !== 'range' || (range !== null && spans !== null);

  const handleCompare = useCallback(async () => {
    if (!playerA || !playerB) return;
    if (mode === 'season' && !yearValid) return;
    if (mode === 'range' && !range) return;
    setIsLoading(true);
    setError(null);
    setResult(null);
    setParams((p) => {
      p.set('a', String(playerA.id)); p.set('b', String(playerB.id)); p.set('mode', mode);
      p.delete('season'); p.delete('from'); p.delete('to');
      if (mode === 'season') p.set('season', year);
      if (mode === 'range' && range) { p.set('from', String(range.from)); p.set('to', String(range.to)); }
      return p;
    }, { replace: true });
    try {
      const data = await api.comparePlayers(
        playerA.id, playerB.id, effectiveGroup,
        mode === 'season' ? { mode: 'season', season: year }
          : mode === 'range' && range ? { mode: 'range', from: String(range.from), to: String(range.to) }
          : { mode: 'career' }
      );
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setIsLoading(false);
    }
  }, [playerA, playerB, effectiveGroup, mode, year, yearValid, range, setParams]);

  // Auto-run when both players arrive via the URL.
  useEffect(() => {
    if (playerA && playerB && !result && !isLoading && params.get('a') && params.get('b') && rangeReady) {
      handleCompare();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerA, playerB, rangeReady]);

  const aWins = result?.comparisonRows.filter((r) => r.advantage === 'playerA').length ?? 0;
  const bWins = result?.comparisonRows.filter((r) => r.advantage === 'playerB').length ?? 0;

  const missingFor = (p: CompareResponse['playerA']): string | null => {
    if (!result || p.hasData) return null;
    if (result.mode === 'season') return `${p.name} did not play in ${result.season}.`;
    if (result.mode === 'range') return `${p.name} has no ${result.group} seasons between ${result.from} and ${result.to}.`;
    return `${p.name} has no career ${result.group} stats.`;
  };
  const missingMessages = result
    ? [missingFor(result.playerA), missingFor(result.playerB)].filter((m): m is string => m !== null)
    : [];

  const subtitleFor = (p: CompareResponse['playerA']) => {
    if (!result) return '';
    if (result.mode === 'season') return `${result.season} season`;
    if (result.mode === 'range') {
      const inc = p.seasonsIncluded ?? [];
      return inc.length > 0 ? `${inc.length} season${inc.length === 1 ? '' : 's'} · ${inc[0]}–${inc[inc.length - 1]}` : 'no seasons in window';
    }
    return `${p.seasonsPlayed} season${p.seasonsPlayed === 1 ? '' : 's'} · ${p.firstSeason}–${p.lastSeason}`;
  };

  const PlayerHead = ({ p, wins, other, score, align }: { p: CompareResponse['playerA']; wins: number; other: number; score?: number | null; align: 'left' | 'right' }) => (
    <div className={`flex items-center gap-3 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
      <Headshot id={p.id} name={p.name} sizeClass="w-12 h-12" className="bg-canvas-raised ring-2 ring-white shadow-card" fallback={<span className="text-xs font-bold text-ink-muted">{p.name.slice(0, 2)}</span>} />
      <div className="min-w-0">
        <Link to={`/player/${p.id}`} className="font-display text-lg sm:text-xl font-extrabold uppercase text-ink leading-none hover:text-accent transition-colors block truncate">{p.name}</Link>
        <p className="text-2xs text-ink-muted mt-1">
          {subtitleFor(p)}
          {wins > 0 && <span className={`ml-2 font-bold ${wins > other ? 'text-hot-text' : 'text-ink-muted'}`}>{wins} {wins === 1 ? 'win' : 'wins'}</span>}
        </p>
      </div>
      {typeof score === 'number' && (
        <ScoreRing score={score} status={getHotColdStatusClient(score)} size={52} showLabel={false} />
      )}
    </div>
  );

  const colorA = teamColor(playerA?.currentTeam?.id).dark;
  const colorB = teamColor(playerB?.currentTeam?.id).bright;

  return (
    <section className="mt-8" id="compare">
      <div className="card">
        {/* Search row */}
        <div className="p-6 border-b border-border">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-4 mb-5 items-end">
            <div>
              <label className="stat-label block mb-2">Player A</label>
              <SearchBar
                onPlayerSelect={(p) => { setPlayerA(p); setResult(null); setRange(null); }}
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
                onPlayerSelect={(p) => { setPlayerB(p); setResult(null); setRange(null); }}
                selectedPlayerId={playerB?.id}
                initialQuery={playerB?.fullName}
                placeholder="Search player B…"
                compact
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              options={[{ value: 'season', label: 'Season' }, { value: 'range', label: 'Range' }, { value: 'career', label: 'Career' }]}
              value={mode}
              onChange={(m) => { setMode(m); setResult(null); }}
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
              disabled={!playerA || !playerB || isLoading || (mode === 'season' && !yearValid) || (mode === 'range' && !range)}
              className="btn-primary ml-auto"
            >
              {isLoading ? 'Comparing…' : 'Compare players'}
            </button>
          </div>

          {mode === 'range' && (
            <div className="mt-4">
              {!playerA || !playerB ? (
                <p className="text-sm text-ink-muted">Pick both players to choose a span of seasons — from either debut up to the present or the end of a career.</p>
              ) : !spans || !range ? (
                <div className="skeleton h-28 rounded-2xl" />
              ) : !spans.a.firstSeason || !spans.b.firstSeason ? (
                <p className="text-sm text-ink-muted">One of these players has no {effectiveGroup} seasons to pick from.</p>
              ) : (
                <RangePicker
                  spanA={spans.a} spanB={spans.b}
                  nameA={playerA.fullName} nameB={playerB.fullName}
                  colorA={colorA} colorB={colorB}
                  from={range.from} to={range.to}
                  onChange={(from, to) => { setRange({ from, to }); setResult(null); }}
                />
              )}
            </div>
          )}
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
                    <th className="text-center px-4 py-3 stat-label">
                      {result.mode === 'range' ? `${result.from}–${result.to}` : result.mode === 'career' ? 'Career' : result.season}
                    </th>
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
