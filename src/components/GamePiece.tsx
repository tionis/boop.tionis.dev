import { Piece } from '../types/game';

interface GamePieceProps {
  piece: Piece | null;
  isSelected?: boolean;
  onClick?: () => void;
  className?: string;
}

export function GamePiece({ 
  piece, 
  isSelected = false, 
  onClick, 
  className = '' 
}: GamePieceProps) {
  if (!piece) {
    return (
      <div 
        className={`w-12 h-12 rounded-full border-2 border-dashed border-gray-300 cursor-pointer hover:border-gray-400 ${className}`}
        onClick={onClick}
      />
    );
  }

  const baseClasses = "w-12 h-12 rounded-full border-2 flex items-center justify-center font-bold text-white cursor-pointer transition-all";
  const colorClasses = piece.owner === 'orange' 
    ? "bg-orange-500 border-orange-600 hover:bg-orange-600" 
    : "bg-gray-600 border-gray-700 hover:bg-gray-700";
  const selectedClasses = isSelected ? "ring-4 ring-blue-400 scale-110" : "";
  const sizeClasses = piece.type === 'cat' ? "text-lg" : "text-sm";

  return (
    <div 
      className={`${baseClasses} ${colorClasses} ${selectedClasses} ${sizeClasses} ${className}`}
      onClick={onClick}
    >
      {piece.type === 'cat' ? '🐱' : '🐾'}
    </div>
  );
}
