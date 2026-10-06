import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getLeaders, getLeaderStatsMenu } from '../lib/api'
import { SkeletonTable } from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import Tabs from '../components/Tabs'
import Segmented from '../components/Segmented'
import Headshot from '../components/Headshot'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { teamColor } from '../lib/teamColors'
import type { LeaderEntry, LeaderStatsMenu, StatGroup } from '../lib/types'

const FALLBACK_MENU: LeaderStatsMenu = {
  hitting: [
    { value: 'avg', label: 'AVG' }, { value: 'homeRuns', label: 'HR' }, { value: 'rbi', label: 'RBI' }, { value: 'ops', label: 'OPS' },
  ],
  pitching: [
    { value: 'era', label: 'ERA' }, { value: 'strikeOuts', label: 'K' }, { value: 'whip', label: 'WHIP' },
  ],
  divisions: ['All MLB', 'AL East', 'AL Central', 'AL West', 'NL East', 'NL Central', 'NL West'],
}

const parseVal = (v: string) => parseFloat(v.replace(/^\./, '0.')) || 0

export default function LeadersPage({ season }: { season: string }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [menu, setMenu] = useState<LeaderStatsMenu>(FALLBACK_MENU)
  const group = (params.get('group') as StatGroup) || 'hitting'
  const stat = params.get('stat') || (group === 'hitting' ? 'avg' : 'era')
  const division = params.get('division') || 'All MLB'
  const limit = Number(params.get('limit')) === 50 ? 50 : 20
  const [leaders, setLeaders] = useState<LeaderEntry[]>([])
  const [label, setLabel] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useDocumentTitle(`${season} League Leaders`)

  const update = (patch: Record<string, string>) =>
    setParams((p) => { Object.entries(patch).forEach(([k, v]) => p.set(k, v)); return p }, { replace: true })

  useEffect(() => {
    getLeaderStatsMenu().then(setMenu).catch(() => { /* keep fallback */ })
  }, [])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setError(null)
    getLeaders(group, stat, season, division, limit)
      .then((data) => { if (!cancelled) { setLeaders(data.leaders); setLabel(data.label) } })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load leaders.')
      })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [group, stat, season, division, limit, reloadKey])

  function handleGroupChange(next: StatGroup) {
    update({ group: next, stat: next === 'hitting' ? 'avg' : 'era' })
  }

  const statOptions = group === 'hitting' ? menu.hitting : menu.pitching
  const activeStat = statOptions.find((s) => s.value === stat)
  const max = leaders.length > 0 ? Math.max(...leaders.map((l) => parseVal(l.value))) : 0
  const lowerIsBetter = ['era', 'whip', 'bbPer9', 'oppAvg'].includes(stat)
  const min = leaders.length > 0 ? Math.min(...leaders.map((l) => parseVal(l.value))) : 0
  const barWidth = (v: string) => {
    const n = parseVal(v)
    if (max === 0) return 0
    if (lowerIsBetter) return max === min ? 100 : Math.max(8, (1 - (n - min) / (max - min)) * 100 * 0.9 + 10)
    return Math.max(8, (n / max) * 100)
  }

  return (
    <div className="max-w-8xl mx-auto px-5 sm:px-8 py-10">
      <div className="mb-6 animate-rise">
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink leading-none">
          League Leaders
        </h1>
        <p className="text-sm text-ink-muted mt-2">{season} season · qualified players · {division}</p>
      </div>

      <div className="card overflow-hidden animate-rise" style={{ animationDelay: '80ms' }}>
        <div className="px-6 pt-4">
          <Tabs
            tabs={[{ key: 'hitting', label: 'Hitting' }, { key: 'pitching', label: 'Pitching' }]}
            value={group}
            onChange={handleGroupChange}
          />
        </div>

        <div className="px-6 py-4 flex flex-col gap-3 border-b border-border">
          <div className="flex gap-2 flex-wrap" role="group" aria-label="Stat">
            {statOptions.map((s) => (
              <button key={s.value} onClick={() => update({ stat: s.value })} aria-pressed={stat === s.value} className="pill">
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2 flex-wrap items-center justify-between">
            <div className="flex gap-2 flex-wrap" role="group" aria-label="Division">
              {menu.divisions.map((d) => (
                <button key={d} onClick={() => update({ division: d })} aria-pressed={division === d} className="pill text-2xs py-1 px-3">
                  {d}
                </button>
              ))}
            </div>
            <Segmented
              options={[{ value: '20', label: 'Top 20' }, { value: '50', label: 'Top 50' }]}
              value={String(limit)}
              onChange={(v) => update({ limit: v })}
              ariaLabel="How many"
            />
          </div>
        </div>

        {isLoading && <div className="p-4"><SkeletonTable rows={10} cols={4} /></div>}

        {!isLoading && error && (
          <div className="p-6"><ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} /></div>
        )}

        {!isLoading && !error && (
          <table className="w-full stagger-rows" key={`${group}-${stat}-${division}-${limit}`}>
            <thead>
              <tr className="border-b-2 border-border bg-canvas">
                <th className="text-left py-2.5 px-4 text-2xs uppercase tracking-widest text-ink-muted font-semibold w-12">#</th>
                <th className="text-left py-2.5 px-3 text-2xs uppercase tracking-widest text-ink-muted font-semibold">Player</th>
                <th className="text-right py-2.5 px-5 text-2xs uppercase tracking-widest text-accent font-semibold">{activeStat?.label ?? label}</th>
              </tr>
            </thead>
            <tbody>
              {leaders.map((entry, i) => {
                const team = teamColor(entry.teamId ?? undefined)
                const first = i === 0
                return (
                  <tr
                    key={`${entry.playerId}-${entry.rank}`}
                    onClick={() => navigate(`/player/${entry.playerId}`)}
                    className={`border-b border-border/50 cursor-pointer hover:bg-canvas-raised transition-colors duration-150 ${first ? 'bg-accent-light/40' : ''}`}
                    style={{ ['--i' as string]: Math.min(i, 24) }}
                  >
                    <td className={`py-2.5 px-4 font-display text-xl font-bold tabular-nums ${first ? 'text-accent' : 'text-ink-muted'}`}>{entry.rank}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-3">
                        <Headshot
                          id={entry.playerId}
                          name={entry.name}
                          sizeClass="w-10 h-10"
                          className="bg-canvas-raised border border-border"
                          fallback={<span className="text-2xs font-bold text-white w-full h-full flex items-center justify-center" style={{ backgroundColor: team.dark }}>{team.abbr}</span>}
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-ink text-sm truncate">{entry.name}</div>
                          <div className="text-xs text-ink-muted flex items-center gap-1.5">
                            <span className="font-display font-bold" style={{ color: team.dark }}>{entry.team}</span>
                            <span>·</span>
                            <span>{entry.position}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-5 text-right">
                      <div className="relative inline-block min-w-[120px] sm:min-w-[180px]">
                        <span
                          className="absolute right-0 top-1/2 -translate-y-1/2 h-7 rounded-md bar-fill bar-fill-right"
                          style={{ width: `${barWidth(entry.value)}%`, backgroundColor: first ? '#D6EDE2' : '#EEF2EC', ['--bar-delay' as string]: `${i * 30}ms` }}
                          aria-hidden
                        />
                        <span className={`relative font-display font-bold text-2xl tabular-nums pr-2 ${first ? 'text-accent' : 'text-ink'}`}>
                          {entry.value}
                        </span>
                      </div>
                    </td>
                  </tr>
                )
              })}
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
