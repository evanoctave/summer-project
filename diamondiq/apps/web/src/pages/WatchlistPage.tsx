import { Link, useNavigate } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useWatchlist } from '../lib/useWatchlist';

export default function WatchlistPage() {
  const navigate = useNavigate();
  const { watchlist, toggle } = useWatchlist();

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
      <div className="mb-6 animate-rise">
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink leading-none">
          Watchlist
        </h1>
        <p className="text-sm text-ink-muted mt-2">
          {watchlist.length === 0
            ? 'Players you star are saved here on this device.'
            : `${watchlist.length} player${watchlist.length === 1 ? '' : 's'} saved on this device`}
        </p>
      </div>

      {watchlist.length === 0 ? (
        <div className="card p-10 text-center animate-rise">
          <Star size={28} className="mx-auto text-border-strong mb-4" strokeWidth={1.5} />
          <p className="text-sm text-ink-secondary mb-5">
            Star a player on their profile to keep their form a click away.
          </p>
          <Link to="/" className="btn-primary">Find a player</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {watchlist.map((player, i) => (
            <div
              key={player.playerId}
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/player/${player.playerId}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/player/${player.playerId}`);
                }
              }}
              className="card p-4 flex items-center gap-3 cursor-pointer transition-all duration-150
                         hover:shadow-card-hover hover:-translate-y-0.5 animate-rise"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-ink truncate">{player.name}</p>
                <p className="text-sm text-ink-secondary truncate">
                  {player.team} · {player.position}
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); toggle(player); }}
                aria-label={`Remove ${player.name} from watchlist`}
                className="flex-shrink-0 p-1.5 rounded-full text-amber-400 hover:text-ink-muted transition-colors"
              >
                <Star size={18} fill="currentColor" strokeWidth={0} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
