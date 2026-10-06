import type { PlayerSearchResult } from '../lib/types';
import { teamColor } from '../lib/teamColors';
import Headshot from './Headshot';

interface Props {
  player: PlayerSearchResult;
  onClick: (player: PlayerSearchResult) => void;
  selected?: boolean;
  /** Keyboard focus from the search box's arrow keys. */
  highlighted?: boolean;
}

export default function PlayerCard({ player, onClick, selected, highlighted }: Props) {
  const team = player.currentTeam ? teamColor(player.currentTeam.id) : null;

  // Free agents and minor leaguers legitimately have no club — say nothing
  // rather than labelling them "unknown".
  const subtitle = [player.currentTeam?.name, player.primaryPosition?.abbreviation]
    .filter(Boolean)
    .join(' · ');

  return (
    <button
      role="option"
      aria-selected={selected}
      onClick={() => onClick(player)}
      className={`w-full text-left px-4 py-3 flex items-center gap-3 border-b border-border last:border-0 transition-colors duration-100 ${
        selected ? 'bg-accent/5' : highlighted ? 'bg-canvas' : 'hover:bg-canvas'
      }`}
    >
      <Headshot
        id={player.id}
        name={player.fullName}
        sizeClass="w-9 h-9"
        fallback={
          <span
            className="w-full h-full rounded-full flex items-center justify-center
                       text-2xs font-display font-bold text-white uppercase tracking-wide"
            style={{ backgroundColor: team?.dark ?? '#626A72' }}
          >
            {team?.abbr ?? '—'}
          </span>
        }
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-ink truncate">{player.fullName}</p>
        {subtitle ? (
          <p className="text-xs text-ink-muted truncate">{subtitle}</p>
        ) : (
          <p className="text-xs text-ink-muted truncate">Not on an active roster</p>
        )}
      </div>
      {team && (
        <span
          className="hidden sm:inline-flex text-2xs font-display font-bold px-1.5 py-0.5 rounded text-white flex-shrink-0"
          style={{ backgroundColor: team.dark }}
        >
          {team.abbr}
        </span>
      )}
      {player.batSide && (
        <span className="text-2xs text-ink-muted flex-shrink-0 font-mono" title="Bats / Throws">
          {player.batSide}/{player.pitchHand ?? '?'}
        </span>
      )}
    </button>
  );
}
