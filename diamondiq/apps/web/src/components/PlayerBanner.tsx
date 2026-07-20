import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import type { PlayerProfile, PlayerAnalysis, PerformanceStatus } from '../lib/types';
import { teamColor, contrastText } from '../lib/teamColors';
import { fmtDate } from '../lib/formatters';

export interface SlashStat {
  label: string;
  value: string;
}

interface Props {
  profile: PlayerProfile;
  slash: SlashStat[];
  analysis: PlayerAnalysis | null;
  isWatched: boolean;
  onToggleWatch: () => void;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from 0 to `target` once on mount. Snaps instantly under reduced motion. */
function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      // ease-out cubic — fast start, settles on the number
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

/** Status tints tuned for legibility on a dark team-colored banner. */
const STATUS_DOT: Record<PerformanceStatus, string> = {
  'Hot': '#4ADE80',
  'Warm': '#FBBF24',
  'Neutral': '#CBD5E1',
  'Cold': '#FB7185',
  'Ice Cold': '#F43F5E',
};

function ScoreRing({ score, status }: { score: number; status: PerformanceStatus }) {
  const r = 42;
  const circ = 2 * Math.PI * r;
  const [drawn, setDrawn] = useState(prefersReducedMotion());
  const shown = useCountUp(score);

  useEffect(() => {
    const t = setTimeout(() => setDrawn(true), 260);
    return () => clearTimeout(t);
  }, []);

  const color = STATUS_DOT[status];

  return (
    <div className="flex flex-col items-center gap-2 flex-shrink-0">
      <div className="relative">
        <svg width="104" height="104" viewBox="0 0 104 104" aria-hidden>
          <circle cx="52" cy="52" r={r} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="7" />
          <circle
            cx="52" cy="52" r={r} fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={drawn ? circ - (score / 100) * circ : circ}
            transform="rotate(-90 52 52)"
            style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-display text-4xl font-extrabold text-white leading-none tabular-nums">
            {shown}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
        <span className="text-2xs font-bold uppercase tracking-[0.16em] text-white/90">
          {status}
        </span>
      </div>
      <span className="sr-only">Recent form score {score} out of 100</span>
    </div>
  );
}

function Headshot({ id, name }: { id: number; name: string }) {
  const [failed, setFailed] = useState(false);
  const initials = (() => {
    const parts = name.trim().split(' ');
    return parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();
  })();

  return (
    <div
      className="w-[86px] h-[86px] sm:w-[104px] sm:h-[104px] rounded-full flex-shrink-0 overflow-hidden
                 bg-white/10 flex items-center justify-center ring-2 ring-white/25"
    >
      {failed ? (
        <span className="font-display text-3xl font-extrabold text-white/90">{initials}</span>
      ) : (
        <img
          src={`https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/${id}/headshot/67/current`}
          alt={name}
          className="w-full h-full object-cover object-top"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-2xs uppercase tracking-[0.14em] text-white/65 font-medium">{label}</p>
      <p className="text-sm font-semibold text-white mt-0.5">{value}</p>
    </div>
  );
}

export default function PlayerBanner({ profile, slash, analysis, isWatched, onToggleWatch }: Props) {
  const team = teamColor(profile.currentTeam?.id);

  const batLabel = profile.batSide === 'L' ? 'Left' : profile.batSide === 'R' ? 'Right' : profile.batSide === 'S' ? 'Switch' : profile.batSide;
  const throwLabel = profile.pitchHand === 'L' ? 'Left' : profile.pitchHand === 'R' ? 'Right' : profile.pitchHand;

  return (
    <section
      className="relative rounded-3xl overflow-hidden animate-rise"
      style={{ backgroundColor: team.dark }}
    >
      {/* Team signature rule — the one place the bright color runs at full strength */}
      <div className="h-1.5 w-full" style={{ backgroundColor: team.bright }} />

      {/* Faint infield diamond, cropped off the right edge. Texture, not decoration:
          it's the shape the whole product is named for. */}
      <svg
        className="absolute -right-16 -top-8 w-[340px] h-[340px] pointer-events-none hidden sm:block"
        viewBox="0 0 100 100" fill="none" aria-hidden
      >
        <path d="M50 4 96 50 50 96 4 50 50 4Z" stroke="#fff" strokeOpacity="0.06" strokeWidth="1.5" />
        <path d="M50 22 78 50 50 78 22 50 50 22Z" stroke="#fff" strokeOpacity="0.05" strokeWidth="1.5" />
      </svg>

      <div className="relative px-6 sm:px-9 pt-7 pb-6">
        <div className="flex items-start gap-5 sm:gap-7">
          <Headshot id={profile.id} name={profile.fullName} />

          <div className="flex-1 min-w-0">
            {/* Team line */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5">
              <span
                className="font-display text-xs font-bold uppercase tracking-[0.16em] px-2 py-0.5 rounded"
                style={{ backgroundColor: team.bright, color: contrastText(team.bright) }}
              >
                {team.abbr}
              </span>
              {/* Full club name is redundant next to the abbreviation on narrow screens */}
              <span className="hidden sm:inline text-xs font-semibold uppercase tracking-[0.14em] text-white/80 truncate">
                {profile.currentTeam?.name ?? 'Free agent'}
              </span>
              {profile.primaryPosition && (
                <>
                  <span className="text-white/25">·</span>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">
                    {profile.primaryPosition.abbreviation}
                  </span>
                </>
              )}
            </div>

            {/* Name — the loudest thing on the page */}
            <h1 className="font-display font-extrabold uppercase text-white leading-[0.92] tracking-[-0.01em]
                           text-[38px] sm:text-[56px] lg:text-[64px] break-words">
              {profile.fullName}
            </h1>

            {profile.currentAge != null && (
              <p className="text-xs text-white/70 mt-2 font-medium">
                Age {profile.currentAge}
                {profile.primaryPosition && ` · ${profile.primaryPosition.name}`}
              </p>
            )}
          </div>

          <button
            onClick={onToggleWatch}
            aria-pressed={isWatched}
            aria-label={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
            className="flex-shrink-0 p-2 -m-2 rounded-full transition-transform duration-150 hover:scale-110"
          >
            <Star
              size={22}
              strokeWidth={2}
              className="transition-colors duration-200"
              style={{
                color: isWatched ? team.bright : 'rgba(255,255,255,0.4)',
                fill: isWatched ? team.bright : 'transparent',
              }}
            />
          </button>
        </div>

        {/* Slash line + score — baseball's own typography, kept as one unit */}
        <div className="mt-6 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-end gap-3 sm:gap-5">
            {slash.map((s, i) => (
              <div key={s.label} className="flex items-end gap-3 sm:gap-5">
                {i > 0 && (
                  <span className="font-display text-3xl sm:text-5xl font-light text-white/30 leading-none pb-1">
                    /
                  </span>
                )}
                <div>
                  <p className="text-2xs uppercase tracking-[0.18em] text-white/70 font-semibold mb-1">
                    {s.label}
                  </p>
                  <p className="font-display text-4xl sm:text-[52px] font-extrabold text-white leading-none tabular-nums">
                    {s.value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {analysis && <ScoreRing score={analysis.hotColdScore} status={analysis.status} />}
        </div>
      </div>

      {/* Bio strip */}
      <div className="relative px-6 sm:px-9 py-4 bg-black/20 border-t border-white/10">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {profile.batSide && <Detail label="Bats" value={batLabel!} />}
          {profile.pitchHand && <Detail label="Throws" value={throwLabel!} />}
          {profile.height && <Detail label="Height" value={profile.height} />}
          {profile.weight && <Detail label="Weight" value={`${profile.weight} lbs`} />}
          {profile.birthDate && <Detail label="Born" value={fmtDate(profile.birthDate)} />}
          {profile.mlbDebutDate && <Detail label="MLB Debut" value={fmtDate(profile.mlbDebutDate)} />}
        </div>
      </div>
    </section>
  );
}
