export type PieceType = 'kitten' | 'cat';
export type PlayerColor = 'orange' | 'gray';

export interface Position {
  row: number;
  col: number;
}

export interface Piece {
  type: PieceType;
  owner: PlayerColor;
  id: string;
}

export interface Player {
  color: PlayerColor;
  pool: Piece[];
  reserveCats: number;
}

export type GameBoard = (Piece | null)[][];

export interface GameState {
  board: GameBoard;
  players: {
    orange: Player;
    gray: Player;
  };
  currentPlayer: PlayerColor;
  winner: PlayerColor | null;
  selectedPiece: Piece | null;
  gamePhase: 'playing' | 'gameOver';
  message: string;
}

export interface MoveResult {
  success: boolean;
  graduated: boolean;
  won: boolean;
  message: string;
}
