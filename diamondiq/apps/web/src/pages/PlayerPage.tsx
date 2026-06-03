import {useState, useCallback, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import PlayerProfile from '../components/PlayerProfile'
import StatCard from '../components/StatCard'
import TrendChart from '../components/TrendChart'
import GameLogTable from '../components/GameLogTable'
import HotColdPanel from '../components/HotColdPanel'
import LoadingState, { SkeletonProfile, SkeletonCard } from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import AdvancedMetricsPanel from '../components/AdvancedMetricsPanel'
import * as api from '../lib/api'
import { fmt } from '../lib/formatters'
import type {
    PlayerSeasonStats,
    HittingStats,
    PitchingStats,
    PlayerGameLogs,
    StatGroup,
    PlayerAnalysis,
    PlayerProfile as PlayerProfileType,
} from '../lib/types'
import { useWatchlist } from '../lib/useWatchlist'

export default function PlayerPage({season, group} : {season: string, group: StatGroup}) {
    const {playerId} = useParams()
    const { isWatched, toggle } = useWatchlist()

    const [profile, setProfile] = useState<PlayerProfileType | null>(null)
    const [stats, setStats] = useState<PlayerSeasonStats | null>(null)
    const [gameLogs, setGameLogs] = useState<PlayerGameLogs | null>(null)
    const [analysis, setAnalysis] = useState<PlayerAnalysis | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const loadPlayerData = useCallback(async (id: number, s: string, g: StatGroup) => {
        setIsLoading(true)
        setError(null)
        setProfile(null)
        setStats(null)
        setGameLogs(null)
        setAnalysis(null)

        try {
            const [profileData, statsData, logsData, analysisData] = await Promise.all([
                api.getPlayerProfile(id),
                api.getPlayerStats(id, s, g),
                api.getPlayerGameLogs(id, s, g),
                api.getPlayerAnalysis(id, s, g),
            ])
            setProfile(profileData)
            setStats(statsData)
            setGameLogs(logsData)
            setAnalysis(analysisData)
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Failed to load player data.')
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        if (playerId) {
            const numericPlayerId = Number(playerId)
            if (!Number.isNaN(numericPlayerId)) {
                loadPlayerData(numericPlayerId, season, group as StatGroup)
            }
        }
    }, [playerId, season, group])

    const hittingStats = stats?.group === 'hitting' ? (stats.stats as HittingStats) : null
    const pitchingStats = stats?.group === 'pitching' ? (stats.stats as PitchingStats) : null
    
    return (
        <div className="max-w-8xl mx-auto px-5 sm:px-8 py-10">

            {isLoading && (
                <>
                    <SkeletonProfile />
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
                        {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
                        </div>
                        <LoadingState message="Loading player data..." />
                        </>
            )}

            {!isLoading && error && (
                <ErrorState
                    message={error}
                    onRetry={() => {
                        const numericPlayerId = playerId ? Number(playerId) : NaN
                        if (!Number.isNaN(numericPlayerId)) {
                            loadPlayerData(numericPlayerId, season, group as StatGroup)
                        }
                    }}
                    />
            )}

            {!isLoading && !error && profile && (
                <>
                    <div className="flex items-center justify-between mb-4">
                        <p className="text-sm font-semibold text-ink-secondary">
                            {season} Season -{' '}
                            <span className="text-ink">{group === 'hitting' ? 'Hitting' : 'Pitching'}</span>
                        </p>
                    </div>

                    <PlayerProfile 
                    profile={profile}
                     isWatched={isWatched(profile.id)}
                     onToggleWatch={() => toggle({
                        playerId: profile.id,
                        name: profile.fullName,
                        team: profile.currentTeam?.name ?? '-',
                        position: profile.primaryPosition?.abbreviation ?? '-',
                     })} />

                    {stats && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-8">
                            {hittingStats && (
                                <>
                                    <StatCard label="AVG" value={fmt(hittingStats.avg)} highlight />
                                    <StatCard label="OBP" value={fmt(hittingStats.obp)} highlight />
                                    <StatCard label="SLG" value={fmt(hittingStats.slg)} highlight />
                                    <StatCard label="OPS" value={fmt(hittingStats.ops)} />
                                    <StatCard label="HR" value={hittingStats.homeRuns} />
                                    <StatCard label="RBI" value={hittingStats.rbi} />
                                    <StatCard label="K" value={hittingStats.strikeOuts} />
                                    <StatCard label="G" value={fmt(hittingStats.gamesPlayed)} />
                                    </>
                            )}
                            {pitchingStats && (
                                <>
                                    <StatCard label="ERA" value={fmt(pitchingStats.era)} highlight />
                                    <StatCard label="WHIP" value={fmt(pitchingStats.whip)} highlight />
                                    <StatCard label="W-L" value={`${pitchingStats.wins}-${pitchingStats.losses}`} />
                                    <StatCard label="IP" value={fmt(pitchingStats.inningsPitched)} />
                                    <StatCard label="OPP AVG" value={fmt(pitchingStats.avg)} />
                                    <StatCard label="K" value={pitchingStats.strikeOuts} highlight />
                                    <StatCard label="BB" value={pitchingStats.baseOnBalls} />
                                    <StatCard label="G" value={pitchingStats.gamesPlayed} />
                                    </>
                            )}
                        </div>
                    )}

                    {stats && (
                        <AdvancedMetricsPanel stats={stats.stats}
                        group={group} />
                    )}

                    {analysis && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                            <HotColdPanel analysis={analysis} />
                            <TrendChart data={analysis.chartData} group={group} />
                        </div>
                    )}

                    {gameLogs && <GameLogTable logs={gameLogs} group={group} />}
                    </>
            )}
        </div>
    )
    }