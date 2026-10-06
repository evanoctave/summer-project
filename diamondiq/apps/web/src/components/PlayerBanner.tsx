import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import type { PlayerProfile, PlayerAnalysis } from '../lib/types';
import { teamColor, contrastText } from '../lib/teamColors';
import { fmtDate } from '../lib/formatters';
import { playerType } from '../lib/playerType';
import Headshot from './Headshot';
import ScoreRing from './ScoreRing';

export interface SlashStat {
  label: string;
  value: string;
}

interface Props {
  profile: PlayerProfile;
  slash: SlashStat[];
  analysis: PlayerAnalysis | null;
  season: string;
  isWatched: boolean;
  onToggleWatch: () => void;
}

const LOGO_URL = (id: number) => `https://www.mlbstatic.com/team-logos/${id}.svg`;

function initialsOf(name: string): string {
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-2xs uppercase tracking-[0.14em] text-white/65 font-medium">{label}</p>
      <p className="text-sm font-semibold text-white mt-0.5">{value}</p>
    </div>
  );
}

export default function PlayerBanner({ profile, slash, analysis, season, isWatched, onToggleWatch }: Props) {
  const team = teamColor(profile.currentTeam?.id);
  const [popping, setPopping] = useState(false);

  const batLabel = profile.batSide === 'L' ? 'Left' : profile.batSide === 'R' ? 'Right' : profile.batSide === 'S' ? 'Switch' : profile.batSide;
  const throwLabel = profile.pitchHand === 'L' ? 'Left' : profile.pitchHand === 'R' ? 'Right' : profile.pitchHand;
  const birthplace = [profile.birthCity, profile.birthStateProvince ?? profile.birthCountry].filter(Boolean).join(', ');

  const handleWatch = () => {
    setPopping(true);
    onToggleWatch();
    setTimeout(() => setPopping(false), 500);
  };

  return (
    <section
      className="relative rounded-3xl overflow-hidden animate-rise shadow-card"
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

      {/* Club logo, ghosted into the background */}
      {profile.currentTeam && (
        <img
          src={LOGO_URL(profile.currentTeam.id)}
          alt=""
          aria-hidden
          className="absolute right-8 bottom-16 w-40 h-40 object-contain opacity-[0.07] pointer-events-none hidden lg:block animate-fade"
          style={{ animationDelay: '300ms' }}
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
      )}

      <div className="relative px-6 sm:px-9 pt-7 pb-6">
        <div className="flex items-start gap-5 sm:gap-7">
          <div className="animate-scale-in" style={{ animationDelay: '80ms' }}>
            <Headshot
              id={profile.id}
              name={profile.fullName}
              sizeClass="w-[86px] h-[86px] sm:w-[104px] sm:h-[104px]"
              className="bg-white/10 ring-2 ring-white/25"
              fallback={<span className="font-display text-3xl font-extrabold text-white/90">{initialsOf(profile.fullName)}</span>}
            />
          </div>

          <div className="flex-1 min-w-0">
            {/* Team line */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1.5 animate-rise" style={{ animationDelay: '60ms' }}>
              {profile.currentTeam ? (
                <Link
                  to={`/teams/${profile.currentTeam.id}`}
                  className="font-display text-xs font-bold uppercase tracking-[0.16em] px-2 py-0.5 rounded lift"
                  style={{ backgroundColor: team.bright, color: contrastText(team.bright) }}
                >
                  {team.abbr}
                </Link>
              ) : (
                <span className="font-display text-xs font-bold uppercase tracking-[0.16em] px-2 py-0.5 rounded"
                  style={{ backgroundColor: team.bright, color: contrastText(team.bright) }}>
                  FA
                </span>
              )}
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
              {profile.primaryNumber && (
                <>
                  <span className="text-white/25">·</span>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">#{profile.primaryNumber}</span>
                </>
              )}
              {/* Says which stat line this player is judged on — a pitcher's .000 average isn't a slump */}
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70
                               px-2 py-0.5 rounded-full border border-white/25">
                {playerType(profile.primaryPosition?.abbreviation)}
              </span>
            </div>

            {/* Name — the loudest thing on the page */}
            <h1 className="font-display font-extrabold uppercase text-white leading-[0.92] tracking-[-0.01em]
                           text-[38px] sm:text-[56px] lg:text-[64px] break-words animate-rise" style={{ animationDelay: '120ms' }}>
              {profile.fullName}
            </h1>

            {profile.currentAge != null && (
              <p className="text-xs text-white/70 mt-2 font-medium animate-rise" style={{ animationDelay: '180ms' }}>
                Age {profile.currentAge}
                {profile.primaryPosition && ` · ${profile.primaryPosition.name}`}
                {profile.active === false && ' · Retired'}
              </p>
            )}
          </div>

          <button
            onClick={handleWatch}
            aria-pressed={isWatched}
            aria-label={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
            className="flex-shrink-0 p-2 -m-2 rounded-full transition-transform duration-150 hover:scale-110 active:scale-95"
          >
            <Star
              size={22}
              strokeWidth={2}
              className={`transition-colors duration-200 ${popping ? 'animate-pop' : ''}`}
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
              <div key={s.label} className="flex items-end gap-3 sm:gap-5 animate-rise" style={{ animationDelay: `${220 + i * 70}ms` }}>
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
            {slash.length === 0 && (
              <p className="text-sm text-white/70">No {season} stat line for this player.</p>
            )}
          </div>

          {analysis && analysis.hasData !== false && (
            <div className="animate-scale-in" style={{ animationDelay: '320ms' }}>
              <ScoreRing score={analysis.hotColdScore} status={analysis.status} trend={analysis.trend.direction} onDark />
            </div>
          )}
        </div>
      </div>

      {/* Bio strip */}
      <div className="relative px-6 sm:px-9 py-4 bg-black/20 border-t border-white/10">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {profile.batSide && <Detail label="Bats" value={batLabel!} />}
          {profile.pitchHand && <Detail label="Throws" value={throwLabel!} />}
          {profile.height && <Detail label="Height" value={profile.height} />}
          {profile.weight && <Detail label="Weight" value={`${profile.weight} lbs`} />}
          {profile.birthDate && <Detail label="Born" value={birthplace ? `${fmtDate(profile.birthDate)} · ${birthplace}` : fmtDate(profile.birthDate)} />}
          {profile.mlbDebutDate && <Detail label="MLB Debut" value={fmtDate(profile.mlbDebutDate)} />}
        </div>
      </div>
    </section>
  );
}
