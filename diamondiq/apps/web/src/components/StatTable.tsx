import { ReactNode } from 'react';
import type { HittingStats, PitchingStats, StatGroup } from '../lib/types';
import { columnsFor, bestRowByColumn } from '../lib/statColumns';

export interface StatTableRow {
  key: string;
  /** First-column cell (season, split label, team…). */
  head: ReactNode;
  /** Optional secondary cell after `head` (team abbr, age). */
  sub?: ReactNode;
  stats: HittingStats | PitchingStats;
  /** Styled as a totals row. */
  total?: boolean;
  /** Visually quieter (e.g. a traded player's per-club rows). */
  muted?: boolean;
  onClick?: () => void;
}

interface Props {
  group: StatGroup;
  rows: StatTableRow[];
  /** Label for the first column. */
  headLabel: string;
  subLabel?: string;
  /** Show the extended column set. */
  wide?: boolean;
  /** Highlight the best value per column across non-total rows. */
  highlightBest?: boolean;
  accent?: string;
  className?: string;
}

/** Baseball-Reference-style dense stat table with sticky first column. */
export default function StatTable({ group, rows, headLabel, subLabel, wide = false, highlightBest = false, accent, className = '' }: Props) {
  const cols = columnsFor(group, wide);
  const compareRows = rows.filter((r) => !r.total).map((r) => r.stats);
  const best = highlightBest ? bestRowByColumn(compareRows, cols) : {};
  let compareIdx = -1;

  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="data-table stagger-rows">
        <thead>
          <tr>
            <th className="sticky-col bg-canvas">{headLabel}</th>
            {subLabel && <th className="text-left">{subLabel}</th>}
            {cols.map((c) => <th key={c.key} title={c.title}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            if (!r.total) compareIdx += 1;
            const idx = compareIdx;
            return (
              <tr
                key={r.key}
                className={`${r.total ? 'total-row' : ''} ${r.muted ? 'text-ink-muted' : ''} ${r.onClick ? 'cursor-pointer' : ''} bg-white`}
                style={{ ['--i' as string]: Math.min(i, 24) }}
                onClick={r.onClick}
              >
                <td className={`sticky-col font-semibold ${r.total ? '' : r.muted ? 'text-ink-muted' : 'text-ink'}`}>{r.head}</td>
                {subLabel && <td className="text-left">{r.sub ?? ''}</td>}
                {cols.map((c) => {
                  const isBest = !r.total && best[c.key] === idx;
                  return (
                    <td
                      key={c.key}
                      className={isBest ? 'is-best' : ''}
                      style={isBest && accent ? { color: accent } : undefined}
                    >
                      {c.get(r.stats)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
