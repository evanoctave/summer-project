import { useState, useCallback, useEffect } from 'react';
import Layout from './components/Layout';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import PlayerProfile from './components/PlayerProfile';
import StatCard from './components/StatCard';
import TrendChart from './components/TrendChart';
import GameLogTable from './components/GameLogTable';
import HotColdPanel from './components/HotColdPanel';
import ComparePlayers from './components/ComparePlayers';
import LoadingState from './components/LoadingState';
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
    },
    [season, group, loadPlayerData]
  );

  // Re-fetch when season or group changes if a player is already selected
  useEffect(() => {
    if (selectedPlayer) {
      loadPlayerData(selectedPlayer, season, group);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season, group]);

  const handleRetry = useCallback(() => {
    if (selectedPlayer) loadPlayerData(selectedPlayer, season, group);
  }, [selectedPlayer, season, group, loadPlayerData]);

  const hittingStats = stats?.group === 'hitting' ? (stats.stats as HittingStats) : null;
  const pitchingStats = stats?.group === 'pitching' ? (stats.stats as PitchingStats) : null;

  return (
    <Layout>
      <Header
        season={season}
        onSeasonChange={setSeason}
        group={group}
        onGroupChange={setGroup}
      />

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Search */}
        <div className="mb-6">
          <SearchBar
            onPlayerSelect={handlePlayerSelect}
            selectedPlayerId={selectedPlayer?.id}
          />
        </div>

        {/* Loading */}
        {isLoading && <LoadingState message="Loading player data..." />}

        {/* Error */}
        {!isLoading && error && <ErrorState message={error} onRetry={handleRetry} />}

        {/* Empty state — no player selected yet */}
        {!isLoading && !error && !selectedPlayer && <EmptyState />}

        {/* Player dashboard */}
        {!isLoading && !error && profile && (
          <>
            {/* Profile */}
            <PlayerProfile profile={profile} />

            {/* Season stat cards */}
            {stats && (
              <div className="mb-6">
                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  {season} Season — {group === 'hitting' ? 'Hitting' : 'Pitching'}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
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
              </div>
            )}

            {/* Hot/Cold + Chart */}
            {analysis && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <HotColdPanel analysis={analysis} />
                <TrendChart data={analysis.chartData} group={group} />
              </div>
            )}

            {/* Game log */}
            {gameLogs && <GameLogTable logs={gameLogs} group={group} />}
          </>
        )}

        {/* Compare — always visible */}
        <ComparePlayers
          defaultPlayerA={selectedPlayer}
          season={season}
          group={group}
        />
      </main>

      <footer className="border-t border-surface-border mt-12 py-6 text-center text-xs text-gray-600">
        DiamondIQ uses public data from statsapi.mlb.com. Unofficial educational project, not affiliated with MLB.
      </footer>
    </Layout>
  );
}
