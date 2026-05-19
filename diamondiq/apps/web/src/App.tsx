import { useState, useCallback, useEffect, useRef } from 'react';
import Layout from './components/Layout';
import Header from './components/Header';
import Hero from './components/Hero';
import PlayerProfile from './components/PlayerProfile';
import StatCard from './components/StatCard';
import TrendChart from './components/TrendChart';
import GameLogTable from './components/GameLogTable';
import HotColdPanel from './components/HotColdPanel';
import ComparePlayers from './components/ComparePlayers';
import LoadingState, { SkeletonProfile, SkeletonCard } from './components/LoadingState';
import ErrorState from './components/ErrorState';
import EmptyState from './components/EmptyState';
import * as api from './lib/api';
import { fmt } from './lib/formatters';
import type {
  PlayerSearchResult,
  PlayerProfile as IPlayerProfile,
  PlayerSeasonStats,
  PlayerGameLogs,
  PlayerAnalysis,
  StatGroup,
  HittingStats,
  PitchingStats,
} from './lib/types';

export default function App() {
  const [season, setSeason] = useState('2026');
  const [group, setGroup] = useState<StatGroup>('hitting');

  const [selectedPlayer, setSelectedPlayer] = useState<PlayerSearchResult | null>(null);
  const [profile, setProfile] = useState<IPlayerProfile | null>(null);
  const [stats, setStats] = useState<PlayerSeasonStats | null>(null);
  const [gameLogs, setGameLogs] = useState<PlayerGameLogs | null>(null);
  const [analysis, setAnalysis] = useState<PlayerAnalysis | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dashboardRef = useRef<HTMLDivElement>(null);

  const loadPlayerData = useCallback(
    async (player: PlayerSearchResult, s: string, g: StatGroup) => {
      setIsLoading(true);
      setError(null);
      setProfile(null);
      setStats(null);
      setGameLogs(null);
      setAnalysis(null);

      try {
        const [profileData, statsData, logsData, analysisData] = await Promise.all([
          api.getPlayerProfile(player.id),
          api.getPlayerStats(player.id, s, g),
          api.getPlayerGameLogs(player.id, s, g),
          api.getPlayerAnalysis(player.id, s, g),
        ]);
        setProfile(profileData);
        setStats(statsData);
        setGameLogs(logsData);
        setAnalysis(analysisData);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load player data.');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const handlePlayerSelect = useCallback(
    (player: PlayerSearchResult) => {
      setSelectedPlayer(player);
      loadPlayerData(player, season, group);
      // Scroll to dashboard after a short delay
      setTimeout(() => {
        dashboardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    },
    [season, group, loadPlayerData]
  );

  const handleSearchClick = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (selectedPlayer) {
      loadPlayerData(selectedPlayer, season, group);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season, group]);

  const hittingStats = stats?.group === 'hitting' ? (stats.stats as HittingStats) : null;
  const pitchingStats = stats?.group === 'pitching' ? (stats.stats as PitchingStats) : null;

  return (
    <Layout>
      <Header
        season={season}
        onSeasonChange={setSeason}
        group={group}
        onGroupChange={setGroup}
        onSearchClick={handleSearchClick}
      />

      {/* Hero / search */}
      <Hero onPlayerSelect={handlePlayerSelect} selectedPlayerId={selectedPlayer?.id} />

      {/* Divider */}
      <div className="border-t border-border" />

      {/* Dashboard */}
      <div ref={dashboardRef} className="max-w-8xl mx-auto px-5 sm:px-8 py-10">

        {/* Loading skeletons */}
        {isLoading && (
          <>
            <SkeletonProfile />
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
              {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
            <LoadingState message="Loading player data…" />
          </>
        )}

        {/* Error */}
        {!isLoading && error && (
          <ErrorState message={error} onRetry={() => selectedPlayer && loadPlayerData(selectedPlayer, season, group)} />
        )}

        {/* Empty */}
        {!isLoading && !error && !selectedPlayer && <EmptyState />}

        {/* Player dashboard */}
        {!isLoading && !error && profile && (
          <>
            {/* Season label */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-ink-secondary">
                {season} Season —{' '}
                <span className="text-ink">{group === 'hitting' ? 'Hitting' : 'Pitching'}</span>
              </p>
            </div>

            {/* Profile */}
            <PlayerProfile profile={profile} />

            {/* Stat cards */}
            {stats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-8">
                {hittingStats && (
                  <>
                    <StatCard label="AVG" value={fmt(hittingStats.avg)} highlight />
                    <StatCard label="OPS" value={fmt(hittingStats.ops)} highlight />
                    <StatCard label="OBP" value={fmt(hittingStats.obp)} />
                    <StatCard label="SLG" value={fmt(hittingStats.slg)} />
                    <StatCard label="HR" value={hittingStats.homeRuns} />
                    <StatCard label="RBI" value={hittingStats.rbi} />
                    <StatCard label="K" value={hittingStats.strikeOuts} />
                    <StatCard label="G" value={hittingStats.gamesPlayed} />
                  </>
                )}
                {pitchingStats && (
                  <>
                    <StatCard label="ERA" value={fmt(pitchingStats.era)} highlight />
                    <StatCard label="WHIP" value={fmt(pitchingStats.whip)} highlight />
                    <StatCard label="W-L" value={`${pitchingStats.wins}-${pitchingStats.losses}`} />
                    <StatCard label="K" value={pitchingStats.strikeOuts} />
                    <StatCard label="BB" value={pitchingStats.baseOnBalls} />
                    <StatCard label="IP" value={fmt(pitchingStats.inningsPitched)} />
                    <StatCard label="OPP AVG" value={fmt(pitchingStats.avg)} />
                    <StatCard label="GS" value={pitchingStats.gamesStarted} />
                  </>
                )}
              </div>
            )}

            {/* Hot/Cold + Chart */}
            {analysis && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <HotColdPanel analysis={analysis} />
                <TrendChart data={analysis.chartData} group={group} />
              </div>
            )}

            {/* Game log */}
            {gameLogs && <GameLogTable logs={gameLogs} group={group} />}
          </>
        )}

        {/* Compare — always shown after search */}
        <ComparePlayers defaultPlayerA={selectedPlayer} season={season} group={group} />
      </div>

      {/* Footer */}
      <footer className="border-t border-border mt-12">
        <div className="max-w-8xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink">DiamondIQ</span>
            <span>·</span>
            <span>Unofficial educational project</span>
          </div>
          <p>Uses public data from statsapi.mlb.com · Not affiliated with MLB</p>
        </div>
      </footer>
    </Layout>
  );
}
