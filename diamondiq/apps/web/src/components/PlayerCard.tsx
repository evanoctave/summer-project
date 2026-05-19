import { PlayerSearchResult } from '../lib/types';

interface Props {
  player: PlayerSearchResult;
  onClick: (player: PlayerSearchResult) => void;
  selected?: boolean;
}

export default function PlayerCard({ player, onClick, selected }: Props) {
  return (
    <button
      onClick={() => onClick(player)}
      className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-surface-600 transition-colors border-b border-surface-border last:border-0 ${
        selected ? 'bg-surface-600' : ''
      }`}
    >
      <div className="w-8 h-8 rounded-full bg-surface-border flex items-center justify-center flex-shrink-0 text-xs font-bold text-gray-400">
        {player.primaryNumber ?? '#'}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-100 truncate">{player.fullName}</p>
        <p className="text-xs text-gray-500 truncate">
          {player.currentTeam?.name ?? 'Unknown Team'}
          {player.primaryPosition?.abbreviation ? ` · ${player.primaryPosition.abbreviation}` : ''}
        </p>
      </div>
      {player.batSide && (
        <span className="text-xs text-gray-600 flex-shrink-0">
          B: {player.batSide} / T: {player.pitchHand ?? '?'}
        </span>
      )}
    </button>
  );
}
