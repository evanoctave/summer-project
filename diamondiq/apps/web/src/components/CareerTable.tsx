import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PlayerCareer } from '../lib/types';
import StatTable, { StatTableRow } from './StatTable';
import Segmented from './Segmented';

interface Props {
  career: PlayerCareer;
  accent?: string;
  /** Jump the page to a season when a row is clicked. */
  onSelectSeason?: (season: string) => void;
}

/** Year-by-year table with career totals, like Baseball-Reference's standard table. */
export default function CareerTable({ career, accent, onSelectSeason }: Props) {
  const [wide, setWide] = useState<'standard' | 'full'>('standard');
  const navigate = useNavigate();

  if (!career.hasData || career.seasons.length === 0) {
    return (
      <div className="card p-6">
        <h3 className="eyebrow mb-2">Career</h3>
        <p className="text-sm text-ink-muted">No career {career.group} record for this player.</p>
      </div>
    );
  }

  const rows: StatTableRow[] = career.seasons.map((s) => ({
    key: `${s.season}-${s.teamAbbr}`,
    head: s.season,
    sub: (
      <span className="flex items-center gap-2">
        <button
          className={`font-semibold hover:underline ${s.numTeams > 1 ? 'text-ink-muted' : 'text-ink'}`}
          onClick={(e) => {
            e.stopPropagation();
            if (s.teamId) navigate(`/teams/${s.teamId}`);
          }}
          title={s.teamName}
          disabled={!s.teamId}
        >
          {s.teamAbbr}
        </button>
        {s.age !== null && <span className="text-2xs text-ink-muted">age {s.age}</span>}
      </span>
    ),
    stats: s.stats,
    muted: s.numTeams === 1 && career.seasons.some((o) => o.season === s.season && o.numTeams > 1),
    onClick: onSelectSeason ? () => onSelectSeason(s.season) : undefined,
  }));

  rows.push({
    key: 'totals',
    head: `${career.seasonsPlayed} yrs`,
    sub: <span className="text-ink-muted">Career</span>,
    stats: career.totals,
    total: true,
  });

  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="eyebrow">Career · {career.group === 'hitting' ? 'Standard Batting' : 'Standard Pitching'}</h3>
          <p className="text-2xs text-ink-muted mt-1">
            {career.firstSeason}–{career.lastSeason} · best single-season value in each column is highlighted · click a year to view it
          </p>
        </div>
        <Segmented
          options={[{ value: 'standard', label: 'Standard' }, { value: 'full', label: 'All columns' }]}
          value={wide}
          onChange={setWide}
          accent={accent}
          ariaLabel="Column set"
        />
      </div>
      <StatTable
        group={career.group}
        rows={rows}
        headLabel="Year"
        subLabel="Tm"
        wide={wide === 'full'}
        highlightBest
        accent={accent}
      />
    </div>
  );
}
