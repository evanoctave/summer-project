import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { getStandings } from '../lib/api'
import { SkeletonTable } from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import Segmented from '../components/Segmented'
import Reveal from '../components/motion/Reveal'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { teamColor } from '../lib/teamColors'
import { fmtSigned } from '../lib/formatters'
import type { TeamStanding } from '../lib/types'

const DIVISION_ORDER = [
  'American League East',
  'American League Central',
  'American League West',
  'National League East',
  'National League Central',
  'National League West',
]

const DIVISION_LABELS: Record<string, string> = {
  'American League East':    'AL East',
  'American League Central': 'AL Central',
  'American League West':    'AL West',
  'National League East':    'NL East',
  'National League Central': 'NL Central',
  'National League West':    'NL West',
}

const LOGO_URL = (id: number) => `https://www.mlbstatic.com/team-logos/${id}.svg`

const CLINCH: Record<string, string> = {
  x: 'Clinched playoff berth',
  y: 'Clinched division',
  z: 'Clinched best league record',
  w: 'Clinched wild card',
  e: 'Eliminated',
}

function streakClass(s: string) {
  if (s.startsWith('W')) return 'text-hot-text'
  if (s.startsWith('L')) return 'text-cold-text'
  return 'text-ink-muted'
}

function StandingsTable({ title, teams, onPick, wildcard }: { title: string; teams: TeamStanding[]; onPick: (id: number) => void; wildcard?: boolean }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-3 border-b border-border bg-canvas/40 flex items-center justify-between">
        <h3 className="eyebrow">{title}</h3>
        {wildcard && <span className="text-2xs text-ink-muted">Top 3 non-division winners qualify</span>}
      </div>
      <div className="overflow-x-auto">
        <table className="data-table stagger-rows">
          <thead>
            <tr>
              <th className="min-w-[180px]">Team</th>
              <th title="Wins">W</th>
              <th title="Losses">L</th>
              <th title="Winning percentage">PCT</th>
              <th title={wildcard ? 'Wild card games back' : 'Games back'}>GB</th>
              <th title="Last ten games">L10</th>
              <th title="Current streak">STRK</th>
              <th title="Home record">HOME</th>
              <th title="Away record">AWAY</th>
              <th title="Runs scored">RS</th>
              <th title="Runs allowed">RA</th>
              <th title="Run differential">DIFF</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((t, i) => {
              const color = teamColor(t.teamId)
              const gb = wildcard ? t.wildCardGamesBack : t.gamesBack
              return (
                <tr
                  key={t.teamId}
                  onClick={() => onPick(t.teamId)}
                  className={`cursor-pointer bg-white ${wildcard && i === 3 ? 'border-t-2 border-dashed border-border-strong' : ''}`}
                  style={{ ['--i' as string]: i }}
                >
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="w-1 h-7 rounded-full flex-shrink-0" style={{ backgroundColor: color.bright }} aria-hidden />
                      <img src={LOGO_URL(t.teamId)} alt="" className="w-7 h-7 object-contain flex-shrink-0" loading="lazy"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink text-sm leading-tight truncate">{t.teamName}</p>
                        {t.clinch && (
                          <p className="text-2xs text-ink-muted leading-tight" title={CLINCH[t.clinch] ?? t.clinch}>
                            <span className="font-bold text-accent">{t.clinch}</span> · {CLINCH[t.clinch] ?? ''}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="font-semibold text-ink">{t.wins}</td>
                  <td>{t.losses}</td>
                  <td className="font-mono">{t.pct}</td>
                  <td>{gb === '-' ? '—' : gb}</td>
                  <td>{t.lastTen}</td>
                  <td className={`font-semibold ${streakClass(t.streak)}`}>{t.streak}</td>
                  <td>{t.home}</td>
                  <td>{t.away}</td>
                  <td>{t.runsScored}</td>
                  <td>{t.runsAllowed}</td>
                  <td className={`font-semibold ${t.runDifferential > 0 ? 'text-hot-text' : t.runDifferential < 0 ? 'text-cold-text' : ''}`}>
                    {fmtSigned(t.runDifferential)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function TeamsPage({ season }: { season: string }) {
  const navigate = useNavigate()
  const [teams, setTeams] = useState<TeamStanding[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<'division' | 'wildcard' | 'league'>('division')
  const [reloadKey, setReloadKey] = useState(0)

  useDocumentTitle(`${season} Standings`)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    getStandings(season)
      .then((data) => { if (!cancelled) setTeams(data.teams) })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load standings.')
      })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [season, reloadKey])

  const byDivision = DIVISION_ORDER.map((div) => ({
    name: div,
    teams: teams.filter((t) => t.divisionName === div).sort((a, b) => Number(a.divisionRank) - Number(b.divisionRank)),
  }))

  const pctNum = (t: TeamStanding) => parseFloat(String(t.pct).replace(/^\./, '0.')) || 0
  const leagueSorted = (lg: 'AL' | 'NL') => teams.filter((t) => t.league === lg).sort((a, b) => pctNum(b) - pctNum(a))
  const wildcardSorted = (lg: 'AL' | 'NL') => teams
    .filter((t) => t.league === lg && t.divisionRank !== '1')
    .sort((a, b) => pctNum(b) - pctNum(a))

  const pick = (id: number) => navigate(`/teams/${id}`)

  return (
    <div className="max-w-8xl mx-auto px-5 sm:px-8 py-10">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-rise">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink leading-none">
            Standings
          </h1>
          <p className="text-sm text-ink-muted mt-2">{season} regular season · pick a club for its roster, schedule and team stats</p>
        </div>
        <Segmented
          options={[{ value: 'division', label: 'Division' }, { value: 'wildcard', label: 'Wild Card' }, { value: 'league', label: 'League' }]}
          value={view}
          onChange={setView}
          ariaLabel="Standings view"
        />
      </div>

      {isLoading && (
        <div className="flex flex-col gap-5">
          <SkeletonTable rows={5} cols={10} />
          <SkeletonTable rows={5} cols={10} />
        </div>
      )}

      {!isLoading && error && (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      )}

      {!isLoading && !error && (
        <>
          {/* Logo grid — the quick picker */}
          <div className="card p-5 mb-6 animate-rise" style={{ animationDelay: '60ms' }}>
            <div className="grid grid-cols-6 sm:grid-cols-10 lg:grid-cols-15 gap-2">
              {teams.slice().sort((a, b) => a.teamName.localeCompare(b.teamName)).map((t, i) => (
                <button
                  key={t.teamId}
                  onClick={() => pick(t.teamId)}
                  title={`${t.teamName} · ${t.wins}-${t.losses}`}
                  className="group aspect-square rounded-xl border border-transparent hover:border-border hover:bg-canvas transition-all duration-200 flex items-center justify-center p-1.5 animate-scale-in"
                  style={{ animationDelay: `${i * 18}ms` }}
                >
                  <img src={LOGO_URL(t.teamId)} alt={t.teamName} className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-110" loading="lazy"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                </button>
              ))}
            </div>
          </div>

          <div key={view} className="page-enter">
            {view === 'division' && (
              <div className="grid grid-cols-1 2xl:grid-cols-2 gap-5">
                {byDivision.map(({ name, teams: divTeams }, i) => (
                  <Reveal key={name} delay={i * 40}>
                    <StandingsTable title={DIVISION_LABELS[name] ?? name} teams={divTeams} onPick={pick} />
                  </Reveal>
                ))}
              </div>
            )}
            {view === 'wildcard' && (
              <div className="grid grid-cols-1 2xl:grid-cols-2 gap-5">
                <Reveal><StandingsTable title="AL Wild Card" teams={wildcardSorted('AL')} onPick={pick} wildcard /></Reveal>
                <Reveal delay={60}><StandingsTable title="NL Wild Card" teams={wildcardSorted('NL')} onPick={pick} wildcard /></Reveal>
              </div>
            )}
            {view === 'league' && (
              <div className="grid grid-cols-1 2xl:grid-cols-2 gap-5">
                <Reveal><StandingsTable title="American League" teams={leagueSorted('AL')} onPick={pick} /></Reveal>
                <Reveal delay={60}><StandingsTable title="National League" teams={leagueSorted('NL')} onPick={pick} /></Reveal>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
