import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getRoster } from '../lib/api';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import type { RosterPlayer } from '../lib/types';

const LOGO_URL = (id: number) =>
    `https://www.mlbstatic.com/team-logos/${id}.svg`;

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
    const location = useLocation();
    const teamName = (location.state as { teamName?: string } | null)?.teamName ?? 'Team Roster';

    const [players, setPlayers] = useState<RosterPlayer[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!teamId) return;
        let cancelled = false;
        setIsLoading(true);
        setError(null);
        getRoster(Number(teamId), new Date().getFullYear().toString())
            .then((data) => { if (!cancelled) setPlayers(sortByPosition(data.players)); })
            .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load roster.'); })
            .finally(() => { if (!cancelled) setIsLoading(false); });
            return () => { cancelled = true; };
        }, [teamId]);

        return (
        <div className="max-w-4xl mx-auto px-5 sm:px-8
  py-10">
        <button
          onClick={() => navigate('/teams')}
          className="text-sm text-ink-muted
  hover:text-ink mb-6 flex items-center gap-1
  transition-colors"
        >
          ← Back to Teams
        </button>

        <div className="flex items-center gap-4 mb-8">
          {teamId && (
            <img
              src={LOGO_URL(Number(teamId))}
              alt={teamName}
              className="w-16 h-16 object-contain"
              onError={(e) => { (e.target as
  HTMLImageElement).style.display = 'none'; }}
            />
          )}
          <div>
            <h1 className="text-4xl font-bold text-ink"
  style={{ fontFamily: "'Barlow Condensed', sans-serif"
  }}>
              {teamName}
            </h1>
            <p className="text-sm text-ink-muted
  mt-0.5">{new Date().getFullYear()} Active Roster</p>
          </div>
        </div>

        {isLoading && <LoadingState message="Loading
  roster..." />}
        {!isLoading && error && <ErrorState
  message={error} onRetry={() => setError(null)} />}

        {!isLoading && !error && players.length > 0 && (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border
  text-xs uppercase tracking-widest text-ink-muted">
                  <th className="text-left px-5 py-3
  w-12">#</th>
                  <th className="text-left px-5
  py-3">Name</th>
                  <th className="text-left px-5
  py-3">Position</th>
                  <th className="text-right px-5
  py-3"></th>
                </tr>
              </thead>
              <tbody>
                {players.map((player) => (
                  <tr
                    key={player.playerId}
                    className="border-b border-border
  last:border-0 hover:bg-canvas-raised
  transition-colors"
                  >
                    <td className="px-5 py-3
  text-ink-muted font-mono">{player.jerseyNumber}</td>
                    <td className="px-5 py-3 font-medium
   text-ink">{player.name}</td>
                    <td className="px-5 py-3
  text-ink-secondary">{player.position}</td>
                    <td className="px-5 py-3 
  text-right">
                      <button
                        onClick={() =>
  navigate(`/player/${player.playerId}`)}
                        className="text-xs text-accent
  hover:underline font-medium"
                      >
                        View Player →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }