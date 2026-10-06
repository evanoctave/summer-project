import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { getScoreboard } from '../lib/api';
import { teamColor } from '../lib/teamColors';
import { fmtTime, fmtDateLong } from '../lib/formatters';
import { useFlashOnChange } from '../lib/motion';
import type { ScoreboardGame, ScoreboardSide } from '../lib/types';
import Stagger from './motion/Stagger';

const LOGO_URL = (id: number) => `https://www.mlbstatic.com/team-logos/${id}.svg`;
const POLL_MS = 60_000;

function Side({ s, winner, live }: { s: ScoreboardSide; winner: boolean; live: boolean }) {
  const flash = useFlashOnChange(s.runs);
  const color = teamColor(s.teamId);
  return (
    <Link to={`/teams/${s.teamId}`} className="flex items-center gap-3 group/side rounded-lg -mx-1 px-1 hover:bg-canvas transition-colors">
      <img src={LOGO_URL(s.teamId)} alt="" className="w-7 h-7 object-contain flex-shrink-0 transition-transform duration-200 group-hover/side:scale-110" loading="lazy"
        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
      <div className="flex-1 min-w-0">
        <p className={`text-sm leading-tight truncate ${winner ? 'font-bold text-ink' : 'font-semibold text-ink-secondary'}`}>
          <span className="font-display font-extrabold mr-1.5" style={{ color: color.dark }}>{s.abbr}</span>
          <span className="hidden sm:inline">{s.name.replace(/^.*\s(?=\S+$)/, '')}</span>
        </p>
        {s.record && <p className="text-2xs text-ink-muted leading-tight">{s.record}</p>}
      </div>
      <span className={`font-display text-2xl font-extrabold tabular-nums w-8 text-right rounded ${flash && live ? 'flash' : ''} ${winner ? 'text-ink' : 'text-ink-secondary'}`}>
        {s.runs ?? ''}
      </span>
    </Link>
  );
}

function GameCard({ g }: { g: ScoreboardGame }) {
  const live = g.state === 'live';
  const final = g.state === 'final';
  const home = teamColor(g.home.teamId);
  const away = teamColor(g.away.teamId);

  const status = live
    ? `${g.isTopInning ? 'Top' : 'Bot'} ${g.inning}${g.outs !== null ? ` · ${g.outs} out` : ''}`
    : final
      ? g.detailedState
      : g.state === 'scheduled'
        ? fmtTime(g.startTime)
        : g.detailedState;

  return (
    <div className={`card p-4 flex flex-col gap-3 relative overflow-hidden ${live ? 'ring-2 ring-accent/30' : ''}`}>
      {/* Two-tone club stripe */}
      <div className="absolute top-0 left-0 right-0 h-1 flex" aria-hidden>
        <span className="flex-1" style={{ backgroundColor: away.bright }} />
        <span className="flex-1" style={{ backgroundColor: home.bright }} />
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <span className={`text-2xs font-bold uppercase tracking-widest inline-flex items-center gap-1.5 ${live ? 'text-accent' : final ? 'text-ink-muted' : 'text-ink-secondary'}`}>
          {live && <span className="w-1.5 h-1.5 rounded-full bg-accent live-dot" />}
          {status}
        </span>
        {(g.series || g.seriesGame) && (
          <span className="text-2xs text-ink-muted truncate">{g.series}{g.seriesGame ? ` · ${g.seriesGame}` : ''}</span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Side s={g.away} winner={final && g.away.isWinner} live={live} />
        <Side s={g.home} winner={final && g.home.isWinner} live={live} />
      </div>

      <div className="text-2xs text-ink-muted border-t border-border/70 pt-2 min-h-[18px] truncate">
        {final && g.decisions.winner ? (
          <>W: {g.decisions.winner}{g.decisions.loser ? ` · L: ${g.decisions.loser}` : ''}{g.decisions.save ? ` · SV: ${g.decisions.save}` : ''}</>
        ) : g.state === 'scheduled' && (g.away.probablePitcher || g.home.probablePitcher) ? (
          <>{g.away.probablePitcher?.name ?? 'TBD'} vs {g.home.probablePitcher?.name ?? 'TBD'}</>
        ) : live && g.home.hits !== null ? (
          <>H {g.away.hits}-{g.home.hits} · E {g.away.errors}-{g.home.errors}{g.venue ? ` · ${g.venue}` : ''}</>
        ) : (
          g.venue ?? ''
        )}
      </div>
    </div>
  );
}

interface Props {
  date: string;
  /** Hide the heading row (the page renders its own). */
  bare?: boolean;
  /** Called with the number of games so a parent can hide an empty strip. */
  onCount?: (n: number) => void;
}

export default function Scoreboard({ date, bare, onCount }: Props) {
  const [games, setGames] = useState<ScoreboardGame[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshing(true);
    try {
      const data = await getScoreboard(date);
      setGames(data.games);
      setUpdatedAt(new Date());
      setError(null);
      onCount?.(data.games.length);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load scores.');
    } finally {
      setRefreshing(false);
    }
  }, [date, onCount]);

  useEffect(() => {
    setGames(null);
    load(true);
  }, [load]);

  // Poll while anything is live (or hasn't started yet today).
  useEffect(() => {
    if (!games) return;
    const active = games.some((g) => g.state === 'live' || g.state === 'scheduled');
    if (!active) return;
    const t = setInterval(() => load(true), POLL_MS);
    return () => clearInterval(t);
  }, [games, load]);

  const liveCount = games?.filter((g) => g.state === 'live').length ?? 0;

  return (
    <section>
      {!bare && (
        <div className="flex items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="eyebrow">Scores · {fmtDateLong(date)}</h2>
            <p className="text-2xs text-ink-muted mt-1">
              {liveCount > 0 ? `${liveCount} live · refreshes every minute` : games ? `${games.length} game${games.length === 1 ? '' : 's'}` : ''}
              {updatedAt && ` · updated ${updatedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`}
            </p>
          </div>
          <button onClick={() => load()} className="btn-secondary text-xs py-1.5 px-3" aria-label="Refresh scores" disabled={refreshing}>
            <RefreshCw size={13} strokeWidth={2.2} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      )}

      {error && <p className="text-sm text-cold-text">{error}</p>}

      {!games && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-4 flex flex-col gap-3">
              <div className="skeleton h-3 w-20" />
              <div className="skeleton h-6 w-full" />
              <div className="skeleton h-6 w-full" />
            </div>
          ))}
        </div>
      )}

      {games && games.length === 0 && (
        <div className="card p-8 text-center text-sm text-ink-muted">No MLB games on {fmtDateLong(date)}.</div>
      )}

      {games && games.length > 0 && (
        <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3" step={40} key={date}>
          {games.map((g) => <GameCard key={g.gamePk} g={g} />)}
        </Stagger>
      )}
    </section>
  );
}
