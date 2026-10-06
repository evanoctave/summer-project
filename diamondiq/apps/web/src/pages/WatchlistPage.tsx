import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Star, X } from 'lucide-react';
import { useWatchlist, WatchlistPlayer } from '../lib/useWatchlist';
import { getPlayerAnalysis, getPlayerProfile } from '../lib/api';
import { resolveStatGroup } from '../lib/playerType';
import { teamColor } from '../lib/teamColors';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { PlayerAnalysis, StatGroup } from '../lib/types';
import Headshot from '../components/Headshot';
import ScoreRing from '../components/ScoreRing';
import Stagger from '../components/motion/Stagger';

function WatchCard({ player, season, group, onRemove }: { player: WatchlistPlayer; season: string; group: StatGroup; onRemove: () => void }) {
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState<PlayerAnalysis | null | 'none'>(null);
  const team = teamColor(player.teamId);

  useEffect(() => {
    let cancelled = false;
    getPlayerProfile(player.playerId)
      .then((p) => getPlayerAnalysis(player.playerId, season, resolveStatGroup(p.primaryPosition?.abbreviation, group)))
      .then((a) => { if (!cancelled) setAnalysis(a.hasData ? a : 'none'); })
      .catch(() => { if (!cancelled) setAnalysis('none'); });
    return () => { cancelled = true; };
  }, [player.playerId, season, group]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/player/${player.playerId}`)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(`/player/${player.playerId}`);
        }
      }}
      className="card-interactive p-4 flex items-center gap-4 relative overflow-hidden"
    >
      <span className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: team.bright }} aria-hidden />
      <Headshot
        id={player.playerId}
        name={player.name}
        sizeClass="w-14 h-14"
        className="bg-canvas-raised ring-2 ring-white shadow-card"
        fallback={<span className="text-xs font-bold text-white w-full h-full flex items-center justify-center" style={{ backgroundColor: team.dark }}>{team.abbr}</span>}
      />
      <div className="flex-1 min-w-0">
        <p className="font-display text-lg font-extrabold uppercase text-ink truncate leading-none">{player.name}</p>
        <p className="text-sm text-ink-secondary truncate mt-1">
          <span className="font-display font-bold" style={{ color: team.dark }}>{team.abbr !== 'MLB' ? team.abbr : player.team}</span> · {player.position}
        </p>
        {analysis && analysis !== 'none' && (
          <p className="text-2xs text-ink-muted mt-1 truncate">{analysis.summary.split(':')[1]?.split('—')[0]?.trim() ?? ''}</p>
        )}
        {analysis === 'none' && <p className="text-2xs text-ink-muted mt-1">No {season} sample</p>}
      </div>
      {analysis === null ? (
        <div className="skeleton w-14 h-14 rounded-full flex-shrink-0" />
      ) : analysis !== 'none' ? (
        <ScoreRing score={analysis.hotColdScore} status={analysis.status} trend={analysis.trend.direction} size={60} showLabel={false} />
      ) : null}
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        aria-label={`Remove ${player.name} from watchlist`}
        className="flex-shrink-0 p-1.5 rounded-full text-ink-muted hover:text-cold-text hover:bg-cold-bg transition-colors"
      >
        <X size={16} strokeWidth={2.2} />
      </button>
    </div>
  );
}

export default function WatchlistPage({ season, group }: { season: string; group: StatGroup }) {
  const { watchlist, toggle } = useWatchlist();
  useDocumentTitle('Watchlist');

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
      <div className="mb-6 animate-rise">
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink leading-none">
          Watchlist
        </h1>
        <p className="text-sm text-ink-muted mt-2">
          {watchlist.length === 0
            ? 'Players you star are saved here on this device.'
            : `${watchlist.length} player${watchlist.length === 1 ? '' : 's'} · live ${season} form scores`}
        </p>
      </div>

      {watchlist.length === 0 ? (
        <div className="card p-10 text-center animate-rise">
          <Star size={28} className="mx-auto text-border-strong mb-4 animate-scale-in" strokeWidth={1.5} />
          <p className="text-sm text-ink-secondary mb-5">
            Star a player on their profile to keep their form a click away.
          </p>
          <Link to="/" className="btn-primary">Find a player</Link>
        </div>
      ) : (
        <Stagger className="grid grid-cols-1 sm:grid-cols-2 gap-3" step={50}>
          {watchlist.map((player) => (
            <WatchCard key={player.playerId} player={player} season={season} group={group} onRemove={() => toggle(player)} />
          ))}
        </Stagger>
      )}
    </div>
  );
}
