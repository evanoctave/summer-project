import { PlayerGameLogs, HittingGameLog, PitchingGameLog, StatGroup } from '../lib/types';
import { fmt, fmtDate } from '../lib/formatters';

interface Props {
  logs: PlayerGameLogs;
  group: StatGroup;
}

function HomeAwayBadge({ isHome }: { isHome: boolean }) {
  return (
    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
      isHome ? 'bg-accent-green/10 text-accent-green' : 'bg-surface-600 text-gray-400'
    }`}>
      {isHome ? 'H' : 'A'}
    </span>
  );
}

export default function GameLogTable({ logs, group }: Props) {
  if (!logs.logs || logs.logs.length === 0) {
    return (
      <div className="rounded-lg border border-surface-border bg-surface-800 p-6 mt-6">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">Recent Game Log</h3>
        <p className="text-sm text-gray-500">No game log data available for this season.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-surface-border bg-surface-800 mt-6 overflow-hidden">
      <div className="px-5 py-4 border-b border-surface-border">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
          Recent Game Log — {group === 'hitting' ? 'Hitting' : 'Pitching'}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-surface-border">
              <th className="text-left px-4 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">Date</th>
              <th className="text-left px-4 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">Opponent</th>
              {group === 'hitting' ? (
                <>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">AB</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">H</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">HR</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">RBI</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">BB</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">K</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">AVG</th>
                </>
              ) : (
                <>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">IP</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">H</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">R</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">ER</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">BB</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">K</th>
                  <th className="text-center px-3 py-2.5 text-xs text-gray-500 font-medium uppercase tracking-wider">ERA</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {logs.logs.map((log, i) => (
              <tr key={i} className={`border-b border-surface-border/50 ${i % 2 === 0 ? 'bg-surface-800' : 'bg-surface-700/30'} hover:bg-surface-700/60 transition-colors`}>
                <td className="px-4 py-2.5 text-gray-300 whitespace-nowrap">
                  {fmtDate(log.date)}
                </td>
                <td className="px-4 py-2.5 text-gray-300 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <HomeAwayBadge isHome={log.isHome} />
                    <span className="truncate max-w-[120px]">{log.opponent}</span>
                  </div>
                </td>
                {group === 'hitting' ? (
                  (() => {
                    const s = (log as HittingGameLog).stats;
                    return (
                      <>
                        <td className="text-center px-3 py-2.5 text-gray-400">{fmt(s.atBats)}</td>
                        <td className="text-center px-3 py-2.5 font-medium text-gray-200">{fmt(s.hits)}</td>
                        <td className={`text-center px-3 py-2.5 font-medium ${s.homeRuns > 0 ? 'text-accent-red' : 'text-gray-400'}`}>{fmt(s.homeRuns)}</td>
                        <td className="text-center px-3 py-2.5 text-gray-300">{fmt(s.rbi)}</td>
                        <td className="text-center px-3 py-2.5 text-gray-400">{fmt(s.baseOnBalls)}</td>
                        <td className={`text-center px-3 py-2.5 ${s.strikeOuts >= 3 ? 'text-accent-orange' : 'text-gray-400'}`}>{fmt(s.strikeOuts)}</td>
                        <td className="text-center px-3 py-2.5 font-mono text-gray-300">{fmt(s.avg)}</td>
                      </>
                    );
                  })()
                ) : (
                  (() => {
                    const s = (log as PitchingGameLog).stats;
                    return (
                      <>
                        <td className="text-center px-3 py-2.5 font-medium text-gray-200">{fmt(s.inningsPitched)}</td>
                        <td className="text-center px-3 py-2.5 text-gray-400">{fmt(s.hits)}</td>
                        <td className="text-center px-3 py-2.5 text-gray-400">{fmt(s.runs)}</td>
                        <td className={`text-center px-3 py-2.5 ${s.earnedRuns >= 4 ? 'text-accent-red' : 'text-gray-300'}`}>{fmt(s.earnedRuns)}</td>
                        <td className="text-center px-3 py-2.5 text-gray-400">{fmt(s.baseOnBalls)}</td>
                        <td className={`text-center px-3 py-2.5 font-medium ${s.strikeOuts >= 8 ? 'text-accent-green' : 'text-gray-300'}`}>{fmt(s.strikeOuts)}</td>
                        <td className="text-center px-3 py-2.5 font-mono text-gray-300">{fmt(s.era)}</td>
                      </>
                    );
                  })()
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
