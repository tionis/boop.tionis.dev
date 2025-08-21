import { GameBoard as GameBoardType, Piece, Position } from '../types/game';
import { GamePiece } from './GamePiece';

interface GameBoardProps {
  board: GameBoardType;
  onCellClick: (position: Position) => void;
  selectedPiece: Piece | null;
}

export function GameBoard({ board, onCellClick, selectedPiece }: GameBoardProps) {
  return (
    <div className="grid grid-cols-6 gap-2 p-4 bg-amber-100 rounded-lg border-4 border-amber-300">
      {board.map((row, rowIndex) =>
        row.map((piece, colIndex) => (
          <div
            key={`${rowIndex}-${colIndex}`}
            className="w-16 h-16 bg-amber-50 rounded-lg border-2 border-amber-200 flex items-center justify-center cursor-pointer hover:bg-amber-100 transition-colors"
            onClick={() => onCellClick({ row: rowIndex, col: colIndex })}
          >
            <GamePiece 
              piece={piece} 
              isSelected={!!(selectedPiece && piece?.id === selectedPiece.id)}
            />
          </div>
        ))
      )}
    </div>
  );
}
