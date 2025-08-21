/**
 * BOOP GAME LOGIC UTILITIES
 * 
 * This file contains the core game logic for Boop, implemented as a class with static methods.
 * It handles all the complex rules and interactions of the board game.
 * 
 * KEY CONCEPTS FOR REACT BEGINNERS:
 * 1. This is pure game logic - no UI or React components here
 * 2. All methods are static - they don't need an instance of the class
 * 3. Functions take game state as input and return updated state
 * 4. This separates business logic from presentation (good architecture)
 * 
 * DESIGN PATTERNS USED:
 * - Static class methods for namespacing related functions
 * - Immutable-style updates (returns new state rather than mutating)
 * - Result objects for clear success/failure communication
 * - Position-based calculations for spatial game logic
 */

import { GameBoard, Piece, Player, Position, PlayerColor, GameState, MoveResult } from '../types/game';

/**
 * MAIN BOOP GAME CLASS
 * 
 * Contains all the logic needed to play Boop according to official rules.
 * This class is used primarily for testing and could power a local game mode.
 * 
 * NOTE: The multiplayer version uses different state management (InstantDB)
 * but relies on similar logic patterns demonstrated here.
 */
export class BoopGame {
  private static BOARD_SIZE = 6; // Standard Boop board is 6x6

  /**
   * CREATE INITIAL GAME STATE
   * 
   * Sets up a fresh game with all pieces in pools and empty board.
   * This demonstrates how to initialize complex nested state objects.
   * 
   * LEARNING POINTS:
   * - Array.fill() and map() for creating 2D arrays
   * - For loops for generating multiple similar objects
   * - Object structure matches TypeScript interfaces
   * - Math.random() for fair starting player selection
   */
  static createInitialGameState(): GameState {
    const orangePool: Piece[] = [];
    const grayPool: Piece[] = [];

    // Create 8 kittens for each player (standard Boop starting setup)
    for (let i = 0; i < 8; i++) {
      orangePool.push({
        type: 'kitten',
        owner: 'orange',
        id: `orange-kitten-${i}` // Unique IDs are crucial for React rendering
      });
      grayPool.push({
        type: 'kitten',
        owner: 'gray',
        id: `gray-kitten-${i}`
      });
    }

    return {
      // Create empty 6x6 board using nested Array.fill() and map()
      board: Array(this.BOARD_SIZE).fill(null).map(() => Array(this.BOARD_SIZE).fill(null)),
      players: {
        orange: {
          color: 'orange',
          pool: orangePool,        // Available pieces to place
          reserveCats: 8          // Cats that can be earned through graduation
        },
        gray: {
          color: 'gray',
          pool: grayPool,
          reserveCats: 8
        }
      },
      currentPlayer: Math.random() > 0.5 ? 'orange' : 'gray', // Random starting player
      winner: null,              // No winner yet
      selectedPiece: null,       // UI state for piece selection
      gamePhase: 'playing',      // Game is active
      message: 'Place a piece on the board'
    };
  }

  /**
   * PLACE PIECE (Main Move Function)
   * 
   * This is the primary function that handles a player's move.
   * It demonstrates complex validation, state updates, and side effects.
   * 
   * FUNCTION STRUCTURE PATTERN:
   * 1. Validate the move (early returns for errors)
   * 2. Execute the basic action (place piece)
   * 3. Handle side effects (booping, graduation)
   * 4. Check end conditions (win/lose)
   * 5. Return descriptive result
   * 
   * This pattern is common in game development and business logic.
   */
  static placePiece(gameState: GameState, piece: Piece, position: Position): MoveResult {
    const { board, players, currentPlayer } = gameState;
    const { row, col } = position;

    // Validate move
    if (row < 0 || row >= this.BOARD_SIZE || col < 0 || col >= this.BOARD_SIZE) {
      return { success: false, graduated: false, won: false, message: 'Invalid position' };
    }

    if (board[row][col] !== null) {
      return { success: false, graduated: false, won: false, message: 'Position already occupied' };
    }

    if (piece.owner !== currentPlayer) {
      return { success: false, graduated: false, won: false, message: 'Not your piece' };
    }

    // Place the piece
    board[row][col] = piece;
    
    // Remove piece from pool
    const playerPool = players[currentPlayer].pool;
    const pieceIndex = playerPool.findIndex(p => p.id === piece.id);
    if (pieceIndex !== -1) {
      playerPool.splice(pieceIndex, 1);
    }

    // Execute boop
    this.executeBoop(board, position, players);

    // Check for graduation
    const graduated = this.checkAndHandleGraduation(gameState, position);

    // Check for win conditions
    const won = this.checkWinConditions(gameState);

    return {
      success: true,
      graduated,
      won,
      message: won ? `${currentPlayer} wins!` : graduated ? 'Pieces graduated!' : 'Good move!'
    };
  }

  /**
   * EXECUTE BOOP (Core Game Mechanic)
   * 
   * This function implements the signature "boop" mechanic where placing a piece
   * pushes all adjacent pieces one space away in the direction away from the new piece.
   * 
   * ALGORITHM BREAKDOWN:
   * 1. Define all 8 adjacent directions (like a king in chess)
   * 2. For each direction, check if there's a piece to boop
   * 3. Apply boop rules (cats can boop kittens, kittens can't boop cats)
   * 4. Calculate where the piece would be pushed
   * 5. Handle edge cases (off-board, blocked by other pieces)
   * 
   * LEARNING POINTS:
   * - Nested loops for checking multiple directions
   * - Coordinate math for movement calculations  
   * - Early continue statements for rule exceptions
   * - Direct state mutation (board array modification)
   * 
   * WHY PRIVATE STATIC:
   * This is an internal helper function that shouldn't be called directly.
   * It's part of the placePiece workflow, not a standalone operation.
   */
  private static executeBoop(board: GameBoard, placedPosition: Position, players: any): void {
    const { row, col } = placedPosition;
    
    // All 8 adjacent directions: up-left, up, up-right, left, right, down-left, down, down-right
    const directions = [
      [-1, -1], [-1, 0], [-1, 1],  // Top row
      [0, -1],           [0, 1],   // Middle row (skip center)
      [1, -1],  [1, 0],  [1, 1]    // Bottom row
    ];

    const placedPiece = board[row][col];
    if (!placedPiece) return; // Safety check

    // Check each adjacent position for pieces to boop
    for (const [dr, dc] of directions) {
      const adjacentRow = row + dr;
      const adjacentCol = col + dc;

      // Only proceed if adjacent position is on the board
      if (this.isValidPosition(adjacentRow, adjacentCol)) {
        const adjacentPiece = board[adjacentRow][adjacentCol];
        
        if (adjacentPiece) {
          // BOOP RULE: Cats cannot be booped by kittens (but cats can boop anything)
          if (placedPiece.type === 'kitten' && adjacentPiece.type === 'cat') {
            continue; // Skip this piece, can't boop it
          }

          // Calculate where this piece would be pushed (same direction, one more space)
          const targetRow = adjacentRow + dr;
          const targetCol = adjacentCol + dc;

          // EDGE CASE: Piece would be pushed off the board
          if (!this.isValidPosition(targetRow, targetCol)) {
            // Return piece to owner's pool (pieces pushed off board go back to pool)
            board[adjacentRow][adjacentCol] = null;
            players[adjacentPiece.owner].pool.push(adjacentPiece);
            continue;
          }

          // Check for line of two blocking
          const targetPiece = board[targetRow][targetCol];
          if (targetPiece && this.wouldFormBlockingLine(board, adjacentPiece, { row: targetRow, col: targetCol })) {
            continue; // Cannot boop due to line of two blocking
          }

          // If target position is empty, move the piece
          if (!targetPiece) {
            board[targetRow][targetCol] = adjacentPiece;
            board[adjacentRow][adjacentCol] = null;
          }
        }
      }
    }
  }

  private static wouldFormBlockingLine(board: GameBoard, piece: Piece, targetPos: Position): boolean {
    const { row, col } = targetPos;
    const directions = [
      [0, 1], [1, 0], [1, 1], [1, -1] // horizontal, vertical, diagonal
    ];

    for (const [dr, dc] of directions) {
      // Check if there's already a piece in line that would block
      const nextRow = row + dr;
      const nextCol = col + dc;
      
      if (this.isValidPosition(nextRow, nextCol)) {
        const nextPiece = board[nextRow][nextCol];
        if (nextPiece) {
          return true; // Would form a blocking line
        }
      }
    }
    return false;
  }

  private static checkAndHandleGraduation(gameState: GameState, lastPlacedPosition: Position): boolean {
    const { board, players, currentPlayer } = gameState;
    const player = players[currentPlayer];

    // Check if all pieces are on board (alternative graduation)
    const piecesOnBoard = this.countPiecesOnBoard(board, currentPlayer);
    if (piecesOnBoard === 8 && player.pool.length === 0) {
      return this.handleAlternativeGraduation(gameState);
    }

    // Check for line of three graduation
    const lineOfThree = this.findLineOfThree(board, currentPlayer, lastPlacedPosition);
    if (lineOfThree.length > 0) {
      return this.handleLineGraduation(gameState, lineOfThree);
    }

    return false;
  }

  private static handleAlternativeGraduation(gameState: GameState): boolean {
    const { board, players, currentPlayer } = gameState;
    const player = players[currentPlayer];

    if (player.reserveCats <= 0) return false;

    // Find a kitten to remove
    for (let row = 0; row < this.BOARD_SIZE; row++) {
      for (let col = 0; col < this.BOARD_SIZE; col++) {
        const piece = board[row][col];
        if (piece && piece.owner === currentPlayer && piece.type === 'kitten') {
          board[row][col] = null; // Remove kitten from board
          player.reserveCats--;
          player.pool.push({
            type: 'cat',
            owner: currentPlayer,
            id: `${currentPlayer}-cat-${Date.now()}`
          });
          return true;
        }
      }
    }
    return false;
  }

  private static handleLineGraduation(gameState: GameState, linePositions: Position[]): boolean {
    const { board, players, currentPlayer } = gameState;
    const player = players[currentPlayer];

    let kittensToGraduate = 0;
    const catsToReturn: Piece[] = [];

    // Process the line
    for (const pos of linePositions) {
      const piece = board[pos.row][pos.col];
      if (piece) {
        if (piece.type === 'kitten') {
          kittensToGraduate++;
        } else if (piece.type === 'cat') {
          catsToReturn.push(piece);
        }
        board[pos.row][pos.col] = null; // Remove from board
      }
    }

    // Graduate kittens to cats
    const catsToAdd = Math.min(kittensToGraduate, player.reserveCats);
    player.reserveCats -= catsToAdd;

    // Add graduated cats and returned cats to pool
    for (let i = 0; i < catsToAdd; i++) {
      player.pool.push({
        type: 'cat',
        owner: currentPlayer,
        id: `${currentPlayer}-cat-${Date.now()}-${i}`
      });
    }

    // Return cats that were part of the line
    catsToReturn.forEach(cat => player.pool.push(cat));

    return true;
  }

  private static findLineOfThree(board: GameBoard, player: PlayerColor, centerPos: Position): Position[] {
    const directions = [
      [[0, 1], [0, -1]], // horizontal
      [[1, 0], [-1, 0]], // vertical
      [[1, 1], [-1, -1]], // diagonal
      [[1, -1], [-1, 1]]  // anti-diagonal
    ];

    for (const [dir1, dir2] of directions) {
      const line = [centerPos];
      
      // Check in first direction
      let pos = { row: centerPos.row + dir1[0], col: centerPos.col + dir1[1] };
      while (this.isValidPosition(pos.row, pos.col)) {
        const piece = board[pos.row][pos.col];
        if (piece && piece.owner === player) {
          line.push({ ...pos });
          pos.row += dir1[0];
          pos.col += dir1[1];
        } else {
          break;
        }
      }

      // Check in second direction
      pos = { row: centerPos.row + dir2[0], col: centerPos.col + dir2[1] };
      while (this.isValidPosition(pos.row, pos.col)) {
        const piece = board[pos.row][pos.col];
        if (piece && piece.owner === player) {
          line.unshift({ ...pos });
          pos.row += dir2[0];
          pos.col += dir2[1];
        } else {
          break;
        }
      }

      if (line.length >= 3) {
        return line.slice(0, 3); // Return first three in line
      }
    }

    return [];
  }

  private static checkWinConditions(gameState: GameState): boolean {
    const { board, currentPlayer } = gameState;

    // Check for three cats in a row
    if (this.hasThreeCatsInRow(board, currentPlayer)) {
      gameState.winner = currentPlayer;
      gameState.gamePhase = 'gameOver';
      return true;
    }

    // Check if all pieces on board are cats
    if (this.allPiecesAreCats(board, currentPlayer)) {
      gameState.winner = currentPlayer;
      gameState.gamePhase = 'gameOver';
      return true;
    }

    return false;
  }

  private static hasThreeCatsInRow(board: GameBoard, player: PlayerColor): boolean {
    const directions = [
      [0, 1], [1, 0], [1, 1], [1, -1]
    ];

    for (let row = 0; row < this.BOARD_SIZE; row++) {
      for (let col = 0; col < this.BOARD_SIZE; col++) {
        const piece = board[row][col];
        if (piece && piece.owner === player && piece.type === 'cat') {
          for (const [dr, dc] of directions) {
            let count = 1;
            let r = row + dr;
            let c = col + dc;
            
            while (this.isValidPosition(r, c)) {
              const nextPiece = board[r][c];
              if (nextPiece && nextPiece.owner === player && nextPiece.type === 'cat') {
                count++;
                if (count >= 3) return true;
                r += dr;
                c += dc;
              } else {
                break;
              }
            }
          }
        }
      }
    }
    return false;
  }

  private static allPiecesAreCats(board: GameBoard, player: PlayerColor): boolean {
    const pieces = this.getPiecesOnBoard(board, player);
    return pieces.length === 8 && pieces.every(piece => piece.type === 'cat');
  }

  private static getPiecesOnBoard(board: GameBoard, player: PlayerColor): Piece[] {
    const pieces: Piece[] = [];
    for (let row = 0; row < this.BOARD_SIZE; row++) {
      for (let col = 0; col < this.BOARD_SIZE; col++) {
        const piece = board[row][col];
        if (piece && piece.owner === player) {
          pieces.push(piece);
        }
      }
    }
    return pieces;
  }

  private static countPiecesOnBoard(board: GameBoard, player: PlayerColor): number {
    return this.getPiecesOnBoard(board, player).length;
  }

  private static isValidPosition(row: number, col: number): boolean {
    return row >= 0 && row < this.BOARD_SIZE && col >= 0 && col < this.BOARD_SIZE;
  }

  static switchTurn(gameState: GameState): void {
    gameState.currentPlayer = gameState.currentPlayer === 'orange' ? 'gray' : 'orange';
  }
}

/**
 * GAME LOGIC ARCHITECTURE SUMMARY
 * 
 * This file demonstrates several important software development concepts:
 * 
 * 1. SEPARATION OF CONCERNS:
 *    - Pure game logic separate from UI components
 *    - Business rules isolated from presentation logic
 *    - Easy to test without React/DOM dependencies
 * 
 * 2. FUNCTIONAL PROGRAMMING PATTERNS:
 *    - Static methods that don't modify global state
 *    - Clear input/output contracts with TypeScript
 *    - Predictable behavior makes debugging easier
 * 
 * 3. GAME DEVELOPMENT TECHNIQUES:
 *    - State validation before mutations
 *    - Complex rule interactions broken into smaller functions
 *    - Spatial calculations for board game mechanics
 *    - Win condition checking as separate concerns
 * 
 * 4. ERROR HANDLING:
 *    - Early returns for invalid states
 *    - Descriptive error messages for debugging
 *    - Safe defaults and null checks
 * 
 * 5. PERFORMANCE CONSIDERATIONS:
 *    - Private methods to limit public API surface
 *    - Efficient board scanning algorithms
 *    - Minimal object creation in hot paths
 * 
 * LEARNING OPPORTUNITIES FOR REACT BEGINNERS:
 * 
 * - Study how complex business logic can be separate from UI
 * - Observe patterns for handling multi-step operations
 * - Learn about coordinate systems and spatial algorithms
 * - See how TypeScript interfaces guide implementation
 * - Understand the value of comprehensive function documentation
 * 
 * This style of game logic organization makes it easier to:
 * - Write unit tests for game rules
 * - Port to different UI frameworks
 * - Debug rule interactions
 * - Add new features without breaking existing ones
 * - Onboard new developers with clear documentation
 */
