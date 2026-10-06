import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import type { StatGroup } from '../lib/types';
import { LogoLockup } from './Logo';
import Segmented from './Segmented';
import { useIndicator } from '../lib/motion';

interface Props {
  season: string;
  onSeasonChange: (s: string) => void;
  group: StatGroup;
  onGroupChange: (g: StatGroup) => void;
}

const CURRENT = new Date().getFullYear();
const SEASONS = Array.from({ length: 8 }, (_, i) => String(CURRENT - i));

const NAV = [
  { label: 'Scores', path: '/scores' },
  { label: 'Leaders', path: '/leaders' },
  { label: 'Standings', path: '/teams' },
  { label: 'Compare', path: '/compare' },
  { label: 'Watchlist', path: '/watchlist' },
];

export default function Header({ season, onSeasonChange, group, onGroupChange }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const navRef = useRef<HTMLElement>(null);

  const activePath = NAV.find((n) => n.path === '/teams'
    ? location.pathname.startsWith('/teams')
    : location.pathname === n.path)?.path ?? '';
  const ind = useIndicator(navRef, activePath);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10);
    handler();
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  // "/" focuses search from anywhere (unless typing already).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        navigate('/');
        setTimeout(() => document.querySelector<HTMLInputElement>('input[role="combobox"]')?.focus(), 50);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300 border-b ${
        scrolled ? 'bg-white/85 backdrop-blur-md border-border shadow-sm' : 'bg-canvas/70 backdrop-blur-sm border-transparent'
      }`}
    >
      <div className="max-w-8xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex-shrink-0 lift rounded-lg" aria-label="Basevolytics home">
          <LogoLockup />
        </Link>

        <nav ref={navRef} className="hidden md:flex items-center gap-1 relative">
          {NAV.map(({ label, path }) => {
            const active = path === activePath;
            return (
              <Link
                key={path}
                to={path}
                data-key={path}
                aria-current={active ? 'page' : undefined}
                className={`relative z-10 px-3 py-1.5 text-sm font-semibold rounded-xl transition-colors duration-200 ${
                  active ? 'text-accent' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {label}
              </Link>
            );
          })}
          <span
            aria-hidden
            className="absolute top-0 bottom-0 rounded-xl bg-accent-light transition-[left,width,opacity] duration-300"
            style={{ left: ind.left, width: ind.width, opacity: ind.ready && activePath ? 1 : 0, transitionTimingFunction: 'var(--ease-out)' }}
          />
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <select
            value={season}
            onChange={(e) => onSeasonChange(e.target.value)}
            className="hidden sm:block bg-transparent border border-border text-sm font-semibold text-ink-secondary rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer hover:border-border-strong transition-colors"
            aria-label="Select season"
          >
            {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <Segmented
            options={[{ value: 'hitting', label: 'Hitting' }, { value: 'pitching', label: 'Pitching' }]}
            value={group}
            onChange={onGroupChange}
            ariaLabel="Stat group"
          />

          <Link to="/" className="btn-primary hidden sm:inline-flex text-xs px-4 py-2" title="Press / anywhere">
            <Search size={13} strokeWidth={2.4} />
            Search
          </Link>
        </div>
      </div>
    </header>
  );
}
