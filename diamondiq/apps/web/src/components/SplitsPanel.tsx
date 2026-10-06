import type { PlayerSplits, SplitRow } from '../lib/types';
import StatTable, { StatTableRow } from './StatTable';
import Reveal from './motion/Reveal';

interface Props {
  splits: PlayerSplits;
  accent?: string;
}

function toRows(rows: SplitRow[]): StatTableRow[] {
  return rows.map((r) => ({ key: r.code, head: r.label, stats: r.stats }));
}

function Block({ title, hint, rows, group, accent, delay }: { title: string; hint: string; rows: SplitRow[]; group: PlayerSplits['group']; accent?: string; delay: number }) {
  return (
    <Reveal delay={delay}>
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h3 className="eyebrow">{title}</h3>
          <p className="text-2xs text-ink-muted mt-1">{hint}</p>
        </div>
        {rows.length === 0 ? (
          <p className="text-sm text-ink-muted px-5 py-6">No data for this split.</p>
        ) : (
          <StatTable group={group} rows={toRows(rows)} headLabel="Split" highlightBest={rows.length > 1} accent={accent} />
        )}
      </div>
    </Reveal>
  );
}

/** Home/away, platoon and month-by-month splits for one season. */
export default function SplitsPanel({ splits, accent }: Props) {
  const empty = splits.homeAway.length === 0 && splits.platoon.length === 0 && splits.byMonth.length === 0;
  if (empty) {
    return (
      <div className="card p-6">
        <h3 className="eyebrow mb-2">Splits · {splits.season}</h3>
        <p className="text-sm text-ink-muted">No split data for {splits.season}.</p>
      </div>
    );
  }
  const hitter = splits.group === 'hitting';
  return (
    <div className="flex flex-col gap-5">
      <Block
        title={`Home / Away · ${splits.season}`}
        hint="Where the player produced"
        rows={splits.homeAway}
        group={splits.group}
        accent={accent}
        delay={0}
      />
      <Block
        title={`Platoon · ${splits.season}`}
        hint={hitter ? 'Against left- and right-handed pitching' : 'Against left- and right-handed batters'}
        rows={splits.platoon}
        group={splits.group}
        accent={accent}
        delay={60}
      />
      <Block
        title={`By Month · ${splits.season}`}
        hint="How the season unfolded"
        rows={splits.byMonth}
        group={splits.group}
        accent={accent}
        delay={120}
      />
    </div>
  );
}
