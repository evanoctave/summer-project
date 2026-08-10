// will now be just the router:

import {useState} from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Layout from './components/Layout';
import Header from './components/Header';
import HomePage from './pages/HomePage';
import PlayerPage from './pages/PlayerPage';
import TeamsPage from './pages/TeamsPage';
import ComparePage from './pages/ComparePage';
import LeadersPage from './pages/LeadersPage';
import TeamRosterPage from './pages/TeamRosterPage';
import WatchlistPage from './pages/WatchlistPage';
import SchedulePage from './pages/SchedulePage';
import type { StatGroup } from './lib/types';

export default function App() {
  const navigate = useNavigate()
  const [season, setSeason] = useState('2026')
  const [group, setGroup] = useState<StatGroup>('hitting')

  return (
    <Layout>
      <Header
        season={season}
        onSeasonChange={setSeason}
        group={group}
        onGroupChange={setGroup}
        onSearchClick={() => navigate('/')}
        />
        <Routes>
          <Route path="/teams" element={<TeamsPage season={season} />} />
          <Route path="/" element={<HomePage />} />
          <Route path="/player/:playerId" element={<PlayerPage season={season} group={group} />} />
          <Route path="/compare" element={<ComparePage season={season} group={group} />} />
          <Route path="/leaders" element={<LeadersPage season={season} />} />
          <Route path="/teams/:teamId" element={<TeamRosterPage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
        </Routes>
        <footer className="border-t border-border mt-12">
          <div className="max-w-8xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-ink">Basevolytics&trade;</span>
              <span>·</span>
              <span>Unofficial educational resource</span>
          </div>
          <p>Uses public data from statsapi.mlb.com · Not affiliated with MLB</p>
          </div>
        </footer>
    </Layout>
  )
}