import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getLeaders } from '../lib/api'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import type { LeaderEntry, StatGroup } from '../lib/types'

const HITTING_STATS = [
  { label: 'AVG', value: 'avg' },
  { label: 'HR', value: 'homeRuns' },
  { label: 'RBI', value: 'rbi' },
  { label: 'OPS', value: 'ops' },
]

const PITCHING_STATS = [
  { label: 'ERA', value: 'era' },
  { label: 'K', value: 'strikeOuts' },
  { label: 'WHIP', value: 'whip' },
]

const DIVISIONS = ['All MLB', 'AL East', 'AL Central', 'AL West', 'NL East', 'NL Central', 'NL West']

const AVATAR_URL = (id: number) =>
  `https://img.mlbstatic.com/mlb-photos/image/upload/w_213,q_auto:best/v1/people/${id}/headshot/silo/current.png`

export default function LeadersPage({ season }: { season: string }) {
  const navigate = useNavigate()
  const [group, setGroup] = useState<StatGroup>('hitting')
  const [stat, setStat] = useState('avg')
  const [division, setDivision] = useState('All MLB')
  const [leaders, setLeaders] = useState<LeaderEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    getLeaders(group, stat, season, division)
      .then((data) => { if (!cancelled) setLeaders(data.leaders) })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load leaders.')
      })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [group, stat, season, division])

  function handleGroupChange(next: StatGroup) {
    setGroup(next)
    setStat(next === 'hitting' ? 'avg' : 'era')
  }

  const statOptions = group === 'hitting' ? HITTING_STATS : PITCHING_STATS
  const activeStat = statOptions.find((s) => s.value === stat)

  const tabClass = (g: StatGroup) =>
    `px-6 py-3 text-sm font-semibold capitalize transition-colors duration-150 border-b-2 -mb-px ${group === g ? 'border-accent text-accent' : 'border-transparent text-ink-muted hover:text-ink'}`

  const pillClass = (s: string) =>
    `px-5 py-2 rounded-full text-sm font-semibold transition-all duration-150 border ${stat === s ? 'bg-accent text-white border-accent' : 'bg-canvas-card text-ink-secondary border-border hover:border-border-strong'}`

  const divPillClass = (d: string) =>
    `px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 border ${division === d ? 'bg-accent text-white border-accent' : 'bg-canvas-card text-ink-muted border-border hover:border-border-strong hover:text-ink-secondary'}`

  return (
    <div className="max-w-8xl mx-auto px-5 sm:px-8 py-10">
      <div className="mb-6 animate-rise">
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink leading-none">
          League Leaders
        </h1>
        <p className="text-sm text-ink-muted mt-2">{season} season · top 20 qualified</p>
      </div>

      <div className="card p-6">
        {/* Tabs + stat pills */}
        <div className="flex 
  flex-col sm:flex-row 
  sm:items-end 
  sm:justify-between border-b 
  border-border mb-4">
          <div className="flex">
            {(['hitting', 'pitching'] as StatGroup[]).map((g) => (
              <button key={g} onClick={() => handleGroupChange(g)} className={tabClass(g)}>
                {g}
              </button>
            ))}
          </div>
          <div className="flex gap-2 py-3 flex-wrap">
            {statOptions.map((s) => (
              <button key={s.value} onClick={() => setStat(s.value)} className={pillClass(s.value)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Division pills */}
        <div className="flex flex-wrap gap-2 mb-5">
          {DIVISIONS.map((d) => (
            <button key={d} onClick={() => setDivision(d)} className={divPillClass(d)}>
              {d}
            </button>
          ))}
        </div>

        {isLoading && <LoadingState message="Loading leaders..." />}

        {!isLoading && error && (
          <ErrorState message={error} onRetry={() => setStat(stat)} />
        )}

        {!isLoading && !error && (
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-border">
                <th className="text-left py-2 px-3 text-2xs uppercase tracking-widest text-ink-muted font-semibold w-10">#</th>
                <th className="text-left py-2 px-3 text-2xs uppercase tracking-widest text-ink-muted font-semibold">Player</th>
                <th className="text-right py-2 px-3 text-2xs uppercase tracking-widest text-accent font-semibold">{activeStat?.label} ↓</th>
              </tr>
            </thead>
            <tbody>
              {leaders.map((entry) => (
                <tr key={entry.playerId} onClick={() => navigate(`/player/${entry.playerId}`)} className="border-b border-border/50 cursor-pointer hover:bg-canvas-raised transition-colors duration-100">
                  <td className="py-3 px-3 font-display text-base font-bold text-ink-muted tabular-nums">{entry.rank}</td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={AVATAR_URL(entry.playerId)}
                        alt={entry.name}
                        className="w-10 h-10 rounded-full object-cover object-top bg-canvas-raised border border-border"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                      />
                      <div>
                        <div className="font-semibold text-ink text-sm">{entry.name}</div>
                        <div className="text-xs text-ink-muted">{entry.team} · {entry.position}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-display font-bold text-accent text-2xl tabular-nums">
                    {entry.value}
                  </td>
                </tr>
              ))}
              {leaders.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-ink-muted text-sm">No qualified players found for this filter.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
