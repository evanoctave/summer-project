// Lets a user pick a team and see its regular-season schedule (via SportsBlaze).
import { useEffect, useState, useCallback } from 'react';
import { getStandings, getSchedule } from '../lib/api';
import LoadingState from './LoadingState';
import ErrorState from './ErrorState';
import type { TeamStanding, ScheduleGame } from '../lib/types';

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function Schedule() {
    const season = new Date().getFullYear().toString();

    const [teams, setTeams] = useState<TeamStanding[]>([]);
    const [selectedTeam, setSelectedTeam] = useState<TeamStanding | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [games, setGames] = useState<ScheduleGame[]>([]);
    const [gamesLoading, setGamesLoading] = useState(false);
    const [gamesError, setGamesError] = useState<string | null>(null);

    const fetchTeams = useCallback(() => {
        setIsLoading(true);
        setError(null);
        getStandings(season)
            .then((data) => setTeams(data.teams))
            .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to fetch teams.'))
            .finally(() => setIsLoading(false));
    }, [season]);

    useEffect(() => {
        fetchTeams();
    }, [fetchTeams]);

    const fetchSchedule = useCallback(() => {
        if (!selectedTeam) return;
        setGamesLoading(true);
        setGamesError(null);
        getSchedule(selectedTeam.teamName, season)
            .then((data) => setGames(data.games))
            .catch((err: unknown) => setGamesError(err instanceof Error ? err.message : 'Failed to fetch schedule.'))
            .finally(() => setGamesLoading(false));
    }, [selectedTeam, season]);

    useEffect(() => {
        fetchSchedule();
    }, [fetchSchedule]);

    return (
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink leading-none mb-6">
                Schedule
            </h1>

            {isLoading && <LoadingState message="Loading teams..." />}

            {!isLoading && error && <ErrorState message={error} onRetry={fetchTeams} />}

            {!isLoading && !error && (
                <select
                    className="w-full sm:w-72 rounded-xl border border-border bg-canvas-card px-4 py-2.5 text-sm text-ink"
                    value={selectedTeam?.teamId ?? ''}
                    onChange={(e) => {
                        const teamId = Number(e.target.value);
                        setSelectedTeam(teams.find((t) => t.teamId === teamId) ?? null);
                    }}
                >
                    <option value="">Select a team…</option>
                    {teams.map((team) => (
                        <option key={team.teamId} value={team.teamId}>{team.teamName}</option>
                    ))}
                </select>
            )}

            {selectedTeam && gamesLoading && <LoadingState message="Loading schedule..." />}

            {selectedTeam && !gamesLoading && gamesError && (
                <ErrorState message={gamesError} onRetry={fetchSchedule} />
            )}

            {selectedTeam && !gamesLoading && !gamesError && (
                <div className="card overflow-hidden mt-6 animate-rise">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-border bg-canvas">
                                <th className="text-left px-5 py-3 stat-label">Date</th>
                                <th className="text-left px-5 py-3 stat-label">Opponent</th>
                                <th className="text-left px-5 py-3 stat-label">Result</th>
                            </tr>
                        </thead>
                        <tbody>
                            {games.map((game) => (
                                <tr key={`${game.date}-${game.opponent}`} className="border-b border-border/60 last:border-0">
                                    <td className="px-5 py-3 text-ink-secondary">{formatDate(game.date)}</td>
                                    <td className="px-5 py-3 font-semibold text-ink">
                                        {game.isHome ? 'vs' : '@'} {game.opponent}
                                    </td>
                                    <td className="px-5 py-3 text-ink-secondary tabular-nums">
                                        {game.status === 'Final' && game.teamScore !== null && game.opponentScore !== null
                                            ? `${game.teamScore > game.opponentScore ? 'W' : 'L'} ${game.teamScore}-${game.opponentScore}`
                                            : '—'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {games.length === 0 && (
                        <p className="text-sm text-ink-muted text-center py-10">
                            No games found for {selectedTeam.teamName}.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
