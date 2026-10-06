import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Header from './components/Header';
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import PageTransition from './components/motion/PageTransition';
import HomePage from './pages/HomePage';
import PlayerPage from './pages/PlayerPage';
import TeamsPage from './pages/TeamsPage';
import TeamPage from './pages/TeamPage';
import ComparePage from './pages/ComparePage';
import LeadersPage from './pages/LeadersPage';
import WatchlistPage from './pages/WatchlistPage';
import SchedulePage from './pages/SchedulePage';
import NotFoundPage from './pages/NotFoundPage';
import type { StatGroup } from './lib/types';

const PREFS_KEY = 'Evolytics_prefs';

function loadPrefs(): { season: string; group: StatGroup } {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? localStorage.getItem('Basevolytics_prefs') ?? '{}');
    return {
      season: typeof raw.season === 'string' ? raw.season : String(new Date().getFullYear()),
      group: raw.group === 'pitching' ? 'pitching' : 'hitting',
    };
  } catch {
    return { season: String(new Date().getFullYear()), group: 'hitting' };
  }
}

export default function App() {
  const [{ season, group }, setPrefs] = useState(loadPrefs);
  const setSeason = (s: string) => setPrefs((p) => ({ ...p, season: s }));
  const setGroup = (g: StatGroup) => setPrefs((p) => ({ ...p, group: g }));

  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ season, group })); } catch { /* ignore */ }
  }, [season, group]);

  return (
    <Layout>
      <ScrollToTop />
      <Header
        season={season}
        onSeasonChange={setSeason}
        group={group}
        onGroupChange={setGroup}
      />
      <ErrorBoundary>
        <PageTransition>
          <Routes>
            <Route path="/" element={<HomePage season={season} />} />
            <Route path="/player/:playerId" element={<PlayerPage season={season} group={group} />} />
            <Route path="/compare" element={<ComparePage season={season} group={group} />} />
            <Route path="/leaders" element={<LeadersPage season={season} />} />
            <Route path="/teams" element={<TeamsPage season={season} />} />
            <Route path="/teams/:teamId" element={<TeamPage season={season} />} />
            <Route path="/watchlist" element={<WatchlistPage season={season} group={group} />} />
            <Route path="/scores" element={<SchedulePage />} />
            <Route path="/schedule" element={<Navigate to="/scores" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </PageTransition>
      </ErrorBoundary>
      <footer className="border-t border-border mt-12">
        <div className="max-w-8xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink">Evolytics&trade;</span>
            <span>·</span>
            <span>Unofficial educational resource</span>
          </div>
          <p>Uses public data from statsapi.mlb.com · Not affiliated with MLB · Press <kbd className="font-mono border border-border rounded px-1">/</kbd> to search</p>
        </div>
      </footer>
    </Layout>
  );
}
