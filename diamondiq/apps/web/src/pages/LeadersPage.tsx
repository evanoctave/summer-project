import { useState, useEffect } from 'react';
import {useNavigate} from 'react-router-dom';
import { getLeaders } from '../lib/api';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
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

const AVATAR_URL = (id: number) => `https://img.mlbstatic.com/mlb-photos/image/upload/w_213,
  q_auto:best/v1/people/${id}/headshot/silo/current.png`

  export default function LeadersPage({ season }: { season: string }) {
    const navigate = useNavigate()
    const [group, setGroup] = useState<StatGroup>('hitting')
    const [stat, setStat] = useState('avg')
    const [leaders, setLeaders] = useState<LeaderEntry[]>([])
const [isLoading, setIsLoading] = useState(false)
const [error, setError] = useState<string | null>(null)

     useEffect(() => {
        let cancelled = false
        setIsLoading(true)
        setError(null)

        getLeaders(group, stat, season)
            .then((data) => { if (!cancelled) setLeaders(data.leaders) })
                .catch((err: unknown) => {
                    if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load leaders.')
                 })
            .finally(() => {
                if (!cancelled) setIsLoading(false)
             })
                })
            })
     })
  }