import { PlayerSearchResult } from '../lib/types';

interface Props {
  player: PlayerSearchResult;
  onClick: (player: PlayerSearchResult) => void;
  selected?: boolean;
}

function Initials({ name }: { name: string }) {
  const parts = name.trim().split(' ');
  const initials = parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`
    : name.slice(0, 2);
  return (
    <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0 text-xs font-bold text-accent uppercase">
      {initials}
    </div>
  );
}

export default function PlayerCard({ player, onClick, selected }: Props) {
  return (
    <button
      onClick={() => onClick(player)}
      className={`w-full text-left px-4 py-3 flex items-center gap-3 border-b border-border last:border-0 transition-colors duration-100 ${
        selected ? 'bg-accent/5' : 'hover:bg-canvas'
      }`}
    >
      <Initials name={player.fullName} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-ink truncate">{player.fullName}</p>
        <p className="text-xs text-ink-muted truncate">
          {player.currentTeam?.name ?? 'Unknown Team'}
          {player.primaryPosition?.abbreviation ? ` · ${player.primaryPosition.abbreviation}` : ''}
        </p>
      </div>
      {player.batSide && (
        <span className="text-2xs text-ink-muted flex-shrink-0 font-mono">
          {player.batSide}/{player.pitchHand ?? '?'}
        </span>
      )}
    </button>
  );
}
