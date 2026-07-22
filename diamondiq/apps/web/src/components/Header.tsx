import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { StatGroup } from '../lib/types';
import { LogoLockup } from './Logo';

interface Props {
  season: string;
  onSeasonChange: (s: string) => void;
  group: StatGroup;
  onGroupChange: (g: StatGroup) => void;
  onSearchClick?: () => void;
}

const SEASONS = ['2026', '2025', '2024', '2023'];

const NAV = [
  { label: 'Leaders', path: '/leaders' },
  { label: 'Compare', path: '/compare' },
  { label: 'Teams', path: '/teams' },
  { label: 'Watchlist', path: '/watchlist' },
  { label: 'Schedules', path: '/schedule' },
];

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
        <Link to="/" className="flex-shrink-0" aria-label="Basevolytics home">
          <LogoLockup />
        </Link>

        <nav className="hidden sm:flex items-center gap-1">
          {NAV.map(({ label, path }) => {
            const active = path === '/teams'
              ? location.pathname.startsWith('/teams')
              : location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-1.5 text-sm font-semibold rounded-xl transition-colors ${
                  active
                    ? 'text-accent bg-accent-light'
                    : 'text-ink-secondary hover:text-ink hover:bg-canvas-raised'
                }`}
              >
                {label}
              </Link>
            );
          })}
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
