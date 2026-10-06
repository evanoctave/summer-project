import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getTeam, getRoster, getTeamStats, getTeamSchedule, getStandings } from '../lib/api';
import { SkeletonTable, SkeletonPanel } from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import Tabs from '../components/Tabs';
import Segmented from '../components/Segmented';
import StatTable from '../components/StatTable';
import Reveal from '../components/motion/Reveal';
import { teamColor, contrastText } from '../lib/teamColors';
import { fmtDateShort, fmtTime, ordinal } from '../lib/formatters';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { RosterPlayer, TeamInfo, TeamSeasonStats, TeamScheduleGame, TeamStanding } from '../lib/types';

const LOGO_URL = (id: number) => `https://www.mlbstatic.com/team-logos/${id}.svg`;

const POSITION_ORDER = ['SP', 'RP', 'CL', 'P', 'C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF', 'OF', 'IF', 'DH', 'TWP'];

function sortByPosition(players: RosterPlayer[]): RosterPlayer[] {
    return [...players].sort((a, b) => {
        const ai = POSITION_ORDER.indexOf(a.positionAbbr);
        const bi = POSITION_ORDER.indexOf(b.positionAbbr);
        const posSort = (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
        if (posSort !== 0) return posSort;
        return a.name.localeCompare(b.name);
    });
}

type Tab = 'roster' | 'schedule' | 'stats';

export default function TeamPage({ season }: { season: string }) {
    const { teamId } = useParams<{ teamId: string }>();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const id = Number(teamId);
    const tab = (params.get('tab') as Tab) || 'roster';
    const setTab = (t: Tab) => setParams((p) => { p.set('tab', t); return p; }, { replace: true });

    // Resolved from the id, not router state, so deep links and refreshes still name the club.
    const color = teamColor(Number.isNaN(id) ? undefined : id);

    const [info, setInfo] = useState<TeamInfo | null>(null);
    const [standing, setStanding] = useState<TeamStanding | null>(null);
    const [players, setPlayers] = useState<RosterPlayer[] | null>(null);
    const [stats, setStats] = useState<TeamSeasonStats | null>(null);
    const [games, setGames] = useState<TeamScheduleGame[] | null>(null);
    const [gameType, setGameType] = useState<'R' | 'P'>('R');
    const [rosterGroup, setRosterGroup] = useState<'all' | 'hitters' | 'pitchers'>('all');
    const [isLoading, setIsLoading] = useState(true);
    const [tabLoading, setTabLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useDocumentTitle(info ? `${info.name} · ${season}` : null);

    useEffect(() => {
        if (!teamId || Number.isNaN(id)) return;
        let cancelled = false;
        setIsLoading(true);
        setError(null);
        setPlayers(null); setStats(null); setGames(null);
        Promise.all([getTeam(id), getStandings(season).catch(() => null)])
            .then(([t, s]) => {
                if (cancelled) return;
                setInfo(t);
                setStanding(s?.teams.find((x) => x.teamId === id) ?? null);
            })
            .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load team.'); })
            .finally(() => { if (!cancelled) setIsLoading(false); });
        return () => { cancelled = true; };
    }, [teamId, id, season]);

    // Per-tab data, fetched on first open.
    useEffect(() => {
        if (!teamId || Number.isNaN(id) || isLoading) return;
        let cancelled = false;
        const fail = (e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load.'); };
        if (tab === 'roster' && !players) {
            setTabLoading(true);
            getRoster(id, season).then((r) => { if (!cancelled) setPlayers(sortByPosition(r.players)); }).catch(fail).finally(() => { if (!cancelled) setTabLoading(false); });
        }
        if (tab === 'stats' && !stats) {
            setTabLoading(true);
            getTeamStats(id, season).then((s) => { if (!cancelled) setStats(s); }).catch(fail).finally(() => { if (!cancelled) setTabLoading(false); });
        }
        if (tab === 'schedule' && !games) {
            setTabLoading(true);
            getTeamSchedule(id, season, gameType).then((s) => { if (!cancelled) setGames(s.games); }).catch(fail).finally(() => { if (!cancelled) setTabLoading(false); });
        }
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab, isLoading, id, season, gameType]);

    const switchGameType = (g: 'R' | 'P') => { setGameType(g); setGames(null); };

    const hitters = players?.filter((p) => p.positionType !== 'Pitcher' && p.positionAbbr !== 'TWP') ?? [];
    const pitchers = players?.filter((p) => p.positionType === 'Pitcher' || p.positionAbbr === 'TWP') ?? [];
    const shown = rosterGroup === 'all' ? players ?? [] : rosterGroup === 'hitters' ? hitters : pitchers;

    const record = standing ? `${standing.wins}-${standing.losses}` : null;
    const played = games?.filter((g) => g.state === 'final') ?? [];
    const wins = played.filter((g) => g.result === 'W').length;
    const nextGame = games?.find((g) => g.state === 'scheduled' || g.state === 'live');

    return (
        <div className="max-w-8xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
            <Link to="/teams" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink mb-6 transition-colors">
                <ArrowLeft size={15} strokeWidth={2} />
                Standings
            </Link>

            {/* Identity banner */}
            <div className="relative rounded-3xl overflow-hidden mb-6 animate-rise shadow-card" style={{ backgroundColor: color.dark }}>
                <div className="h-1.5 w-full" style={{ backgroundColor: color.bright }} />
                <img src={LOGO_URL(id)} alt="" aria-hidden className="absolute -right-6 -bottom-10 w-64 h-64 object-contain opacity-[0.08] pointer-events-none hidden md:block"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                <div className="relative flex flex-col sm:flex-row sm:items-center gap-5 px-6 sm:px-8 py-6">
                    <div className="w-20 h-20 rounded-2xl bg-white flex items-center justify-center flex-shrink-0 p-2.5 animate-scale-in shadow-card">
                        <img src={LOGO_URL(id)} alt="" className="w-full h-full object-contain"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5 animate-rise" style={{ animationDelay: '60ms' }}>
                            <span className="font-display text-xs font-bold uppercase tracking-[0.16em] px-2 py-0.5 rounded"
                                style={{ backgroundColor: color.bright, color: contrastText(color.bright) }}>
                                {info?.abbreviation ?? color.abbr}
                            </span>
                            {info?.division && <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">{info.division}</span>}
                            {info?.firstYear && <span className="text-xs text-white/50">· est. {info.firstYear}</span>}
                        </div>
                        <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase text-white leading-none break-words animate-rise" style={{ animationDelay: '100ms' }}>
                            {info?.name ?? color.name}
                        </h1>
                        <p className="text-xs text-white/70 mt-2 font-medium animate-rise" style={{ animationDelay: '140ms' }}>
                            {info?.venue ?? ''}{info?.location ? ` · ${info.location}` : ''}
                        </p>
                    </div>
                    {standing && (
                        <div className="flex items-end gap-6 sm:text-right animate-rise" style={{ animationDelay: '200ms' }}>
                            <div>
                                <p className="text-2xs uppercase tracking-[0.18em] text-white/70 font-semibold mb-1">{season} Record</p>
                                <p className="font-display text-4xl sm:text-5xl font-extrabold text-white leading-none tabular-nums">{record}</p>
                            </div>
                            <div>
                                <p className="text-2xs uppercase tracking-[0.18em] text-white/70 font-semibold mb-1">Division</p>
                                <p className="font-display text-4xl sm:text-5xl font-extrabold text-white leading-none">{ordinal(standing.divisionRank)}</p>
                            </div>
                            <div className="hidden sm:block">
                                <p className="text-2xs uppercase tracking-[0.18em] text-white/70 font-semibold mb-1">Streak</p>
                                <p className="font-display text-4xl sm:text-5xl font-extrabold leading-none" style={{ color: standing.streak.startsWith('W') ? '#4ADE80' : '#FB7185' }}>{standing.streak}</p>
                            </div>
                        </div>
                    )}
                </div>
                {standing && (
                    <div className="relative px-6 sm:px-8 py-3 bg-black/20 border-t border-white/10 grid grid-cols-3 sm:grid-cols-6 gap-3 text-white">
                        {[
                            ['PCT', standing.pct], ['GB', standing.gamesBack === '-' ? '—' : standing.gamesBack], ['L10', standing.lastTen],
                            ['Home', standing.home], ['Away', standing.away], ['Run diff', (standing.runDifferential > 0 ? '+' : '') + standing.runDifferential],
                        ].map(([l, v]) => (
                            <div key={l}>
                                <p className="text-2xs uppercase tracking-[0.14em] text-white/65">{l}</p>
                                <p className="text-sm font-semibold tabular-nums">{v}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {error && <ErrorState message={error} onRetry={() => { setError(null); setPlayers(null); setStats(null); setGames(null); }} />}

            <div className="animate-rise" style={{ animationDelay: '160ms' }}>
                <Tabs
                    tabs={[
                        { key: 'roster', label: 'Roster', count: players?.length },
                        { key: 'schedule', label: 'Schedule' },
                        { key: 'stats', label: 'Team Stats' },
                    ]}
                    value={tab}
                    onChange={setTab}
                    accent={color.dark}
                    className="mb-5"
                />
            </div>

            {tab === 'roster' && (
                <div key="roster" className="page-enter">
                    {tabLoading && !players ? <SkeletonTable rows={12} cols={6} /> : players && (
                        <div className="card overflow-hidden">
                            <div className="px-5 py-3 border-b border-border flex items-center justify-between gap-3 flex-wrap">
                                <h3 className="eyebrow">{season} Active Roster</h3>
                                <Segmented
                                    options={[{ value: 'all', label: `All (${players.length})` }, { value: 'hitters', label: `Hitters (${hitters.length})` }, { value: 'pitchers', label: `Pitchers (${pitchers.length})` }]}
                                    value={rosterGroup}
                                    onChange={setRosterGroup}
                                    accent={color.dark}
                                />
                            </div>
                            <div className="overflow-x-auto">
                                <table className="data-table stagger-rows" key={rosterGroup}>
                                    <thead>
                                        <tr>
                                            <th className="w-12">#</th>
                                            <th className="text-left min-w-[180px]">Player</th>
                                            <th className="text-left">Pos</th>
                                            <th className="text-left">B/T</th>
                                            <th>Age</th>
                                            <th title="Hitters: AVG · Pitchers: ERA">AVG / ERA</th>
                                            <th title="Hitters: HR · Pitchers: IP">HR / IP</th>
                                            <th title="Hitters: RBI · Pitchers: K">RBI / K</th>
                                            <th title="Hitters: OPS · Pitchers: WHIP">OPS / WHIP</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {shown.map((p, i) => {
                                            const isP = p.positionType === 'Pitcher';
                                            const h = p.keyStats.hitting;
                                            const pi = p.keyStats.pitching;
                                            return (
                                                <tr key={p.playerId} onClick={() => navigate(`/player/${p.playerId}`)} className="cursor-pointer bg-white" style={{ ['--i' as string]: Math.min(i, 24) }}>
                                                    <td className="font-display text-lg font-bold text-ink-muted text-left">{p.jerseyNumber || '—'}</td>
                                                    <td className="text-left font-semibold text-ink">{p.name}</td>
                                                    <td className="text-left">{p.positionAbbr}</td>
                                                    <td className="text-left font-mono text-xs">{p.batSide ?? '?'}/{p.pitchHand ?? '?'}</td>
                                                    <td>{p.age ?? '—'}</td>
                                                    {isP ? (
                                                        <>
                                                            <td className="font-mono">{pi?.era ?? '—'}</td>
                                                            <td>{pi?.inningsPitched ?? '—'}</td>
                                                            <td>{pi?.strikeOuts ?? '—'}</td>
                                                            <td className="font-mono">{pi?.whip ?? '—'}</td>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <td className="font-mono">{h?.avg ?? '—'}</td>
                                                            <td>{h?.homeRuns ?? '—'}</td>
                                                            <td>{h?.rbi ?? '—'}</td>
                                                            <td className="font-mono">{h?.ops ?? '—'}</td>
                                                        </>
                                                    )}
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                            {players.length === 0 && <p className="text-sm text-ink-muted text-center py-10">No roster listed for this club in {season}.</p>}
                        </div>
                    )}
                </div>
            )}

            {tab === 'schedule' && (
                <div key="schedule" className="page-enter">
                    <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                        <Segmented
                            options={[{ value: 'R', label: 'Regular season' }, { value: 'P', label: 'Postseason' }]}
                            value={gameType}
                            onChange={switchGameType}
                            accent={color.dark}
                        />
                        {games && played.length > 0 && (
                            <p className="text-sm text-ink-secondary">
                                <span className="font-bold text-ink">{wins}-{played.length - wins}</span> in {played.length} completed games
                                {nextGame && <> · next: {nextGame.isHome ? 'vs' : '@'} {nextGame.opponentAbbr} {fmtDateShort(nextGame.date)}</>}
                            </p>
                        )}
                    </div>
                    {tabLoading && !games ? <SkeletonTable rows={12} cols={4} /> : games && (
                        <ScheduleList games={games} color={color.dark} />
                    )}
                </div>
            )}

            {tab === 'stats' && (
                <div key="stats" className="page-enter flex flex-col gap-5">
                    {tabLoading && !stats ? <><SkeletonPanel /><SkeletonPanel /></> : stats && (
                        stats.hasData ? (
                            <>
                                <Reveal>
                                    <div className="card overflow-hidden">
                                        <div className="px-5 py-4 border-b border-border"><h3 className="eyebrow">Team Batting · {season}</h3></div>
                                        <StatTable group="hitting" rows={[{ key: 'h', head: info?.abbreviation ?? 'Team', stats: stats.hitting }]} headLabel="Team" wide />
                                    </div>
                                </Reveal>
                                <Reveal delay={60}>
                                    <div className="card overflow-hidden">
                                        <div className="px-5 py-4 border-b border-border"><h3 className="eyebrow">Team Pitching · {season}</h3></div>
                                        <StatTable group="pitching" rows={[{ key: 'p', head: info?.abbreviation ?? 'Team', stats: stats.pitching }]} headLabel="Team" wide />
                                    </div>
                                </Reveal>
                            </>
                        ) : (
                            <div className="card p-10 text-center text-sm text-ink-muted">No team stats for {season}.</div>
                        )
                    )}
                </div>
            )}
        </div>
    );
}

function ScheduleList({ games, color }: { games: TeamScheduleGame[]; color: string }) {
    if (games.length === 0) {
        return <div className="card p-10 text-center text-sm text-ink-muted">No games found.</div>;
    }
    // Group by month so a 162-game list has landmarks.
    const groups: { month: string; games: TeamScheduleGame[] }[] = [];
    for (const g of games) {
        const month = new Date(`${g.date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
        const last = groups[groups.length - 1];
        if (last && last.month === month) last.games.push(g); else groups.push({ month, games: [g] });
    }
    return (
        <div className="flex flex-col gap-5">
            {groups.map((grp, gi) => (
                <Reveal key={grp.month} delay={Math.min(gi, 3) * 40}>
                    <div className="card overflow-hidden">
                        <div className="px-5 py-3 border-b border-border bg-canvas/40 flex items-center justify-between">
                            <h3 className="eyebrow">{grp.month}</h3>
                            <span className="text-2xs text-ink-muted">
                                {grp.games.filter((g) => g.result === 'W').length}-{grp.games.filter((g) => g.result === 'L').length}
                            </span>
                        </div>
                        <table className="w-full text-sm">
                            <tbody>
                                {grp.games.map((game) => (
                                    <tr key={game.gamePk} className={`border-b border-border/60 last:border-0 transition-colors hover:bg-canvas/60 ${game.state === 'live' ? 'bg-accent-light/40' : ''}`}>
                                        <td className="px-5 py-2.5 text-ink-secondary w-28 whitespace-nowrap">{fmtDateShort(game.date)}</td>
                                        <td className="px-3 py-2.5 font-semibold text-ink">
                                            <span className="text-ink-muted text-2xs mr-1.5">{game.isHome ? 'vs' : '@'}</span>
                                            <img src={LOGO_URL(game.opponentId)} alt="" className="inline w-5 h-5 object-contain mr-1.5 align-middle" loading="lazy"
                                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                            {game.opponent}
                                            {game.series && <span className="ml-2 text-2xs font-semibold text-ink-muted uppercase tracking-wider">{game.series}</span>}
                                        </td>
                                        <td className="px-5 py-2.5 text-right tabular-nums whitespace-nowrap">
                                            {game.state === 'final' && game.teamScore !== null && game.opponentScore !== null ? (
                                                <span>
                                                    <span className={`font-bold ${game.result === 'W' ? 'text-hot-text' : game.result === 'L' ? 'text-cold-text' : 'text-ink-muted'}`}>{game.result ?? 'T'}</span>
                                                    <span className="ml-2 text-ink">{game.teamScore}-{game.opponentScore}</span>
                                                </span>
                                            ) : game.state === 'live' ? (
                                                <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color }}>
                                                    <span className="w-1.5 h-1.5 rounded-full live-dot" style={{ backgroundColor: color }} /> Live {game.teamScore}-{game.opponentScore}
                                                </span>
                                            ) : game.state === 'scheduled' ? (
                                                <span className="text-ink-muted">{fmtTime(game.startTime)}</span>
                                            ) : (
                                                <span className="text-ink-muted">{game.detailedState}</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Reveal>
            ))}
        </div>
    );
}
