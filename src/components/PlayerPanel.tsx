import { Player, Piece, PlayerColor } from '../types/game';
import { GamePiece } from './GamePiece';

interface PlayerPanelProps {
  player: Player;
  isCurrentPlayer: boolean;
  selectedPiece: Piece | null;
  onPieceSelect: (piece: Piece) => void;
}

export function PlayerPanel({ player, isCurrentPlayer, selectedPiece, onPieceSelect }: PlayerPanelProps) {
  const borderColor = player.color === 'orange' ? 'border-orange-400' : 'border-gray-400';
  const activeBorder = isCurrentPlayer ? 'border-4 ring-2 ring-blue-300' : 'border-2';
  
  return (
    <div className={`p-4 rounded-lg bg-white ${borderColor} ${activeBorder} transition-all`}>
      <div className="flex items-center gap-2 mb-3">
        <div className={`w-4 h-4 rounded-full ${player.color === 'orange' ? 'bg-orange-500' : 'bg-gray-600'}`} />
        <h3 className="font-bold text-lg capitalize">{player.color} Player</h3>
        {isCurrentPlayer && <span className="text-sm text-blue-600 font-medium">Your Turn</span>}
      </div>
      
      <div className="mb-3">
        <p className="text-sm text-gray-600 mb-2">Reserve Cats: {player.reserveCats}</p>
        <p className="text-sm text-gray-600 mb-2">Pool: {player.pool.length} pieces</p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {player.pool.map((piece) => (
          <div key={piece.id} className="flex justify-center">
            <GamePiece
              piece={piece}
              isSelected={selectedPiece?.id === piece.id}
              onClick={() => onPieceSelect(piece)}
              className="w-10 h-10"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
