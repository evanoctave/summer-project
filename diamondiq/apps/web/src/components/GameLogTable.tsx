import { useState } from 'react';
import { PlayerGameLogs, HittingGameLog, PitchingGameLog, StatGroup } from '../lib/types';
import { fmt, fmtDate } from '../lib/formatters';

interface Props {
  logs: PlayerGameLogs;
  group: StatGroup;
}

const LOGO_URL = (id: number) => `https://www.mlbstatic.com/team-logos/${id}.svg`;

/**
 * Opponent cell in scorecard shorthand: `vs` for home, `@` for away — the
 * notation the sport already uses, so the club logo can carry the identity.
 */
function Opponent({ name, teamId, isHome }: { name: string; teamId?: number; isHome: boolean }) {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <span
        className="w-6 text-2xs font-semibold text-ink-muted flex-shrink-0 text-right"
        title={isHome ? 'Home' : 'Away'}
      >
        {isHome ? 'vs' : '@'}
      </span>
      {teamId != null && !logoFailed ? (
        <img
          src={LOGO_URL(teamId)}
          alt={name}
          className="w-6 h-6 object-contain flex-shrink-0"
          loading="lazy"
          onError={() => setLogoFailed(true)}
        />
      ) : (
        // No logo to fall back on, so the name has to carry it at every width
        <span className="text-ink-secondary truncate max-w-[150px] sm:hidden">{name}</span>
      )}
      {/* The mark identifies the club on narrow screens; alt text covers screen readers */}
      <span aria-hidden className="hidden sm:inline truncate max-w-[150px] text-ink-secondary">
        {name}
      </span>
    </div>
  );
}

const TH = ({ children, center }: { children: React.ReactNode; center?: boolean }) => (
  <th className={`px-4 py-3 text-2xs uppercase tracking-widest text-ink-muted font-medium whitespace-nowrap ${center ? 'text-center' : 'text-left'}`}>
    {children}
  </th>
);

const TD = ({ children, center, accent }: { children: React.ReactNode; center?: boolean; accent?: boolean }) => (
  <td className={`px-4 py-3 text-sm whitespace-nowrap ${center ? 'text-center' : ''} ${accent ? 'font-semibold text-ink' : 'text-ink-secondary'}`}>
    {children}
  </td>
);

export default function GameLogTable({ logs, group }: Props) {
  if (!logs.logs || logs.logs.length === 0) {
    return (
      <div className="card p-6 mt-6">
        <h3 className="text-sm font-semibold text-ink mb-2">Game Log</h3>
        <p className="text-sm text-ink-muted">No recent game logs available for this season.</p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <h3 className="eyebrow">
          Recent Game Log · {group === 'hitting' ? 'Hitting' : 'Pitching'}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-border bg-canvas">
            <tr>
              <TH>Date</TH>
              <TH>Opponent</TH>
              {group === 'hitting' ? (
                <>
                  <TH center>AB</TH>
                  <TH center>H</TH>
                  <TH center>HR</TH>
                  <TH center>RBI</TH>
                  <TH center>BB</TH>
                  <TH center>K</TH>
                  <TH center>AVG</TH>
                  <TH center>OPS</TH>
                </>
              ) : (
                <>
                  <TH center>IP</TH>
                  <TH center>H</TH>
                  <TH center>R</TH>
                  <TH center>ER</TH>
                  <TH center>BB</TH>
                  <TH center>K</TH>
                  <TH center>ERA</TH>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {logs.logs.map((log, i) => (
              <tr key={i} className="border-b border-border/60 hover:bg-canvas/60 transition-colors">
                <TD>{fmtDate(log.date)}</TD>
                <TD>
                  <Opponent name={log.opponent} teamId={log.opponentId} isHome={log.isHome} />
                </TD>
                {group === 'hitting' ? (() => {
                  const s = (log as HittingGameLog).stats;
                  return (
                    <>
                      <TD center>{fmt(s.atBats)}</TD>
                      <TD center accent>{fmt(s.hits)}</TD>
                      <TD center>
                        <span className={s.homeRuns > 0 ? 'text-cold-DEFAULT font-bold' : ''}>{fmt(s.homeRuns)}</span>
                      </TD>
                      <TD center>{fmt(s.rbi)}</TD>
                      <TD center>{fmt(s.baseOnBalls)}</TD>
                      <TD center>
                        <span className={s.strikeOuts >= 3 ? 'text-warm-DEFAULT' : ''}>{fmt(s.strikeOuts)}</span>
                      </TD>
                      <TD center><span className="font-mono">{fmt(s.avg)}</span></TD>
                      <TD center><span className="font-mono">{fmt(s.ops)}</span></TD>
                    </>
                  );
                })() : (() => {
                  const s = (log as PitchingGameLog).stats;
                  return (
                    <>
                      <TD center accent>{fmt(s.inningsPitched)}</TD>
                      <TD center>{fmt(s.hits)}</TD>
                      <TD center>{fmt(s.runs)}</TD>
                      <TD center>
                        <span className={s.earnedRuns >= 4 ? 'text-cold-DEFAULT font-bold' : ''}>{fmt(s.earnedRuns)}</span>
                      </TD>
                      <TD center>{fmt(s.baseOnBalls)}</TD>
                      <TD center>
                        <span className={s.strikeOuts >= 8 ? 'text-hot-DEFAULT font-bold' : ''}>{fmt(s.strikeOuts)}</span>
                      </TD>
                      <TD center><span className="font-mono">{fmt(s.era)}</span></TD>
                    </>
                  );
                })()}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
