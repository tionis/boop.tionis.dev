/**
 * BOOP GAME TYPE DEFINITIONS
 * 
 * This file defines the core data structures for the Boop board game.
 * Understanding these types is essential for working with the game logic.
 * 
 * TYPESCRIPT BENEFITS:
 * - Compile-time error checking prevents many bugs
 * - IDE autocompletion makes development faster
 * - Clear contracts between functions and components
 * - Self-documenting code through explicit types
 */

/**
 * BASIC GAME TYPES
 */

// Piece types in Boop: kittens can become cats through graduation
export type PieceType = 'kitten' | 'cat';

// Player colors: orange always goes first in traditional Boop
export type PlayerColor = 'orange' | 'gray';

/**
 * POSITION AND PIECE INTERFACES
 */

// Represents a position on the 6x6 game board
export interface Position {
  row: number;    // 0-5, top to bottom
  col: number;    // 0-5, left to right
}

// A game piece with ownership and unique identification
export interface Piece {
  type: PieceType;      // What kind of piece (kitten or cat)
  owner: PlayerColor;   // Which player owns this piece
  id: string;          // Unique identifier for database tracking
}

/**
 * PLAYER STATE MANAGEMENT
 */

// Complete player state including available pieces
export interface Player {
  color: PlayerColor;           // Player's assigned color
  pool: Piece[];               // Pieces available to place on board
  reserveCats: number;         // Cats gained from graduation (not yet in pool)
}

/**
 * GAME BOARD REPRESENTATION
 */

// 6x6 grid where each cell can contain a piece or be empty
export type GameBoard = (Piece | null)[][];

/**
 * COMPLETE GAME STATE
 * 
 * This interface represents the entire state of a Boop game.
 * It's used for local game state management and testing.
 * 
 * NOTE: In the multiplayer version, this is distributed across
 * multiple InstantDB entities for real-time synchronization.
 */
export interface GameState {
  board: GameBoard;              // Current board state
  players: {                     // Both players' information
    orange: Player;
    gray: Player;
  };
  currentPlayer: PlayerColor;    // Whose turn it is
  winner: PlayerColor | null;    // Game winner (null if ongoing)
  selectedPiece: Piece | null;   // UI state: which piece player selected
  gamePhase: 'playing' | 'gameOver';  // High-level game state
  message: string;               // Status message for players
}

/**
 * MOVE RESULT FEEDBACK
 * 
 * Returned by move functions to communicate what happened.
 * This helps with UI updates and player feedback.
 */
export interface MoveResult {
  success: boolean;     // Was the move valid and executed?
  graduated: boolean;   // Did this move trigger a graduation?
  won: boolean;        // Did this move win the game?
  message: string;     // Human-readable description of what happened
}

/**
 * TYPE USAGE PATTERNS IN THE CODEBASE
 * 
 * 1. PieceType and PlayerColor: Used throughout for type safety
 * 2. Position: Coordinate calculations and board navigation
 * 3. Piece: Individual piece tracking and ownership
 * 4. Player: Pool management and piece counting
 * 5. GameBoard: 2D array operations and position checking
 * 6. GameState: Complete game representation (mostly for testing)
 * 7. MoveResult: Function return values and user feedback
 * 
 * LEARNING NOTES FOR REACT BEGINNERS:
 * - These types prevent common errors (wrong coordinates, invalid colors)
 * - TypeScript will catch mismatches at compile time, not runtime
 * - Union types (|) restrict values to specific options
 * - Interfaces define the shape of objects passed between functions
 * - Optional properties (?) indicate fields that might be missing
 * - Array types like (Piece | null)[][] represent 2D grids
 */
