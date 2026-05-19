import { PlayerProfile as IPlayerProfile } from '../lib/types';
import { fmtDate, fmt } from '../lib/formatters';

interface Props {
  profile: IPlayerProfile;
}

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-200">{value}</span>
    </div>
  );
}

export default function PlayerProfile({ profile }: Props) {
  return (
    <div className="rounded-lg border border-surface-border bg-surface-800 p-5 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{profile.fullName}</h1>
          <div className="flex items-center gap-2 mt-1">
            {profile.currentTeam && (
              <span className="text-sm text-accent-blue font-medium">{profile.currentTeam.name}</span>
            )}
            {profile.primaryPosition && (
              <>
                <span className="text-gray-600">·</span>
                <span className="text-sm text-gray-400">{profile.primaryPosition.name}</span>
              </>
            )}
            {profile.primaryPosition?.abbreviation && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-surface-600 text-gray-400 font-mono">
                {profile.primaryPosition.abbreviation}
              </span>
            )}
          </div>
        </div>
        {profile.currentAge && (
          <div className="text-right">
            <span className="text-3xl font-bold text-gray-300">{profile.currentAge}</span>
            <p className="text-xs text-gray-500">years old</p>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 pt-4 border-t border-surface-border">
        {profile.height && <InfoPill label="Height" value={profile.height} />}
        {profile.weight && <InfoPill label="Weight" value={`${profile.weight} lbs`} />}
        {profile.batSide && <InfoPill label="Bats" value={profile.batSide === 'L' ? 'Left' : profile.batSide === 'R' ? 'Right' : 'Switch'} />}
        {profile.pitchHand && <InfoPill label="Throws" value={profile.pitchHand === 'L' ? 'Left' : 'Right'} />}
        {profile.birthDate && <InfoPill label="Born" value={fmtDate(profile.birthDate)} />}
        {profile.mlbDebutDate && <InfoPill label="MLB Debut" value={fmtDate(profile.mlbDebutDate)} />}
      </div>
    </div>
  );
}
