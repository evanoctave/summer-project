import { useState, useCallback, useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import PlayerBanner, { SlashStat } from '../components/PlayerBanner'
import StatStrip, { StripStat } from '../components/StatStrip'
import TrendChart from '../components/TrendChart'
import GameLogTable from '../components/GameLogTable'
import HotColdPanel from '../components/HotColdPanel'
import CareerTable from '../components/CareerTable'
import SplitsPanel from '../components/SplitsPanel'
import Tabs from '../components/Tabs'
import { SkeletonProfile, SkeletonCard, SkeletonTable, SkeletonPanel } from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import AdvancedMetricsPanel from '../components/AdvancedMetricsPanel'
import NotFoundPage from './NotFoundPage'
import Reveal from '../components/motion/Reveal'
import * as api from '../lib/api'
import { fmt } from '../lib/formatters'
import { teamColor } from '../lib/teamColors'
import { resolveStatGroup } from '../lib/playerType'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import type {
    PlayerSeasonStats,
    HittingStats,
    PitchingStats,
    PlayerGameLogs,
    StatGroup,
    PlayerAnalysis,
    PlayerCareer,
    PlayerSplits,
    PlayerProfile as PlayerProfileType,
} from '../lib/types'
import { useWatchlist } from '../lib/useWatchlist'

// MLB's "modern era" cutoff — stat categories are reliable this far back.
const FIRST_SEASON = 1901
const PLAYER_SEASONS = Array.from(
    { length: new Date().getFullYear() - FIRST_SEASON + 1 },
    (_, i) => String(new Date().getFullYear() - i)
)

type Tab = 'overview' | 'career' | 'splits' | 'gamelog'
const TABS: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'career', label: 'Career' },
    { key: 'splits', label: 'Splits' },
    { key: 'gamelog', label: 'Game Log' },
]

export default function PlayerPage({ season, group }: { season: string, group: StatGroup }) {
    const { playerId } = useParams()
    const [params, setParams] = useSearchParams()
    const { isWatched, toggle } = useWatchlist()

    const tab = (params.get('tab') as Tab) || 'overview'
    const setTab = (t: Tab) => setParams((p) => { p.set('tab', t); return p }, { replace: true })

    const [viewSeason, setViewSeason] = useState(season)
    const [profile, setProfile] = useState<PlayerProfileType | null>(null)
    const [stats, setStats] = useState<PlayerSeasonStats | null>(null)
    const [gameLogs, setGameLogs] = useState<PlayerGameLogs | null>(null)
    const [analysis, setAnalysis] = useState<PlayerAnalysis | null>(null)
    const [career, setCareer] = useState<PlayerCareer | null>(null)
    const [splits, setSplits] = useState<PlayerSplits | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [tabLoading, setTabLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [notFound, setNotFound] = useState(false)
    // The group actually shown: a pitcher never gets a batting analysis.
    const [shownGroup, setShownGroup] = useState<StatGroup>(group)

    useDocumentTitle(profile ? `${profile.fullName} · ${viewSeason}` : null)

    // Landing on a (new) player resets to the header's current season rather
    // than carrying over whatever historical year the last player was viewed at.
    useEffect(() => {
        setViewSeason(season)
    }, [playerId, season])

    const loadPlayerData = useCallback(async (id: number, s: string, requested: StatGroup) => {
        setIsLoading(true)
        setError(null)
        setNotFound(false)
        setStats(null)
        setGameLogs(null)
        setAnalysis(null)
        setCareer(null)
        setSplits(null)

        try {
            const profileData = await api.getPlayerProfile(id)
            const g = resolveStatGroup(profileData.primaryPosition?.abbreviation, requested)
            setShownGroup(g)

            const [statsData, logsData, analysisData] = await Promise.all([
                api.getPlayerStats(id, s, g),
                api.getPlayerGameLogs(id, s, g, 15),
                api.getPlayerAnalysis(id, s, g),
            ])
            setProfile(profileData)
            setStats(statsData)
            setGameLogs(logsData)
            setAnalysis(analysisData)
        } catch (err: unknown) {
            if (err instanceof api.ApiError && err.status === 404) {
                setNotFound(true)
            } else {
                setError(err instanceof Error ? err.message : 'Failed to load player data.')
            }
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        if (playerId) {
            const numericPlayerId = Number(playerId)
            if (!Number.isNaN(numericPlayerId)) {
                loadPlayerData(numericPlayerId, viewSeason, group as StatGroup)
            } else {
                setNotFound(true)
                setIsLoading(false)
            }
        }
    }, [playerId, viewSeason, group, loadPlayerData])

    // Career and splits are fetched the first time their tab is opened.
    useEffect(() => {
        if (!profile || isLoading) return
        const id = profile.id
        let cancelled = false
        if (tab === 'career' && !career) {
            setTabLoading(true)
            api.getPlayerCareer(id, shownGroup)
                .then((c) => { if (!cancelled) setCareer(c) })
                .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load career.') })
                .finally(() => { if (!cancelled) setTabLoading(false) })
        }
        if (tab === 'splits' && !splits) {
            setTabLoading(true)
            api.getPlayerSplits(id, viewSeason, shownGroup)
                .then((s) => { if (!cancelled) setSplits(s) })
                .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load splits.') })
                .finally(() => { if (!cancelled) setTabLoading(false) })
        }
        if (tab === 'gamelog' && gameLogs && gameLogs.total > gameLogs.logs.length && gameLogs.logs.length <= 15) {
            loadAllLogs()
        }
        return () => { cancelled = true }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab, profile, isLoading, shownGroup, viewSeason])

    const loadAllLogs = async () => {
        if (!profile) return
        setLoadingMore(true)
        try {
            const all = await api.getPlayerGameLogs(profile.id, viewSeason, shownGroup, 200)
            setGameLogs(all)
        } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'Failed to load game log.')
        } finally {
            setLoadingMore(false)
        }
    }

    if (notFound) return <NotFoundPage />

    const hittingStats = stats?.group === 'hitting' ? (stats.stats as HittingStats) : null
    const pitchingStats = stats?.group === 'pitching' ? (stats.stats as PitchingStats) : null
    const hasSeason = stats?.hasData ?? false

    // The slash line keeps baseball's own convention: three rate stats, one unit.
    const slash: SlashStat[] = !hasSeason ? [] : hittingStats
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

    const strip: StripStat[] = !hasSeason ? [] : hittingStats
        ? [
            { label: 'OPS', value: fmt(hittingStats.ops, '—'), title: 'On-base plus slugging' },
            { label: 'G', value: hittingStats.gamesPlayed, title: 'Games' },
            { label: 'PA', value: hittingStats.plateAppearances, title: 'Plate appearances' },
            { label: 'R', value: hittingStats.runs, title: 'Runs' },
            { label: 'H', value: hittingStats.hits, title: 'Hits' },
            { label: 'HR', value: hittingStats.homeRuns, title: 'Home runs' },
            { label: 'RBI', value: hittingStats.rbi, title: 'Runs batted in' },
            { label: 'SB', value: hittingStats.stolenBases, title: 'Stolen bases' },
        ]
        : pitchingStats
            ? [
                { label: 'W-L', value: `${pitchingStats.wins}-${pitchingStats.losses}`, title: 'Wins-Losses' },
                { label: 'G', value: pitchingStats.gamesPlayed, title: 'Games' },
                { label: 'GS', value: pitchingStats.gamesStarted, title: 'Games started' },
                { label: 'SV', value: pitchingStats.saves, title: 'Saves' },
                { label: 'K', value: pitchingStats.strikeOuts, title: 'Strikeouts' },
                { label: 'BB', value: pitchingStats.baseOnBalls, title: 'Walks' },
                { label: 'K/9', value: fmt(pitchingStats.kPer9, '—'), title: 'Strikeouts per nine innings' },
                { label: 'OPP AVG', value: fmt(pitchingStats.avg, '—'), title: 'Opponent batting average' },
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
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <SkeletonPanel lines={6} />
                        <SkeletonPanel lines={6} />
                    </div>
                </>
            )}

            {!isLoading && error && !profile && (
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

            {!isLoading && profile && (
                <div className="flex flex-col gap-5">
                    <PlayerBanner
                        profile={profile}
                        slash={slash}
                        analysis={hasSeason ? analysis : null}
                        season={viewSeason}
                        isWatched={isWatched(profile.id)}
                        onToggleWatch={() => toggle({
                            playerId: profile.id,
                            name: profile.fullName,
                            team: profile.currentTeam?.name ?? '—',
                            position: profile.primaryPosition?.abbreviation ?? '—',
                            teamId: profile.currentTeam?.id,
                        })}
                    />

                    {/* Season + tabs rail */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 animate-rise" style={{ animationDelay: '120ms' }}>
                        <Tabs tabs={TABS} value={tab} onChange={setTab} accent={accent} className="flex-1" />
                        <div className="flex items-center gap-3 pb-1">
                            <span className="eyebrow">{shownGroup === 'hitting' ? 'Hitting' : 'Pitching'}</span>
                            <select
                                value={viewSeason}
                                onChange={(e) => { setViewSeason(e.target.value); setSplits(null) }}
                                aria-label="Select season"
                                className="eyebrow bg-transparent border border-border rounded-lg px-2 py-1 cursor-pointer hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-accent/30 transition-colors"
                            >
                                {PLAYER_SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                    </div>

                    {error && <ErrorState message={error} onRetry={() => setError(null)} />}

                    {tab === 'overview' && (
                        <div key="overview" className="flex flex-col gap-5 page-enter">
                            {!hasSeason && (
                                <div className="card p-6 text-sm text-ink-secondary">
                                    No {viewSeason} {shownGroup} record for {profile.fullName}. Try another season, or open the Career tab.
                                </div>
                            )}

                            {strip.length > 0 && <StatStrip stats={strip} accent={accent} />}

                            {stats && hasSeason && (
                                <div className="animate-rise" style={{ animationDelay: '140ms' }}>
                                    <AdvancedMetricsPanel stats={stats.stats} group={shownGroup} accent={accent} />
                                </div>
                            )}

                            {analysis && hasSeason && (
                                <div
                                    className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-rise"
                                    style={{ animationDelay: '200ms' }}
                                >
                                    <HotColdPanel analysis={analysis} accent={accent} />
                                    <TrendChart data={analysis.chartData} group={shownGroup} accent={accent} />
                                </div>
                            )}

                            {gameLogs && hasSeason && (
                                <Reveal>
                                    <GameLogTable logs={gameLogs} group={shownGroup} onLoadAll={() => setTab('gamelog')} />
                                </Reveal>
                            )}
                        </div>
                    )}

                    {tab === 'career' && (
                        <div key="career" className="page-enter">
                            {tabLoading && !career ? <SkeletonTable rows={10} cols={12} /> : career && (
                                <CareerTable
                                    career={career}
                                    accent={accent}
                                    onSelectSeason={(s) => { setViewSeason(s); setSplits(null); setTab('overview') }}
                                />
                            )}
                        </div>
                    )}

                    {tab === 'splits' && (
                        <div key="splits" className="page-enter">
                            {tabLoading && !splits ? (
                                <div className="flex flex-col gap-5">
                                    <SkeletonTable rows={2} cols={10} />
                                    <SkeletonTable rows={2} cols={10} />
                                    <SkeletonTable rows={6} cols={10} />
                                </div>
                            ) : splits && <SplitsPanel splits={splits} accent={accent} />}
                        </div>
                    )}

                    {tab === 'gamelog' && gameLogs && (
                        <div key="gamelog" className="page-enter">
                            <GameLogTable logs={gameLogs} group={shownGroup} onLoadAll={loadAllLogs} loadingMore={loadingMore} />
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
