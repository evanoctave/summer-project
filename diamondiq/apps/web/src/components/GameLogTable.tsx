import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { PlayerGameLogs, HittingGameLog, PitchingGameLog, StatGroup } from '../lib/types';
import { fmt, fmtDateShort } from '../lib/formatters';

interface Props {
  logs: PlayerGameLogs;
  group: StatGroup;
  /** Called when the user wants the full season; the parent fetches more. */
  onLoadAll?: () => void;
  loadingMore?: boolean;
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
      <span className="w-5 text-2xs font-semibold text-ink-muted flex-shrink-0 text-right" title={isHome ? 'Home' : 'Away'}>
        {isHome ? 'vs' : '@'}
      </span>
      {teamId != null && !logoFailed ? (
        <img src={LOGO_URL(teamId)} alt={name} className="w-5 h-5 object-contain flex-shrink-0" loading="lazy" onError={() => setLogoFailed(true)} />
      ) : (
        <span className="text-ink-secondary truncate max-w-[150px] sm:hidden">{name}</span>
      )}
      <span aria-hidden className="hidden sm:inline truncate max-w-[150px] text-ink-secondary">{name}</span>
    </div>
  );
}

const TH = ({ children, left, title }: { children: React.ReactNode; left?: boolean; title?: string }) => (
  <th title={title} className={`px-3 py-2.5 text-2xs uppercase tracking-widest text-ink-muted font-semibold whitespace-nowrap ${left ? 'text-left' : 'text-right'}`}>
    {children}
  </th>
);

const TD = ({ children, left, accent, className = '' }: { children: React.ReactNode; left?: boolean; accent?: boolean; className?: string }) => (
  <td className={`px-3 py-2.5 text-sm whitespace-nowrap tabular-nums ${left ? 'text-left' : 'text-right'} ${accent ? 'font-semibold text-ink' : 'text-ink-secondary'} ${className}`}>
    {children}
  </td>
);

function Result({ won }: { won?: boolean }) {
  if (won === undefined) return <span className="text-ink-muted">—</span>;
  return <span className={`font-bold ${won ? 'text-hot-text' : 'text-cold-text'}`}>{won ? 'W' : 'L'}</span>;
}

function Decision({ d }: { d: PitchingGameLog['stats']['decision'] }) {
  if (!d) return <span className="text-ink-muted">—</span>;
  const cls = d === 'W' || d === 'S' || d === 'H' ? 'text-hot-text' : 'text-cold-text';
  return <span className={`font-bold ${cls}`}>{d}</span>;
}

export default function GameLogTable({ logs, group, onLoadAll, loadingMore }: Props) {
  if (!logs.logs || logs.logs.length === 0) {
    return (
      <div className="card p-6">
        <h3 className="eyebrow mb-2">Game Log</h3>
        <p className="text-sm text-ink-muted">No game logs for this season.</p>
      </div>
    );
  }

  const hasMore = logs.total > logs.logs.length;

  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 flex-wrap">
        <h3 className="eyebrow">
          Game Log · {group === 'hitting' ? 'Hitting' : 'Pitching'}
        </h3>
        <span className="text-2xs text-ink-muted">
          Showing {logs.logs.length} of {logs.total} games
        </span>
      </div>
      <div className="overflow-x-auto max-h-[640px] overflow-y-auto">
        <table className="w-full stagger-rows">
          <thead className="border-b border-border bg-canvas sticky top-0 z-10">
            <tr>
              <TH left>Date</TH>
              <TH left>Opp</TH>
              <TH title="Team result">Res</TH>
              {group === 'hitting' ? (
                <>
                  <TH title="Plate appearances">PA</TH>
                  <TH title="At bats">AB</TH>
                  <TH title="Runs">R</TH>
                  <TH title="Hits">H</TH>
                  <TH title="Doubles">2B</TH>
                  <TH title="Triples">3B</TH>
                  <TH title="Home runs">HR</TH>
                  <TH title="Runs batted in">RBI</TH>
                  <TH title="Walks">BB</TH>
                  <TH title="Strikeouts">SO</TH>
                  <TH title="Stolen bases">SB</TH>
                  <TH title="Season average after this game">AVG</TH>
                  <TH title="Season OPS after this game">OPS</TH>
                </>
              ) : (
                <>
                  <TH title="Decision">Dec</TH>
                  <TH title="Started">GS</TH>
                  <TH title="Innings pitched">IP</TH>
                  <TH title="Hits">H</TH>
                  <TH title="Runs">R</TH>
                  <TH title="Earned runs">ER</TH>
                  <TH title="Walks">BB</TH>
                  <TH title="Strikeouts">SO</TH>
                  <TH title="Home runs allowed">HR</TH>
                  <TH title="Pitches">PIT</TH>
                  <TH title="Season ERA after this game">ERA</TH>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {logs.logs.map((log, i) => (
              <tr
                key={`${log.date}-${log.gamePk ?? i}`}
                className="border-b border-border/60 hover:bg-canvas/70 transition-colors"
                style={{ ['--i' as string]: Math.min(i, 20) }}
              >
                <TD left>{fmtDateShort(log.date)}</TD>
                <TD left>
                  <Opponent name={log.opponent} teamId={log.opponentId} isHome={log.isHome} />
                </TD>
                <TD><Result won={log.teamWon} /></TD>
                {group === 'hitting' ? (() => {
                  const s = (log as HittingGameLog).stats;
                  return (
                    <>
                      <TD>{fmt(s.plateAppearances)}</TD>
                      <TD>{fmt(s.atBats)}</TD>
                      <TD>{fmt(s.runs)}</TD>
                      <TD accent>{fmt(s.hits)}</TD>
                      <TD>{fmt(s.doubles)}</TD>
                      <TD>{fmt(s.triples)}</TD>
                      <TD><span className={s.homeRuns > 0 ? 'text-accent font-bold' : ''}>{fmt(s.homeRuns)}</span></TD>
                      <TD>{fmt(s.rbi)}</TD>
                      <TD>{fmt(s.baseOnBalls)}</TD>
                      <TD><span className={s.strikeOuts >= 3 ? 'text-warm-text' : ''}>{fmt(s.strikeOuts)}</span></TD>
                      <TD>{fmt(s.stolenBases)}</TD>
                      <TD className="font-mono">{fmt(s.avg)}</TD>
                      <TD className="font-mono">{fmt(s.ops)}</TD>
                    </>
                  );
                })() : (() => {
                  const s = (log as PitchingGameLog).stats;
                  return (
                    <>
                      <TD><Decision d={s.decision} /></TD>
                      <TD>{s.gameStarted ? '1' : '0'}</TD>
                      <TD accent>{fmt(s.inningsPitched)}</TD>
                      <TD>{fmt(s.hits)}</TD>
                      <TD>{fmt(s.runs)}</TD>
                      <TD><span className={s.earnedRuns >= 4 ? 'text-cold-text font-bold' : s.earnedRuns === 0 ? 'text-hot-text font-semibold' : ''}>{fmt(s.earnedRuns)}</span></TD>
                      <TD>{fmt(s.baseOnBalls)}</TD>
                      <TD><span className={s.strikeOuts >= 8 ? 'text-accent font-bold' : ''}>{fmt(s.strikeOuts)}</span></TD>
                      <TD>{fmt(s.homeRuns)}</TD>
                      <TD>{s.pitches || '—'}</TD>
                      <TD className="font-mono">{fmt(s.era)}</TD>
                    </>
                  );
                })()}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasMore && onLoadAll && (
        <div className="px-5 py-3 border-t border-border bg-canvas/40 text-center">
          <button onClick={onLoadAll} disabled={loadingMore} className="btn-secondary text-xs py-2">
            <ChevronDown size={14} strokeWidth={2.2} className={loadingMore ? 'animate-bounce' : ''} />
            {loadingMore ? 'Loading…' : `Show all ${logs.total} games`}
          </button>
        </div>
      )}
    </div>
  );
}
