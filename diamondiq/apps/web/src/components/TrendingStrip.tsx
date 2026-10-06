import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Snowflake } from 'lucide-react';
import { getTrending } from '../lib/api';
import { teamColor } from '../lib/teamColors';
import type { TrendingPlayer, TrendingResponse } from '../lib/types';
import Headshot from './Headshot';
import ScoreRing from './ScoreRing';
import Stagger from './motion/Stagger';
import Segmented from './Segmented';

function Card({ p }: { p: TrendingPlayer }) {
  const team = teamColor(p.teamId ?? undefined);
  return (
    <Link
      to={`/player/${p.playerId}`}
      className="card-interactive p-4 flex items-center gap-3 min-w-0"
      style={{ borderTopColor: team.bright, borderTopWidth: 3 }}
    >
      <Headshot
        id={p.playerId}
        name={p.name}
        sizeClass="w-12 h-12"
        className="bg-canvas-raised ring-2 ring-white shadow-card flex-shrink-0"
        fallback={<span className="text-2xs font-bold text-white w-full h-full flex items-center justify-center" style={{ backgroundColor: team.dark }}>{team.abbr}</span>}
      />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-ink text-sm truncate leading-tight">{p.name}</p>
        <p className="text-2xs text-ink-muted mt-0.5">
          <span className="font-display font-bold" style={{ color: team.dark }}>{p.team}</span> · {p.position}
        </p>
        <p className="text-2xs text-ink-secondary mt-1 truncate tabular-nums">{p.line}</p>
      </div>
      <ScoreRing score={p.hotColdScore} status={p.status} trend={p.trend} size={48} showLabel={false} />
    </Link>
  );
}

export default function TrendingStrip({ season }: { season: string }) {
  const [data, setData] = useState<TrendingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [side, setSide] = useState<'hot' | 'cold'>('hot');

  useEffect(() => {
    let cancelled = false;
    getTrending(season)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load.'); });
    return () => { cancelled = true; };
  }, [season]);

  const list = data ? (side === 'hot' ? data.hot : data.cold) : [];

  return (
    <section>
      <div className="flex items-end justify-between gap-3 mb-4 flex-wrap">
        <div>
          <h2 className="eyebrow inline-flex items-center gap-1.5">
            {side === 'hot' ? <Flame size={13} strokeWidth={2.4} /> : <Snowflake size={13} strokeWidth={2.4} />}
            {side === 'hot' ? 'Hot right now' : 'Ice cold'}
          </h2>
          <p className="text-2xs text-ink-muted mt-1">
            Form score over the last 15 games among {data?.pool ?? '…'} qualified hitters and pitchers
            {data && ` · updated ${new Date(data.updatedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`}
          </p>
        </div>
        <Segmented
          options={[{ value: 'hot', label: '🔥 Hot' }, { value: 'cold', label: '🧊 Cold' }]}
          value={side}
          onChange={setSide}
          accent={side === 'hot' ? undefined : '#7F1D1D'}
          ariaLabel="Hot or cold"
        />
      </div>

      {error && <p className="text-sm text-cold-text">{error}</p>}

      {!data && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card p-4 flex items-center gap-3">
              <div className="skeleton w-12 h-12 rounded-full" />
              <div className="flex-1 flex flex-col gap-2"><div className="skeleton h-3 w-2/3" /><div className="skeleton h-2.5 w-1/3" /></div>
              <div className="skeleton w-12 h-12 rounded-full" />
            </div>
          ))}
        </div>
      )}

      {data && (
        <Stagger key={side} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3" step={40}>
          {list.map((p) => <Card key={p.playerId} p={p} />)}
        </Stagger>
      )}
    </section>
  );
}
