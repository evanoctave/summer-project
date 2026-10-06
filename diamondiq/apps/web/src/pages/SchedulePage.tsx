import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Scoreboard from '../components/Scoreboard';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { fmtDateLong, shiftDate, todayEastern } from '../lib/formatters';

/** League-wide scores for any date, with day-by-day paging. */
export default function SchedulePage() {
    const [params, setParams] = useSearchParams();
    const today = todayEastern();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') ?? '') ? params.get('date')! : today;
    const setDate = (d: string) => setParams((p) => { p.set('date', d); return p; }, { replace: true });

    useDocumentTitle(`Scores · ${fmtDateLong(date)}`);

    return (
        <div className="max-w-8xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 animate-rise">
                <div>
                    <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-ink leading-none">
                        Scores
                    </h1>
                    <p className="text-sm text-ink-muted mt-2">Every MLB game, with live linescores while play is on</p>
                </div>

                <div className="flex items-center gap-2">
                    <button onClick={() => setDate(shiftDate(date, -1))} className="btn-secondary px-3 py-2" aria-label="Previous day">
                        <ChevronLeft size={16} strokeWidth={2.2} />
                    </button>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => e.target.value && setDate(e.target.value)}
                        className="input-base h-10 px-3 text-sm w-44 rounded-full text-center"
                        aria-label="Pick a date"
                    />
                    <button onClick={() => setDate(shiftDate(date, 1))} className="btn-secondary px-3 py-2" aria-label="Next day">
                        <ChevronRight size={16} strokeWidth={2.2} />
                    </button>
                    {date !== today && (
                        <button onClick={() => setDate(today)} className="btn-primary text-xs py-2 px-4 animate-scale-in">Today</button>
                    )}
                </div>
            </div>

            <div key={date} className="page-enter">
                <Scoreboard date={date} />
            </div>
        </div>
    );
}
