import type { StatGroup, PerformanceStatus } from './types'

export type PlayerType = 'Pitcher' | 'Two-Way Player' | 'Designated Hitter' | 'Position Player'

// MLB's primaryPosition abbreviation for anyone who throws for a living.
const PITCHER_ABBRS = new Set(['P', 'SP', 'RP', 'CP', 'LHP', 'RHP'])

export function playerType(positionAbbr?: string): PlayerType {
  if (!positionAbbr) return 'Position Player'
  if (positionAbbr === 'TWP') return 'Two-Way Player'
  if (PITCHER_ABBRS.has(positionAbbr)) return 'Pitcher'
  if (positionAbbr === 'DH') return 'Designated Hitter'
  return 'Position Player'
}

/**
 * The site-wide Hitting/Pitching toggle can't apply to everyone: a pitcher has
 * no batting line to be cold in, and a DH has no ERA. Only two-way players
 * actually have both, so only they follow the toggle.
 */
export function resolveStatGroup(positionAbbr: string | undefined, requested: StatGroup): StatGroup {
  const type = playerType(positionAbbr)
  if (type === 'Two-Way Player') return requested
  return type === 'Pitcher' ? 'pitching' : 'hitting'
}

/** Same bands as the API, for places that only have the number. */
export function getHotColdStatusClient(score: number): PerformanceStatus {
  if (score >= 80) return 'Hot'
  if (score >= 60) return 'Warm'
  if (score >= 40) return 'Neutral'
  if (score >= 20) return 'Cold'
  return 'Ice Cold'
}
