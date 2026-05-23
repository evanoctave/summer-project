import { PlayerProfile as IPlayerProfile } from '../lib/types';
import { fmtDate } from '../lib/formatters';
import { useState } from 'react';

interface Props {
  profile: IPlayerProfile;
  isWatched: boolean;
  onToggleWatch: () => void;
}

function PlayerAvatar({ id, name}: { id: number; name: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  if (imgFailed) {
    const parts = name.trim().split(' ');
    const initials = parts.length >= 2 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : name.slice(0, 2);
    return (
      <div className="w-20 h-20 rounded-full 
  bg-accent/10 flex items-center justify-center 
  font-bold text-accent text-xl flex-shrink-0">
          {initials.toUpperCase()}
        </div>
      );
    }
    return (
      <img
        src={`https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_213,q_auto:best/v1/people/${id}/headshot/67/current`}
        alt={name}
        className="w-20 h-20 rounded-full object-cover 
  flex-shrink-0"
        onError={() => setImgFailed(true)}
      />
    );
  }

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-2xs uppercase tracking-widest text-ink-muted font-medium">{label}</p>
      <p className="text-sm font-semibold text-ink mt-0.5">{value}</p>
    </div>
  );
}

export default function PlayerProfile({ profile, isWatched, onToggleWatch }: Props) {
  const batLabel = profile.batSide === 'L' ? 'Left' : profile.batSide === 'R' ? 'Right' : profile.batSide === 'S' ? 'Switch' : (profile.batSide ?? 'N/A');
  const throwLabel = profile.pitchHand === 'L' ? 'Left' : profile.pitchHand === 'R' ? 'Right' : (profile.pitchHand ?? 'N/A');

  return (
    <div className="card p-6 mb-6">
      <div className="flex items-start gap-4">
        <PlayerAvatar id={profile.id} name={profile.fullName} />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-ink">{profile.fullName}</h1>
            {profile.currentAge && (
              <span className="text-sm text-ink-muted font-medium">Age {profile.currentAge}</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
            {profile.currentTeam && (
              <span className="text-sm font-semibold text-accent">{profile.currentTeam.name}</span>
            )}
            {profile.primaryPosition && (
              <>
                <span className="text-ink-muted text-xs">·</span>
                <span className="text-sm text-ink-secondary">{profile.primaryPosition.name}</span>
                <span className="text-2xs px-1.5 py-0.5 rounded-md bg-canvas border border-border font-mono text-ink-muted">
                  {profile.primaryPosition.abbreviation}
                </span>
              </>
            )}
          </div>
        </div>
        <button
        onClick={onToggleWatch}
        aria-label={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
        className="text-2xl leading-none transition-colors"
        style={{ color: isWatched ? '#F59E0B' : '#CBD5E1' }}
        >
          {isWatched ? '★' : '☆'}
        </button>
      </div>

      {/* Details strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mt-5 pt-5 border-t border-border">
        {profile.batSide && <Detail label="Bats" value={batLabel} />}
        {profile.pitchHand && <Detail label="Throws" value={throwLabel} />}
        {profile.height && <Detail label="Height" value={profile.height} />}
        {profile.weight && <Detail label="Weight" value={`${profile.weight} lbs`} />}
        {profile.birthDate && <Detail label="Born" value={fmtDate(profile.birthDate)} />}
        {profile.mlbDebutDate && <Detail label="MLB Debut" value={fmtDate(profile.mlbDebutDate)} />}
      </div>
    </div>
  );
}
