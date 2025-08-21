import { GameBoard, Piece, Player, Position, PlayerColor, GameState, MoveResult } from '../types/game';

export class BoopGame {
  private static BOARD_SIZE = 6;

  static createInitialGameState(): GameState {
    const orangePool: Piece[] = [];
    const grayPool: Piece[] = [];

    // Create 8 kittens for each player
    for (let i = 0; i < 8; i++) {
      orangePool.push({
        type: 'kitten',
        owner: 'orange',
        id: `orange-kitten-${i}`
      });
      grayPool.push({
        type: 'kitten',
        owner: 'gray',
        id: `gray-kitten-${i}`
      });
    }

    return {
      board: Array(this.BOARD_SIZE).fill(null).map(() => Array(this.BOARD_SIZE).fill(null)),
      players: {
        orange: {
          color: 'orange',
          pool: orangePool,
          reserveCats: 8
        },
        gray: {
          color: 'gray',
          pool: grayPool,
          reserveCats: 8
        }
      },
      currentPlayer: Math.random() > 0.5 ? 'orange' : 'gray',
      winner: null,
      selectedPiece: null,
      gamePhase: 'playing',
      message: 'Place a piece on the board'
    };
  }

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

  private static executeBoop(board: GameBoard, placedPosition: Position, players: any): void {
    const { row, col } = placedPosition;
    const directions = [
      [-1, -1], [-1, 0], [-1, 1],
      [0, -1],           [0, 1],
      [1, -1],  [1, 0],  [1, 1]
    ];

    const placedPiece = board[row][col];
    if (!placedPiece) return;

    for (const [dr, dc] of directions) {
      const adjacentRow = row + dr;
      const adjacentCol = col + dc;

      if (this.isValidPosition(adjacentRow, adjacentCol)) {
        const adjacentPiece = board[adjacentRow][adjacentCol];
        
        if (adjacentPiece) {
          // Cats cannot be booped by kittens
          if (placedPiece.type === 'kitten' && adjacentPiece.type === 'cat') {
            continue;
          }

          const targetRow = adjacentRow + dr;
          const targetCol = adjacentCol + dc;

          // Check if piece would be booped off the board
          if (!this.isValidPosition(targetRow, targetCol)) {
            // Return piece to owner's pool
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
