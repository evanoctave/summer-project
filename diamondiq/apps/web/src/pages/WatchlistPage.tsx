import { useNavigate } from 'react-router-dom';
import { useWatchlist } from '../lib/useWatchlist';

const LOGO_URL = (team: string) => `https://www.mlbstatic.com/team-logos/team-cap-on-light/${team}.svg`;

export default function WatchlistPage() {
    const navigate = useNavigate();
    const { watchlist, toggle } = useWatchlist();

    if (watchlist.length === 0) {
        return (
             <div className="max-w-4xl mx-auto px-5 sm:px-8 
  py-10 text-center">
          <p className="text-4xl mb-3">☆</p>
          <h1 className="text-xl font-bold text-ink 
  mb-2">No players saved</h1>
          <p className="text-sm text-ink-muted">Star any
   player on their profile page to add them here.</p>
        </div>
        );
    }

    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-8
  py-10">
        <div className="mb-6">
          <h1 className="text-4xl font-bold text-ink"
  style={{ fontFamily: "'Barlow Condensed', sans-serif"
  }}>
            Watchlist
          </h1>
          <p className="text-sm text-ink-muted
  mt-1">{watchlist.length} player{watchlist.length !== 1
   ? 's' : ''}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2
  gap-3">
          {watchlist.map((player) => (
            <div
              key={player.playerId}
              className="card p-4 flex items-center
  gap-3 cursor-pointer hover:bg-canvas-raised
  transition-colors"
              onClick={() =>
  navigate(`/player/${player.playerId}`)}
            >
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-ink 
  truncate">{player.name}</p>
                <p className="text-sm 
  text-ink-secondary">{player.team} ·
  {player.position}</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation();
  toggle(player); }}
                aria-label="Remove from watchlist"
                className="text-xl text-amber-400
  hover:text-ink-muted transition-colors flex-shrink-0"
              >
                ★
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }