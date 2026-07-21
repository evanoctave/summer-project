import { useState, useCallback, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import PlayerBanner, { SlashStat } from '../components/PlayerBanner'
import StatStrip, { StripStat } from '../components/StatStrip'
import TrendChart from '../components/TrendChart'
import GameLogTable from '../components/GameLogTable'
import HotColdPanel from '../components/HotColdPanel'
import LoadingState, { SkeletonProfile, SkeletonCard } from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import AdvancedMetricsPanel from '../components/AdvancedMetricsPanel'
import * as api from '../lib/api'
import { fmt } from '../lib/formatters'
import { teamColor } from '../lib/teamColors'
import { resolveStatGroup } from '../lib/playerType'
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

// MLB's "modern era" cutoff — stat categories are reliable this far back.
const FIRST_SEASON = 1901
const PLAYER_SEASONS = Array.from(
    { length: new Date().getFullYear() - FIRST_SEASON + 1 },
    (_, i) => String(new Date().getFullYear() - i)
)

export default function PlayerPage({ season, group }: { season: string, group: StatGroup }) {
    const { playerId } = useParams()
    const { isWatched, toggle } = useWatchlist()

    const [viewSeason, setViewSeason] = useState(season)
    const [profile, setProfile] = useState<PlayerProfileType | null>(null)
    const [stats, setStats] = useState<PlayerSeasonStats | null>(null)
    const [gameLogs, setGameLogs] = useState<PlayerGameLogs | null>(null)
    const [analysis, setAnalysis] = useState<PlayerAnalysis | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    // The group actually shown: a pitcher never gets a batting analysis.
    const [shownGroup, setShownGroup] = useState<StatGroup>(group)

    // Landing on a (new) player resets to the header's current season rather
    // than carrying over whatever historical year the last player was viewed at.
    useEffect(() => {
        setViewSeason(season)
    }, [playerId])

    const loadPlayerData = useCallback(async (id: number, s: string, requested: StatGroup) => {
        setIsLoading(true)
        setError(null)
        setProfile(null)
        setStats(null)
        setGameLogs(null)
        setAnalysis(null)

        try {
            const profileData = await api.getPlayerProfile(id)
            const g = resolveStatGroup(profileData.primaryPosition?.abbreviation, requested)
            setShownGroup(g)

            const [statsData, logsData, analysisData] = await Promise.all([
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
                loadPlayerData(numericPlayerId, viewSeason, group as StatGroup)
            }
        }
    }, [playerId, viewSeason, group, loadPlayerData])

    const hittingStats = stats?.group === 'hitting' ? (stats.stats as HittingStats) : null
    const pitchingStats = stats?.group === 'pitching' ? (stats.stats as PitchingStats) : null

    // The slash line keeps baseball's own convention: three rate stats, one unit.
    const slash: SlashStat[] = hittingStats
        ? [
            { label: 'AVG', value: fmt(hittingStats.avg, '—') },
            { label: 'OBP', value: fmt(hittingStats.obp, '—') },
            { label: 'SLG', value: fmt(hittingStats.slg, '—') },
        ]
        : pitchingStats
            ? [
                { label: 'ERA', value: fmt(pitchingStats.era, '—') },
                { label: 'WHIP', value: fmt(pitchingStats.whip, '—') },
                { label: 'IP', value: fmt(pitchingStats.inningsPitched, '—') },
            ]
            : []

    const strip: StripStat[] = hittingStats
        ? [
            { label: 'OPS', value: fmt(hittingStats.ops, '—') },
            { label: 'G', value: hittingStats.gamesPlayed },
            { label: 'H', value: hittingStats.hits },
            { label: 'HR', value: hittingStats.homeRuns },
            { label: 'RBI', value: hittingStats.rbi },
            { label: 'SB', value: hittingStats.stolenBases },
        ]
        : pitchingStats
            ? [
                { label: 'W-L', value: `${pitchingStats.wins}-${pitchingStats.losses}` },
                { label: 'G', value: pitchingStats.gamesPlayed },
                { label: 'GS', value: pitchingStats.gamesStarted },
                { label: 'K', value: pitchingStats.strikeOuts },
                { label: 'BB', value: pitchingStats.baseOnBalls },
                { label: 'OPP AVG', value: fmt(pitchingStats.avg, '—') },
            ]
            : []

    // The chart takes the team's *dark* color, not its bright one: several teams
    // are red, and red already means "cold / bad" everywhere else in the app.
    const accent = teamColor(profile?.currentTeam?.id).dark

    return (
        <div className="max-w-8xl mx-auto px-5 sm:px-8 py-8 sm:py-10">

            {isLoading && (
                <>
                    <SkeletonProfile />
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-6">
                        {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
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
                            loadPlayerData(numericPlayerId, viewSeason, group as StatGroup)
                        }
                    }}
                />
            )}

            {!isLoading && !error && profile && (
                <div className="flex flex-col gap-5">
                    <PlayerBanner
                        profile={profile}
                        slash={slash}
                        analysis={analysis}
                        isWatched={isWatched(profile.id)}
                        onToggleWatch={() => toggle({
                            playerId: profile.id,
                            name: profile.fullName,
                            team: profile.currentTeam?.name ?? '—',
                            position: profile.primaryPosition?.abbreviation ?? '—',
                        })}
                    />

                    <div className="flex items-center gap-3">
                        <select
                            value={viewSeason}
                            onChange={(e) => setViewSeason(e.target.value)}
                            aria-label="Select season"
                            className="eyebrow bg-transparent border border-border rounded-lg px-2 py-0.5 cursor-pointer hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-accent/30"
                        >
                            {PLAYER_SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <span className="eyebrow">
                            {shownGroup === 'hitting' ? 'Hitting' : 'Pitching'}
                        </span>
                        <span className="h-px flex-1 bg-border" />
                    </div>

                    {strip.length > 0 && <StatStrip stats={strip} />}

                    {stats && (
                        <div className="animate-rise" style={{ animationDelay: '140ms' }}>
                            <AdvancedMetricsPanel stats={stats.stats} group={shownGroup} />
                        </div>
                    )}

                    {analysis && (
                        <div
                            className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-rise"
                            style={{ animationDelay: '200ms' }}
                        >
                            <HotColdPanel analysis={analysis} />
                            <TrendChart data={analysis.chartData} group={shownGroup} accent={accent} />
                        </div>
                    )}

                    {gameLogs && (
                        <div className="animate-rise" style={{ animationDelay: '260ms' }}>
                            <GameLogTable logs={gameLogs} group={shownGroup} />
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
