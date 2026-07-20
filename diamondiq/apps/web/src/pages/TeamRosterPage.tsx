import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getRoster } from '../lib/api';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import { teamColor } from '../lib/teamColors';
import type { RosterPlayer } from '../lib/types';

const LOGO_URL = (id: number) => `https://www.mlbstatic.com/team-logos/${id}.svg`;

const POSITION_ORDER = ['SP', 'RP', 'CL', 'C', '1B', '2B', 'SS', '3B', 'LF', 'CF', 'RF', 'DH', 'OF', 'IF', 'P'];

function sortByPosition(players: RosterPlayer[]): RosterPlayer[] {
    return [...players].sort((a, b) => {
        const ai = POSITION_ORDER.indexOf(a.positionAbbr);
        const bi = POSITION_ORDER.indexOf(b.positionAbbr);
        const posSort = (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
        if (posSort !== 0) return posSort;
        return a.name.localeCompare(b.name);
    });
}

export default function TeamRosterPage() {
    const { teamId } = useParams<{ teamId: string }>();
    const navigate = useNavigate();
    const season = new Date().getFullYear().toString();
    // Resolved from the id, not router state, so deep links and refreshes still name the club.
    const team = teamColor(teamId ? Number(teamId) : undefined);
    const teamName = team.name;

    const [players, setPlayers] = useState<RosterPlayer[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!teamId) return;
        let cancelled = false;
        setIsLoading(true);
        setError(null);
        getRoster(Number(teamId), season)
            .then((data) => { if (!cancelled) setPlayers(sortByPosition(data.players)); })
            .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load roster.'); })
            .finally(() => { if (!cancelled) setIsLoading(false); });
        return () => { cancelled = true; };
    }, [teamId, season]);

    return (
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
            <Link
                to="/teams"
                className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink mb-6 transition-colors"
            >
                <ArrowLeft size={15} strokeWidth={2} />
                All teams
            </Link>

            <div className="rounded-3xl overflow-hidden mb-6 animate-rise" style={{ backgroundColor: team.dark }}>
                <div className="h-1.5 w-full" style={{ backgroundColor: team.bright }} />
                <div className="flex items-center gap-5 px-6 sm:px-8 py-6">
                    {teamId && (
                        <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center flex-shrink-0 p-2">
                            <img
                                src={LOGO_URL(Number(teamId))}
                                alt=""
                                className="w-full h-full object-contain"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                        </div>
                    )}
                    <div className="min-w-0">
                        <h1 className="font-display text-3xl sm:text-5xl font-extrabold uppercase text-white leading-none break-words">
                            {teamName}
                        </h1>
                        <p className="text-xs uppercase tracking-[0.16em] text-white/50 mt-2 font-semibold">
                            {season} active roster
                            {players.length > 0 && ` · ${players.length} players`}
                        </p>
                    </div>
                </div>
            </div>

            {isLoading && <LoadingState message="Loading roster..." />}

            {!isLoading && error && (
                <ErrorState
                    message={error}
                    onRetry={() => {
                        if (!teamId) return;
                        setIsLoading(true);
                        setError(null);
                        getRoster(Number(teamId), season)
                            .then((data) => setPlayers(sortByPosition(data.players)))
                            .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load roster.'))
                            .finally(() => setIsLoading(false));
                    }}
                />
            )}

            {!isLoading && !error && players.length > 0 && (
                <div className="card overflow-hidden animate-rise" style={{ animationDelay: '80ms' }}>
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-border bg-canvas">
                                <th className="text-left px-5 py-3 stat-label w-14">#</th>
                                <th className="text-left px-5 py-3 stat-label">Name</th>
                                <th className="text-left px-5 py-3 stat-label">Position</th>
                            </tr>
                        </thead>
                        <tbody>
                            {players.map((player) => (
                                <tr
                                    key={player.playerId}
                                    onClick={() => navigate(`/player/${player.playerId}`)}
                                    className="border-b border-border/60 last:border-0 hover:bg-canvas-raised transition-colors cursor-pointer"
                                >
                                    <td className="px-5 py-3 font-display text-lg font-bold text-ink-muted tabular-nums">
                                        {player.jerseyNumber || '—'}
                                    </td>
                                    <td className="px-5 py-3 font-semibold text-ink">{player.name}</td>
                                    <td className="px-5 py-3 text-ink-secondary">{player.position}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {!isLoading && !error && players.length === 0 && (
                <div className="card p-10 text-center">
                    <p className="text-sm text-ink-muted">No roster listed for this club in {season}.</p>
                </div>
            )}
        </div>
    );
}
