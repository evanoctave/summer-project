import { useNavigate } from 'react-router-dom'
import { getStandings } from '../lib/api'
import { useState, useEffect } from 'react'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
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

const LOGO_URL = (id: number) =>
  `https://www.mlbstatic.com/team-logos/${id}.svg`

function wlColor(wins: number, losses: number): string {
  if (wins > losses) return 'text-hot'
  if (wins < losses) return 'text-cold'
  return 'text-ink-muted'
}

function ordinal(rank: string): string {
  const n = parseInt(rank, 10)
  if (n === 1) return '1st'
  if (n === 2) return '2nd'
  if (n === 3) return '3rd'
  return `${n}th`
}

export default function TeamsPage({ season }: { season: string }) {
  const navigate = useNavigate()
  const [teams, setTeams] = useState<TeamStanding[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
  }, [season])

  const grouped = DIVISION_ORDER.map((div) => ({
    name: div,
    teams: teams.filter((t) => t.divisionName === div),
  }))

  return (
    <div className="max-w-8xl mx-auto px-5 sm:px-8 py-10">
      <div className="mb-6 animate-rise">
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink leading-none">
          Standings
        </h1>
        <p className="text-sm text-ink-muted mt-2">{season} season · pick a club to see its roster</p>
      </div>

      {isLoading && <LoadingState message="Loading standings..." />}

      {!isLoading && error && (
        <ErrorState message={error} onRetry={() => setError(null)} />
      )}

      {!isLoading && !error && (
        <div className="card p-6 space-y-6">
          {grouped.map(({ name, teams: divTeams }, idx) => (
            <div key={name}>
              {idx === 0 && (
                <h2 className="text-2xl font-bold text-ink mb-4" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>
                  American League
                </h2>
              )}
              {idx === 3 && (
                <h2 className="text-2xl font-bold text-ink mt-4 mb-4 pt-6 border-t border-border" style={{ fontFamily: "'Barlow Condensed', sans-serif" }}>
                  National League
                </h2>
              )}
              <div className="mb-4">
                <div className="text-2xs uppercase tracking-widest text-ink-muted font-semibold mb-3">
                  {DIVISION_LABELS[name] ?? name}
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {divTeams.map((team) => (
                    <div
                      key={team.teamId}
                      onClick={() => navigate(`/teams/${team.teamId}`)}
                      className="bg-canvas-card border border-border rounded-xl p-3 text-center cursor-pointer hover:bg-canvas-raised transition-colors duration-100"
                    >
                      <img
                        src={LOGO_URL(team.teamId)}
                        alt={team.teamName}
                        className="w-14 h-14 object-contain mx-auto mb-2"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                      />
                      <div className="font-semibold text-ink text-xs leading-tight mb-2">
                        {team.teamName}
                      </div>
                      <div className={`font-bold text-sm ${wlColor(team.wins, team.losses)}`}>
                        {team.wins}-{team.losses}
                      </div>
                      <div className="text-xs text-ink-secondary">{team.pct}</div>
                      <div className="text-xs text-ink-muted">{ordinal(team.divisionRank)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
