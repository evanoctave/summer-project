import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { StatGroup } from '../lib/types';

interface Props {
  season: string;
  onSeasonChange: (s: string) => void;
  group: StatGroup;
  onGroupChange: (g: StatGroup) => void;
  onSearchClick?: () => void;
}

const SEASONS = ['2026', '2025', '2024', '2023'];

export default function Header({ season, onSeasonChange, group, onGroupChange, onSearchClick }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <header className={`sticky top-0 z-40 transition-all duration-200 ${scrolled ? 'bg-white/90 backdrop-blur-md border-b border-border shadow-sm' : 'bg-canvas/80 backdrop-blur-sm'}`}>
      <div className="max-w-8xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
          <DiamondIcon />
          <span className="text-lg font-bold tracking-tight text-ink">DiamondIQ</span>
        </Link>

        <nav className="hidden sm:flex items-center gap-1">
          <Link to="/leaders" className={`px-3 py-1.5 text-sm font-semibold rounded-xl transition-colors ${location.pathname === '/leaders' ? 'text-accent bg-accent-light' : 'text-ink-secondary hover:text-ink hover:bg-canvas-raised'}`}>
            Leaders
          </Link>

          <Link to="/watchlist" className={`px-3 py-1.5 text-sm font-semibold rounded-xl transition-colors ${location.pathname === '/watchlist' ? 'text-accent bg-accent-light' : 'text-ink-secondary hover:text-ink hover:bg-canvas-raised'}`}>
          Watchlist
          </Link>

          <Link to="/teams" className={`px-3 py-1.5 text-sm font-semibold rounded-xl transition-colors ${location.pathname.startsWith('/teams') ? 'text-accent bg-accent-light' : 'text-ink-secondary hover:text-ink hover:bg-canvas-raised'}`}>
            Teams
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <select
            value={season}
            onChange={(e) => onSeasonChange(e.target.value)}
            className="hidden sm:block bg-transparent border border-border text-sm text-ink-secondary rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer hover:border-border-strong transition-colors"
            aria-label="Select season"
          >
            {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <div className="flex rounded-xl overflow-hidden border border-border text-xs font-semibold">
            <button onClick={() => onGroupChange('hitting')} className={`px-3 py-1.5 transition-colors duration-150 ${group === 'hitting' ? 'bg-accent text-white' : 'bg-white text-ink-secondary hover:bg-canvas'}`}>
              Hitting
            </button>
            <button onClick={() => onGroupChange('pitching')} className={`px-3 py-1.5 transition-colors duration-150 ${group === 'pitching' ? 'bg-accent text-white' : 'bg-white text-ink-secondary hover:bg-canvas'}`}>
              Pitching
            </button>
          </div>

          <button onClick={onSearchClick} className="btn-primary hidden sm:inline-flex text-xs px-4 py-2">
            Search players
          </button>
        </div>
      </div>
    </header>
  );
}

function DiamondIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
      <path d="M11 2L19 11L11 20L3 11L11 2Z" stroke="#005C3A" strokeWidth="1.75" strokeLinejoin="round" fill="none" />
      <path d="M3 11H19M11 2L7 11L11 20M11 2L15 11L11 20" stroke="#005C3A" strokeWidth="1.25" opacity="0.4" />
    </svg>
  );
}
