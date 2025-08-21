'use client';

/**
 * ENHANCED MULTIPLAYER BOOP GAME
 * 
 * This component implements the full Boop board game with real-time multiplayer support.
 * Boop is a strategy game where players place kittens and cats to push opponents' pieces
 * off the board or graduate their own pieces.
 * 
 * GAME RULES SUMMARY:
 * 1. Players take turns placing kittens (🐱) or cats (🦁) on a 6x6 board
 * 2. When a piece is placed, it "boops" (pushes) all adjacent pieces one space away
 * 3. If a pushed piece would go off the board, it's removed from the game
 * 4. After ALL booping is complete, check for graduations:
 *    - If a player has 3+ pieces in a row (any direction), they "graduate"
 *    - All pieces in that line are removed and kittens become cats in the player's pool
 *    - If all 3 pieces were already cats → that player wins!
 * 5. Win conditions: 3 cats in a row OR 8 cats on the board
 * 
 * TECHNICAL ARCHITECTURE:
 * - Uses InstantDB for real-time multiplayer synchronization
 * - Animation system shows piece movements, graduations, and falling pieces
 * - State management with React hooks for UI and game state
 * - Comprehensive game logic with proper rule enforcement
 */

import React, { useState, useEffect } from 'react';
import { db } from '@/lib/instant';
import { id } from '@instantdb/react';

/**
 * GAME SETTINGS CONFIGURATION
 * 
 * Controls optional game features that can be enabled/disabled
 */
type GameSettings = {
  allowChainReactions: boolean; // If true, pushed pieces can push other pieces (advanced mode)
};

// Default settings for a standard Boop game
const defaultSettings: GameSettings = {
  allowChainReactions: false, // Standard Boop doesn't use chain reactions
};

/**
 * UTILITY FUNCTIONS FOR BOARD COORDINATES
 * 
 * These functions convert between different coordinate representations:
 * - Database stores positions as strings like "2,3" 
 * - Game logic uses arrays like [2, 3]
 * - This separation allows database format changes without affecting game logic
 */
function positionToCoords(position: string): [number, number] {
  return position.split(',').map(Number) as [number, number];
}

function coordsToPosition(row: number, col: number): string {
  return `${row},${col}`;
}

/**
 * GET ALL ADJACENT POSITIONS (8-directional)
 * 
 * In Boop, a piece affects all 8 surrounding squares (like a king in chess).
 * This function returns all valid adjacent positions for booping calculations.
 * 
 * @param row - Current row (0-5)
 * @param col - Current column (0-5) 
 * @returns Array of [row, col] coordinates for all 8 adjacent squares
 */
function getAdjacentPositions(row: number, col: number): Array<[number, number]> {
  const positions: Array<[number, number]> = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue; // Skip the center piece itself
      const newRow = row + dr;
      const newCol = col + dc;
      if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 6) {
        positions.push([newRow, newCol]);
      }
    }
  }
  return positions;
}

/**
 * CHECK FOR THREE-IN-A-LINE PATTERNS (Graduation Detection)
 * 
 * This is the core function for detecting graduations in Boop.
 * According to the rules, when a player has 3+ pieces in a line (horizontal,
 * vertical, or diagonal), those pieces "graduate" - they're removed from the
 * board and kittens become cats in the player's pool.
 * 
 * IMPORTANT: This only checks if pieces exist in a line, not their types.
 * The graduation logic later determines if it's a win (3 cats) or graduation (mixed).
 * 
 * @param board - Current board state (6x6 grid)
 * @param row - Starting row to check from
 * @param col - Starting column to check from  
 * @param owner - Player color ('orange' or 'gray') to check for
 * @returns Array of [row,col] coordinates if 3+ in line found, null otherwise
 */
function checkThreeInLine(board: any[][], row: number, col: number, owner: string): Array<[number, number]> | null {
  // Check all 4 possible directions for lines
  const directions = [
    [0, 1],  // horizontal (left-right)
    [1, 0],  // vertical (up-down)  
    [1, 1],  // diagonal (top-left to bottom-right)
    [1, -1]  // diagonal (top-right to bottom-left)
  ];

  for (const [dx, dy] of directions) {
    const line: Array<[number, number]> = [[row, col]]; // Start with the current piece
    
    // Check forward direction (positive dx, dy)
    for (let i = 1; i < 3; i++) {
      const newRow = row + dx * i;
      const newCol = col + dy * i;
      if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 6 && 
          board[newRow][newCol]?.owner === owner) {
        line.push([newRow, newCol]);
      } else {
        break; // Stop if we hit empty space or opponent piece
      }
    }
    
    // Check backward direction (negative dx, dy)
    for (let i = 1; i < 3; i++) {
      const newRow = row - dx * i;
      const newCol = col - dy * i;
      if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 6 && 
          board[newRow][newCol]?.owner === owner) {
        line.unshift([newRow, newCol]); // Add to beginning to maintain order
      } else {
        break; // Stop if we hit empty space or opponent piece
      }
    }
    
    // If we found 3 or more pieces in a line, return the first 3
    if (line.length >= 3) {
      return line.slice(0, 3); // Return exactly 3 pieces for graduation
    }
  }
  
  return null;
}

function checkWinCondition(board: any[][], pieces: any[], playerId: string): boolean {
  console.log('🏆 Checking win condition for player', playerId);
  
  // Check for 3 cats in a row
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const cell = board[row][col];
      if (cell?.playerId === playerId && cell?.type === 'cat') {
        const line = checkThreeInLine(board, row, col, cell.owner);
        if (line) {
          console.log('Found 3-in-a-line at:', line);
          // Check if all pieces in line are cats
          const piecesInLine = line.map(([r, c]) => board[r][c]);
          const allCats = piecesInLine.every(piece => piece?.type === 'cat' && piece?.playerId === playerId);
          console.log('Pieces in line:', piecesInLine.map(p => p ? `${p.type} (${p.playerId})` : 'null'));
          console.log('All cats of same player?', allCats);
          if (allCats) {
            console.log('🎉 WIN: 3 cats in a row!');
            return true;
          }
        }
      }
    }
  }
  
  // Check for 8 cats on board
  const playerPiecesOnBoard = pieces.filter(p => p.playerId === playerId && !p.inPool);
  const catsOnBoard = playerPiecesOnBoard.filter(p => p.type === 'cat');
  console.log(`Player ${playerId} has ${catsOnBoard.length} cats on board`);
  if (catsOnBoard.length === 8) {
    console.log('🎉 WIN: 8 cats on board!');
    return true;
  }
  
  console.log('No win condition met');
  return false;
}

export default function EnhancedMultiplayerBoop() {
  /**
   * GAME SESSION STATE
   * 
   * These states manage the game creation and joining flow.
   * Players must either create a new game or join an existing one.
   */
  const [gameId, setGameId] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState('');
  const [gameCode, setGameCode] = useState('');
  const [showJoinCreate, setShowJoinCreate] = useState(true);
  const [selectedPieceType, setSelectedPieceType] = useState<'kitten' | 'cat'>('kitten');
  const [isJoining, setIsJoining] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [gameSettings, setGameSettings] = useState<GameSettings>(defaultSettings);
  const [showSettings, setShowSettings] = useState(false);
  
  /**
   * ANIMATION STATE MANAGEMENT
   * 
   * These sets track which pieces are currently in motion.
   * React uses these to apply CSS classes and prevent user interactions.
   * 
   * WHY SETS INSTEAD OF ARRAYS:
   * - O(1) lookup time for checking if piece is animating
   * - Automatic deduplication of piece IDs
   * - Efficient add/remove operations
   */
  const [animatingPieces, setAnimatingPieces] = useState<Set<string>>(new Set());
  const [graduatingPieces, setGraduatingPieces] = useState<Set<string>>(new Set());
  const [fallingPieces, setFallingPieces] = useState<Set<string>>(new Set());
  const [isAnimating, setIsAnimating] = useState(false);

  /**
   * REAL-TIME DATABASE QUERY
   * 
   * InstantDB's useQuery hook automatically subscribes to database changes.
   * This is the foundation of our real-time multiplayer system.
   * 
   * QUERY STRUCTURE:
   * - Only queries when gameId exists (conditional querying)
   * - Fetches related data: games, players, pieces
   * - Automatically re-renders component when data changes
   * 
   * REAL-TIME BENEFITS:
   * - No manual polling or refresh needed
   * - Instant updates when opponent makes moves
   * - Handles network reconnection automatically
   */
  const { isLoading, error, data } = db.useQuery(
    gameId
      ? {
          games: {
            $: {
              where: { id: gameId },
            },
          },
          players: {
            $: {
              where: { gameId },
            },
          },
          pieces: {
            $: {
              where: { gameId },
            },
          },
        }
      : {}
  );

  /**
   * DERIVED STATE CALCULATIONS
   * 
   * These values are computed from the database query results.
   * React will automatically recalculate them when the data changes.
   * 
   * PERFORMANCE NOTES:
   * - These could be wrapped in useMemo for optimization
   * - Currently re-computed on every render (acceptable for small datasets)
   * - Consider memoization if performance becomes an issue
   */
  const currentGame = data?.games?.[0];
  const players = data?.players || [];
  const pieces = data?.pieces || [];
  const currentPlayer = players.find(p => p.id === playerId);
  const opponentPlayer = players.find(p => p.id !== playerId);

  // Parse game settings from the current game
  const currentGameSettings: GameSettings = currentGame?.settings 
    ? JSON.parse(currentGame.settings) 
    : defaultSettings;

  /**
   * BOARD STATE RECONSTRUCTION
   * 
   * Convert the flat pieces array into a 2D board representation.
   * This transformation happens on every render but could be optimized with useMemo.
   * 
   * PROCESS:
   * 1. Create empty 6x6 grid
   * 2. Place each piece at its stored position
   * 3. Add player color information for game logic
   * 
   * WHY NOT STORE BOARD DIRECTLY:
   * - InstantDB works best with flat, normalized data
   * - Individual pieces can be updated independently
   * - Easier to track piece history and animations
   */
  const board: Array<Array<any | null>> = Array(6).fill(null).map(() => Array(6).fill(null));
  pieces.forEach(piece => {
    if (piece.position && !piece.inPool) { // Only pieces on the board
      const [row, col] = positionToCoords(piece.position);
      if (row >= 0 && row < 6 && col >= 0 && col < 6) {
        const player = players.find(p => p.id === piece.playerId);
        board[row][col] = {
          ...piece,
          owner: player?.color || 'unknown' // Add color for game logic
        };
      }
    }
  });

  const isMyTurn = currentGame?.currentPlayer === playerId;
  const myPoolPieces = pieces.filter(p => p.playerId === playerId && p.inPool);

  /**
   * GAME CREATION AND MANAGEMENT FUNCTIONS
   * 
   * These functions handle the multiplayer game lifecycle:
   * - Creating new games with initial setup
   * - Joining existing games by code
   * - Managing player connections and piece distribution
   * 
   * DATABASE TRANSACTIONS:
   * All game setup uses InstantDB transactions to ensure data consistency.
   * Multiple related records (game, players, pieces) are created atomically.
   */

  // Create a new game
  const createGame = async () => {
    if (!playerName.trim()) return;
    
    setIsCreating(true);
    
    const newGameId = id();
    const newPlayerId = id();
    const userId = `user_${Date.now()}`;

    console.log('Creating new game:', newGameId, 'with player:', newPlayerId);

    try {
      console.log('Creating game and player...');
      await db.transact([
        db.tx.games[newGameId].update({
          createdAt: Date.now(),
          currentPlayer: newPlayerId,
          status: 'waiting',
          updatedAt: Date.now(),
          settings: JSON.stringify(gameSettings),
        }),
        db.tx.players[newPlayerId].update({
          gameId: newGameId,
          userId: userId,
          name: playerName,
          color: 'orange',
          reserveCats: 8,
        }),
      ]);

      // Create initial pieces (8 kittens)
      console.log('Creating initial pieces...');
      const pieceTransactions = [];
      for (let i = 0; i < 8; i++) {
        const pieceId = id();
        pieceTransactions.push(
          db.tx.pieces[pieceId].update({
            gameId: newGameId,
            playerId: newPlayerId,
            type: 'kitten',
            inPool: true,
          })
        );
      }
      await db.transact(pieceTransactions);

      console.log('Game creation successful!');
      setGameId(newGameId);
      setPlayerId(newPlayerId);
      setShowJoinCreate(false);
    } catch (err) {
      console.error('Error creating game:', err);
      console.error('Error details:', JSON.stringify(err, null, 2));
      alert('Failed to create game. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  // Join an existing game
  const joinGame = async () => {
    if (!playerName.trim() || !gameCode.trim()) return;

    setIsJoining(true);
    console.log('Attempting to join game:', gameCode, 'as player:', playerName);

    try {
      const newPlayerId = id();
      const userId = `user_${Date.now()}`;

      console.log('Generated player ID:', newPlayerId);

      // First check if the game exists by trying to add a player
      console.log('Creating player...');
      await db.transact([
        db.tx.players[newPlayerId].update({
          gameId: gameCode,
          userId: userId,
          name: playerName,
          color: 'gray',
          reserveCats: 8,
        }),
      ]);

      // Create initial pieces (8 kittens)
      console.log('Creating initial pieces...');
      const pieceTransactions = [];
      for (let i = 0; i < 8; i++) {
        const pieceId = id();
        pieceTransactions.push(
          db.tx.pieces[pieceId].update({
            gameId: gameCode,
            playerId: newPlayerId,
            type: 'kitten',
            inPool: true,
          })
        );
      }
      await db.transact(pieceTransactions);

      // Update game status to playing (if it exists)
      console.log('Updating game status...');
      await db.transact([
        db.tx.games[gameCode].update({
          status: 'playing',
          updatedAt: Date.now(),
        }),
      ]);

      // Set the local state after successful join
      console.log('Join successful! Setting local state...');
      setGameId(gameCode);
      setPlayerId(newPlayerId);
      setShowJoinCreate(false);
      
    } catch (err) {
      console.error('Error joining game:', err);
      console.error('Error details:', JSON.stringify(err, null, 2));
      alert('Could not join game. Please check that the game code is correct and the game exists.');
    } finally {
      setIsJoining(false);
    }
  };

  // Enhanced place piece with animations
  const placePiece = async (row: number, col: number) => {
    if (!isMyTurn || board[row][col] !== null || !playerId || !gameId || isAnimating) return;

    const availablePiece = myPoolPieces.find(p => p.type === selectedPieceType);
    if (!availablePiece) return;

    try {
      console.log('=== PLACING PIECE WITH ANIMATIONS ===', row, col, selectedPieceType);
      setIsAnimating(true);
      
      // 1. Place the piece immediately (no animation needed for placement)
      await db.transact([
        db.tx.pieces[availablePiece.id].update({
          position: coordsToPosition(row, col),
          inPool: false,
        })
      ]);

      // 2. Calculate all effects but execute them with animations
      const workingBoard = board.map(row => [...row]);
      const currentPlayer = players.find(p => p.id === playerId);
      
      workingBoard[row][col] = {
        ...availablePiece,
        type: selectedPieceType,
        playerId: playerId,
        position: coordsToPosition(row, col),
        owner: currentPlayer?.color || 'unknown'
      };
      
      // 3. Calculate all movements and graduations
      const animationSequence = await calculateAnimationSequence(row, col, selectedPieceType, workingBoard);
      
      // 4. Execute animations sequentially
      await executeAnimationSequence(animationSequence);
      
      // 5. Finalize the move
      setTimeout(async () => {
        try {
          await finalizeMove();
          setIsAnimating(false);
        } catch (err) {
          console.error('Error in post-move processing:', err);
          setIsAnimating(false);
        }
      }, 300);

    } catch (err) {
      console.error('Error placing piece:', err);
      setIsAnimating(false);
    }
  };

  /**
   * CALCULATE ANIMATION SEQUENCE (Visual Feedback System)
   * 
   * This function calculates all the movements and effects that will happen
   * when a piece is placed, BEFORE actually updating the database.
   * 
   * WHY WE CALCULATE FIRST:
   * - Provides smooth visual feedback to players
   * - Allows us to show animations before database commits
   * - Prevents visual glitches from database latency
   * - Enables proper sequencing of complex multi-step moves
   * 
   * GAME MECHANICS IMPLEMENTED:
   * 1. BOOPING: When placed, a piece pushes adjacent pieces away
   * 2. CHAIN REACTIONS: Moved pieces can trigger additional boops (if enabled)
   * 3. FALLING: Pieces pushed off the board return to owner's pool
   * 4. BLOCKING: Pieces can't move into occupied spaces
   * 
   * ANIMATION STEPS GENERATED:
   * - 'move': Pieces being pushed to new positions
   * - 'fall': Pieces being pushed off the board
   * - 'graduation': Three-in-line pieces being removed (handled separately)
   * 
   * @param sourceRow - Row where new piece is placed
   * @param sourceCol - Column where new piece is placed  
   * @param sourcePieceType - Type of piece being placed ('kitten' or 'cat')
   * @param currentBoard - Current board state before placement
   * @returns Array of animation steps with pieces and database transactions
   */
  const calculateAnimationSequence = async (sourceRow: number, sourceCol: number, sourcePieceType: string, currentBoard: any[][]) => {
    console.log('Calculating animation sequence...');
    
    // Each animation step contains pieces to move and database transactions
    const animationSteps: Array<{
      type: 'move' | 'graduation' | 'fall';
      pieces: Array<{id: string, fromRow?: number, fromCol?: number, toRow?: number, toCol?: number}>;
      transactions: any[];
    }> = [];
    
    const processedPieces = new Set<string>(); // Prevent infinite loops in chain reactions
    
    // BOOPING QUEUE SYSTEM
    // Start with the newly placed piece as the first "booper"
    // In chain reactions, moved pieces can also become boopers
    const boopQueue = [{row: sourceRow, col: sourceCol, type: selectedPieceType}];
    
    let iteration = 0;
    const maxIterations = currentGameSettings.allowChainReactions ? 5 : 1;
    
    // MAIN BOOPING LOOP
    // Process each piece in the boop queue until all effects are resolved
    while (boopQueue.length > 0 && iteration < maxIterations) {
      iteration++;
      const currentBooper = boopQueue.shift()!; // Get next piece to process
      const booperKey = `${currentBooper.row},${currentBooper.col}`;
      
      // Skip if we've already processed this piece (prevents loops)
      if (processedPieces.has(booperKey)) continue;
      processedPieces.add(booperKey);
      
      // Find all pieces adjacent to current booper
      const adjacentPositions = getAdjacentPositions(currentBooper.row, currentBooper.col);
      const moveTransactions = [];    // Database updates for piece movements
      const movePieces = [];          // Animation data for moving pieces
      const fallTransactions = [];    // Database updates for falling pieces
      const fallPieces = [];          // Animation data for falling pieces
      const newlyMovedPieces = [];    // Pieces that might trigger chain reactions
      
      // CHECK EACH ADJACENT POSITION FOR BOOPING
      for (const [adjRow, adjCol] of adjacentPositions) {
        const adjacentPiece = currentBoard[adjRow]?.[adjCol];
        
        if (adjacentPiece) {
          // BOOP RULES: Can this piece be booped by the current booper?
          // - Cats can boop anything (kittens and other cats)
          // - Kittens can only boop other kittens
          const canBoop = currentBooper.type === 'cat' || adjacentPiece.type === 'kitten';
          
          if (canBoop) {
            // Calculate where the piece would be pushed
            // Direction = away from the booper
            const pushRow = adjRow + (adjRow - currentBooper.row);
            const pushCol = adjCol + (adjCol - currentBooper.col);
            
            // Check if push destination is valid (on board)
            if (pushRow >= 0 && pushRow < 6 && pushCol >= 0 && pushCol < 6) {
              // Check if destination is empty
              if (!currentBoard[pushRow]?.[pushCol]) {
                // VALID MOVE: Piece can be pushed to empty space
                
                // Database transaction: Update piece position
                moveTransactions.push(
                  db.tx.pieces[adjacentPiece.id].update({
                    position: coordsToPosition(pushRow, pushCol),
                  })
                );
                
                // Animation data: From and to coordinates for smooth movement
                movePieces.push({
                  id: adjacentPiece.id,
                  fromRow: adjRow,
                  fromCol: adjCol,
                  toRow: pushRow,
                  toCol: pushCol
                });
                
                // Update our simulation board for subsequent calculations
                currentBoard[pushRow][pushCol] = {
                  ...adjacentPiece,
                  position: coordsToPosition(pushRow, pushCol)
                };
                currentBoard[adjRow][adjCol] = null; // Clear old position
                
                // CHAIN REACTION SETUP
                // If chain reactions are enabled, this moved piece can boop others
                if (currentGameSettings.allowChainReactions) {
                  newlyMovedPieces.push({
                    row: pushRow,
                    col: pushCol,
                    type: adjacentPiece.type
                  });
                }
              }
            } else {
              // PIECE FALLS OFF BOARD
              // When pushed beyond the board edge, pieces return to owner's pool
              // This is a key Boop mechanic - aggressive play can backfire!
              
              // Database transaction: Remove from board, return to pool
              fallTransactions.push(
                db.tx.pieces[adjacentPiece.id].update({
                  position: null,    // No longer on board
                  inPool: true,      // Back in player's pool
                })
              );
              
              // Animation data: Show piece falling off the edge
              fallPieces.push({
                id: adjacentPiece.id,
                fromRow: adjRow,
                fromCol: adjCol
                // Note: No toRow/toCol for falling pieces
              });
              
              // Update simulation board
              currentBoard[adjRow][adjCol] = null;
            }
          }
        }
      }
      
      // CREATE ANIMATION STEPS
      // Group movements and falls into separate animation steps
      // This allows for proper visual sequencing
      
      // Add move step if we have moves
      if (movePieces.length > 0) {
        animationSteps.push({
          type: 'move',
          pieces: movePieces,
          transactions: moveTransactions
        });
      }
      
      // Add fall step if we have falls
      if (fallPieces.length > 0) {
        animationSteps.push({
          type: 'fall',
          pieces: fallPieces,
          transactions: fallTransactions
        });
      }
      
      // CHAIN REACTION CONTINUATION
      // Add newly moved pieces to the boop queue for next iteration
      boopQueue.push(...newlyMovedPieces);
      
      // Standard Boop rules: no chain reactions, just one round of booping
      if (!currentGameSettings.allowChainReactions) {
        break;
      }
    }
    
    // GRADUATION DETECTION (AFTER ALL BOOPING IS COMPLETE)
    // This is crucial timing - graduations happen AFTER booping, not during
    // Check for any 3-in-a-line patterns that need to graduate
    
    console.log('🎓 Checking for graduations after booping phase...');
    const currentPlayer = players.find(p => p.id === playerId);
    if (currentPlayer) {
      // SCAN ENTIRE BOARD FOR GRADUATION OPPORTUNITIES
      // We must check every position where the current player has a piece
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
          const piece = currentBoard[row][col];
          if (piece && piece.playerId === currentPlayer.id) {
            const graduationLine = checkThreeInLine(currentBoard, row, col, currentPlayer.color);
            if (graduationLine) {
              console.log(`Graduation found at (${row},${col}):`, graduationLine);
              
              // DETERMINE GRADUATION TYPE
              // Get all pieces in the line belonging to current player
              const piecesInLine = graduationLine.map(([r, c]) => currentBoard[r][c])
                .filter(p => p && p.playerId === currentPlayer.id);
              const catsInLine = piecesInLine.filter(p => p?.type === 'cat');
              
              // WIN CONDITION CHECK: 3 cats in a row = instant win
              if (piecesInLine.length === 3 && catsInLine.length === 3) {
                console.log('🏆 WIN CONDITION: 3 cats in a row detected after booping!');
                // Add a win step to end the game immediately
                if (gameId) {
                  animationSteps.push({
                    type: 'win' as any,
                    pieces: [],
                    transactions: [db.tx.games[gameId].update({
                      status: 'finished',
                      winner: currentPlayer.id,
                      updatedAt: Date.now(),
                    })]
                  });
                }
                // Return immediately - game ends with win, no further processing needed
                return animationSteps;
              }
              
              // REGULAR GRADUATION: Remove 3-in-line pieces and upgrade kittens to cats
              // This is the standard graduation mechanic in Boop
              const graduationTransactions = handleGraduationInCalculation(graduationLine, currentBoard, currentPlayer);
              const graduatedPieces = graduationLine.map(([gRow, gCol]) => {
                const piece = currentBoard[gRow][gCol];
                // Remove pieces from board - they graduate and return to pool as cats
                currentBoard[gRow][gCol] = null;
                return {id: piece?.id || '', fromRow: gRow, fromCol: gCol};
              }).filter(p => p.id);
              
              // Add graduation animation step
              if (graduatedPieces.length > 0) {
                animationSteps.push({
                  type: 'graduation',
                  pieces: graduatedPieces,
                  transactions: graduationTransactions
                });
                
                // IMPORTANT: Only handle one graduation at a time
                // Multiple simultaneous graduations can cause database conflicts
                // Let this graduation complete, then next turn can handle others
                break;
              }
            }
          }
        }
      }
    }
    
    return animationSteps;
  };

  /**
   * EXECUTE ANIMATION SEQUENCE (Visual Presentation)
   * 
   * This function takes the calculated animation steps and presents them
   * to the user with proper timing and visual effects.
   * 
   * ANIMATION TYPES:
   * - 'move': Smooth sliding of pieces across the board
   * - 'fall': Pieces disappearing off the edge
   * - 'graduation': Pieces dissolving and returning to pool
   * - 'win': Special effects for game-ending moves
   * 
   * TIMING CONSIDERATIONS:
   * - Each step waits for CSS animations to complete
   * - Database updates happen in sync with visual changes
   * - Prevents visual glitches and state inconsistencies
   * 
   * @param animationSteps - Array of calculated animation steps
   */
  const executeAnimationSequence = async (animationSteps: any[]) => {
    console.log(`Executing ${animationSteps.length} animation steps`);
    
    // SEQUENTIAL ANIMATION EXECUTION
    // Each step must complete before the next begins
    for (let i = 0; i < animationSteps.length; i++) {
      const step = animationSteps[i];
      console.log(`Animation step ${i + 1}: ${step.type} with ${step.pieces.length} pieces`);
      
      if (step.type === 'move') {
        // PIECE MOVEMENT ANIMATIONS
        // Show smooth sliding from old position to new position
        const animatingIds = new Set(step.pieces.map((p: any) => p.id as string)) as Set<string>;
        setAnimatingPieces(animatingIds);
        
        // Wait for CSS transition to complete (300ms duration)
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Execute database transaction to update piece positions
        if (step.transactions.length > 0) {
          await db.transact(step.transactions);
        }
        
        // Wait for database to update and propagate to other players
        await new Promise(resolve => setTimeout(resolve, 100));
        
        setAnimatingPieces(new Set()); // Clear animation state
        
      } else if (step.type === 'graduation') {
        // GRADUATION ANIMATIONS
        // Show pieces dissolving/disappearing with special effects
        const graduatingIds = new Set(step.pieces.map((p: any) => p.id as string)) as Set<string>;
        setGraduatingPieces(graduatingIds);
        
        // Wait for graduation animation (longer duration for visual impact)
        await new Promise(resolve => setTimeout(resolve, 600));
        
        // Execute graduation transactions (remove pieces, add cats to pool)
        if (step.transactions.length > 0) {
          console.log('🔄 Executing graduation transactions:', step.transactions.length);
          await db.transact(step.transactions);
          console.log('✅ Graduation transactions completed');
        } else {
          console.log('⚠️ No graduation transactions to execute');
        }
        
        await new Promise(resolve => setTimeout(resolve, 100));
        setGraduatingPieces(new Set()); // Clear graduation animation state
        
        // POST-GRADUATION WIN CHECK
        // After graduation, we might have created a new win condition
        // This can happen if graduation moves cats into a winning line
        if (playerId && gameId) {
          console.log('🔍 Checking win condition after graduation for player:', playerId);
          console.log('Current board state:', board.map(row => row.map(cell => cell ? `${cell.type}(${cell.playerId})` : '.')));
          console.log('Current pieces:', pieces.filter(p => !p.inPool).map(p => `${p.type}(${p.playerId}) at ${p.position}`));
          const hasWon = checkWinCondition(board, pieces, playerId);
          if (hasWon) {
            console.log('🎉 WIN DETECTED! Setting game status to finished');
            await db.transact([
              db.tx.games[gameId].update({
                status: 'finished',
                winner: playerId,
                updatedAt: Date.now(),
              })
            ]);
            setIsAnimating(false);
            return; // Stop processing further animation steps
          } else {
            console.log('❌ No win condition met after graduation');
          }
        } else {
          console.log('⚠️ Missing playerId or gameId for win check');
        }
        
      } else if (step.type === 'win') {
        // IMMEDIATE WIN CONDITION
        // Handle cases where win is detected during move calculation
        console.log('🎉 IMMEDIATE WIN! Executing win transaction');
        if (step.transactions.length > 0) {
          await db.transact(step.transactions);
        }
        setIsAnimating(false);
        return; // Stop all further processing - game is over
        
      } else if (step.type === 'fall') {
        // PIECE FALL ANIMATIONS
        // Show pieces disappearing off the board edge
        const fallingIds = new Set(step.pieces.map((p: any) => p.id as string)) as Set<string>;
        setFallingPieces(fallingIds);
        
        // Wait for fall animation (dramatic effect)
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Execute fall transactions (remove from board, return to pool)
        if (step.transactions.length > 0) {
          await db.transact(step.transactions);
        }
        
        await new Promise(resolve => setTimeout(resolve, 100));
        setFallingPieces(new Set()); // Clear fall animation state
      }
    }
  };
  
  /**
   * CREATE BOARD FROM PIECES (State Reconstruction)
   * 
   * This function reconstructs the visual board state from the pieces array.
   * In our architecture, pieces store their positions, and we need to arrange
   * them into a 6x6 grid for rendering and game logic calculations.
   * 
   * WHY THIS FUNCTION EXISTS:
   * - InstantDB stores pieces as individual entities with positions
   * - Game logic requires a 2D array representation  
   * - This bridges the gap between database format and game representation
   * 
   * @param allPieces - Array of all piece objects from the database
   * @returns 6x6 grid where each cell is either a piece object or null
   */
  const createBoardFromPieces = (allPieces: any[]): (any | null)[][] => {
    // Initialize empty 6x6 board
    const newBoard: (any | null)[][] = Array(6).fill(null).map(() => Array(6).fill(null));
    
    // Place each piece on the board at its stored position
    allPieces.forEach(piece => {
      if (piece.position && !piece.inPool) { // Only pieces actually on the board
        const [row, col] = positionToCoords(piece.position);
        if (row >= 0 && row < 6 && col >= 0 && col < 6) { // Validate coordinates
          newBoard[row][col] = piece;
        }
      }
    });
    
    return newBoard;
  };

  /**
   * REACT HOOKS AND STATE MANAGEMENT
   * 
   * This section demonstrates key React patterns for game state management:
   * 
   * 1. REAL-TIME DATABASE QUERIES (useQuery from InstantDB)
   *    - Automatically re-renders when database changes
   *    - Enables real-time multiplayer without manual polling
   *    - Provides reactive programming model
   * 
   * 2. DERIVED STATE (useMemo)
   *    - Board state is calculated from pieces array
   *    - Only recalculates when pieces change
   *    - Prevents unnecessary re-renders and calculations
   * 
   * 3. ANIMATION STATE (useState)
   *    - Tracks which pieces are currently animating
   *    - Controls CSS classes for visual effects
   *    - Prevents user interactions during animations
   */
  
  // REAL-TIME DATA FETCHING
  // InstantDB useQuery hook automatically subscribes to database changes
  // When any player makes a move, all players see the update immediately
  
  // Handle graduation during calculation phase
  const handleGraduationInCalculation = (graduationLine: Array<[number, number]>, currentBoard: any[][], pieceOwner: any) => {
    console.log('🎓 Handling graduation in calculation for', pieceOwner.name, 'line:', graduationLine);
    
    const graduationTransactions = [];
    const piecesToGraduate = graduationLine.map(([row, col]) => {
      const piece = currentBoard[row][col];
      console.log(`Piece at (${row},${col}):`, piece ? `${piece.type} owned by ${piece.playerId}` : 'empty');
      return piece;
    }).filter(piece => piece && piece.playerId === pieceOwner.id);

    console.log('Pieces to graduate:', piecesToGraduate.map(p => `${p.type} at ${p.position}`));

    const kittensToGraduate = piecesToGraduate.filter(p => p?.type === 'kitten');
    const catsInLine = piecesToGraduate.filter(p => p?.type === 'cat');

    console.log(`Kittens: ${kittensToGraduate.length}, Cats: ${catsInLine.length}, Total pieces: ${piecesToGraduate.length}`);

    // Check if all pieces in line are cats (win condition)
    // This means: 3 pieces total, all belong to this player, all are cats
    if (piecesToGraduate.length === 3 && catsInLine.length === 3) {
      console.log('🏆 WIN CONDITION: 3 cats in a row for this player!');
      // Don't process any graduation transactions - this will be handled as a win
      return [];
    }

    if (piecesToGraduate.length > 0) {
      console.log('Processing graduation: removing all pieces from board and adding cats to pool...');
      
      // Remove all pieces in the line from the board
      for (const piece of piecesToGraduate) {
        if (piece) {
          console.log(`Removing piece ${piece.id} from board`);
          graduationTransactions.push(
            db.tx.pieces[piece.id].delete()
          );
        }
      }

      // Add cats to pool for all pieces (kittens upgrade to cats, cats stay as cats)
      const totalCatsToAdd = piecesToGraduate.length;
      console.log(`Adding ${totalCatsToAdd} cats to pool (reserve cats: ${pieceOwner.reserveCats})`);
      
      for (let i = 0; i < totalCatsToAdd && pieceOwner.reserveCats > 0; i++) {
        const newCatId = id();
        console.log(`Creating new cat ${newCatId} in pool`);
        graduationTransactions.push(
          db.tx.pieces[newCatId].update({
            gameId: gameId,
            playerId: pieceOwner.id,
            type: 'cat',
            inPool: true,
          })
        );
      }

      // Update reserve cats
      const newReserveCats = Math.max(0, pieceOwner.reserveCats - totalCatsToAdd);
      console.log(`Updating reserve cats from ${pieceOwner.reserveCats} to ${newReserveCats}`);
      graduationTransactions.push(
        db.tx.players[pieceOwner.id].update({
          reserveCats: newReserveCats,
        })
      );
      console.log(`✅ Created ${graduationTransactions.length} graduation transactions`);
    } else {
      console.log('No kittens to graduate');
    }

    console.log(`Generated ${graduationTransactions.length} graduation transactions`);
    return graduationTransactions;
  };

  // Calculate all boop effects (including chain reactions) without executing them
  const calculateBoopEffects = (sourceRow: number, sourceCol: number, sourcePieceType: string, currentBoard: any[][]) => {
    console.log('Calculating boop effects for', sourcePieceType, 'at', sourceRow, sourceCol);
    
    const transactions = [];
    const processedPieces = new Set<string>(); // Prevent infinite loops
    
    // Queue of pieces that can potentially boop others
    const boopQueue = [{row: sourceRow, col: sourceCol, type: sourcePieceType}];
    
    let iteration = 0;
    const maxIterations = currentGameSettings.allowChainReactions ? 5 : 1;
    
    while (boopQueue.length > 0 && iteration < maxIterations) {
      iteration++;
      const currentBooper = boopQueue.shift()!;
      const booperKey = `${currentBooper.row},${currentBooper.col}`;
      
      if (processedPieces.has(booperKey)) continue;
      processedPieces.add(booperKey);
      
      console.log(`Boop iteration ${iteration}: checking ${currentBooper.type} at (${currentBooper.row},${currentBooper.col})`);
      
      const adjacentPositions = getAdjacentPositions(currentBooper.row, currentBooper.col);
      
      for (const [adjRow, adjCol] of adjacentPositions) {
        const adjacentPiece = currentBoard[adjRow]?.[adjCol];
        
        if (adjacentPiece) {
          // Check if piece can be booped
          const canBoop = currentBooper.type === 'cat' || adjacentPiece.type === 'kitten';
          
          if (canBoop) {
            // Calculate push destination
            const pushRow = adjRow + (adjRow - currentBooper.row);
            const pushCol = adjCol + (adjCol - currentBooper.col);
            
            console.log(`Can boop ${adjacentPiece.type} from (${adjRow},${adjCol}) to (${pushRow},${pushCol})`);
            
            if (pushRow >= 0 && pushRow < 6 && pushCol >= 0 && pushCol < 6) {
              // Check if destination is empty
              if (!currentBoard[pushRow]?.[pushCol]) {
                console.log('Valid move - adding transaction');
                transactions.push(
                  db.tx.pieces[adjacentPiece.id].update({
                    position: coordsToPosition(pushRow, pushCol),
                  })
                );
                
                // Update our working board state
                currentBoard[pushRow][pushCol] = {
                  ...adjacentPiece,
                  position: coordsToPosition(pushRow, pushCol)
                };
                currentBoard[adjRow][adjCol] = null;
                
                // Add moved piece to queue for potential chain reactions
                if (currentGameSettings.allowChainReactions) {
                  boopQueue.push({
                    row: pushRow,
                    col: pushCol,
                    type: adjacentPiece.type
                  });
                }
              } else {
                console.log('Destination blocked');
              }
            } else {
              console.log('Piece falls off board');
              transactions.push(
                db.tx.pieces[adjacentPiece.id].update({
                  position: null,
                  inPool: true,
                })
              );
              
              // Remove from board
              currentBoard[adjRow][adjCol] = null;
            }
          }
        }
      }
      
      // If chain reactions are disabled, only process the initial piece
      if (!currentGameSettings.allowChainReactions) {
        break;
      }
    }
    
    console.log(`Calculated ${transactions.length} boop transactions over ${iteration} iterations`);
    return transactions;
  };

  // Check for graduations and handle them immediately
  const checkAndHandleGraduations = async (): Promise<boolean> => {
    if (!playerId || !gameId || !currentPlayer) return false;

    // Wait a moment for the database to update, then get fresh board state
    await new Promise(resolve => setTimeout(resolve, 100));
    const currentBoard = createBoardFromPieces(pieces);
    const updatedPieces = pieces.filter(p => p.playerId === playerId && !p.inPool);
    let hasGraduations = false;
    
    // Check for three in a line for graduation
    for (const piece of updatedPieces) {
      if (piece.position) {
        const [row, col] = positionToCoords(piece.position);
        const player = players.find(p => p.id === playerId);
        if (player) {
          const line = checkThreeInLine(currentBoard, row, col, player.color);
          if (line) {
            hasGraduations = true;
            await handleGraduation(line);
            break; // Handle one graduation at a time
          }
        }
      }
    }

    return hasGraduations;
  };

  // Handle a specific graduation
  const handleGraduation = async (graduationLine: Array<[number, number]>) => {
    if (!playerId || !gameId || !currentPlayer) return;

    const transactions = [];
    const piecesToGraduate = graduationLine.map(([row, col]) => {
      return pieces.find(p => p.position === coordsToPosition(row, col) && p.playerId === playerId);
    }).filter(Boolean);

    const kittensToGraduate = piecesToGraduate.filter(p => p?.type === 'kitten');
    const catsInLine = piecesToGraduate.filter(p => p?.type === 'cat');

    // Check if all pieces in line are cats (win condition)
    // This means: 3 pieces total, all belong to this player, all are cats
    if (piecesToGraduate.length === 3 && catsInLine.length === 3) {
      console.log('🏆 WIN CONDITION: 3 cats in a row for this player!');
      // This should trigger a win condition check
      return;
    }

    if (piecesToGraduate.length > 0) {
      // Remove all pieces in the line from the board and add cats to pool
      for (const piece of piecesToGraduate) {
        if (piece) {
          transactions.push(
            db.tx.pieces[piece.id].delete()
          );
        }
      }

      // Add cats to pool for all pieces (kittens upgrade to cats, cats stay as cats)
      const totalCatsToAdd = piecesToGraduate.length;
      for (let i = 0; i < totalCatsToAdd && currentPlayer.reserveCats > 0; i++) {
        const newCatId = id();
        transactions.push(
          db.tx.pieces[newCatId].update({
            gameId: gameId,
            playerId: playerId,
            type: 'cat',
            inPool: true,
          })
        );
      }

      // Update reserve cats
      transactions.push(
        db.tx.players[playerId].update({
          reserveCats: Math.max(0, currentPlayer.reserveCats - totalCatsToAdd),
        })
      );

      if (transactions.length > 0) {
        await db.transact(transactions);
      }
    }
  };

  // Finalize the move (check win conditions and switch turns)
  const finalizeMove = async () => {
    if (!playerId || !gameId) return;

    const transactions = [];

    // Check win condition
    const hasWon = checkWinCondition(board, pieces, playerId);
    if (hasWon) {
      transactions.push(
        db.tx.games[gameId].update({
          status: 'finished',
          winner: playerId,
          updatedAt: Date.now(),
        })
      );
    } else {
      // Switch turns
      const nextPlayer = players.find(p => p.id !== playerId);
      if (nextPlayer) {
        transactions.push(
          db.tx.games[gameId].update({
            currentPlayer: nextPlayer.id,
            updatedAt: Date.now(),
          })
        );
      }
    }

    if (transactions.length > 0) {
      await db.transact(transactions);
    }
  };

  if (showJoinCreate) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100 dark:from-gray-900 dark:to-gray-800 p-8">
        <div className="max-w-md mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 border border-gray-200 dark:border-gray-700">
          <h1 className="text-3xl font-bold text-center text-amber-800 dark:text-amber-400 mb-8">
            🐱 Boop Multiplayer
          </h1>
          
          <div className="space-y-6">
            {/* Name Input - Always Required */}
            <div>
              <label htmlFor="playerName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Your Name <span className="text-red-500">*</span>
              </label>
              <input
                id="playerName"
                type="text"
                placeholder="Enter your name (required)"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                disabled={isJoining || isCreating}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 dark:focus:ring-amber-400 disabled:opacity-50"
              />
              {!playerName.trim() && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  ⚠️ Name is required to create or join a game
                </p>
              )}
            </div>

            {/* Create Game Section */}
            <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Create New Game
                </h3>
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 flex items-center gap-1"
                >
                  ⚙️ {showSettings ? 'Hide' : 'Show'} Options
                </button>
              </div>
              
              {/* Game Settings */}
              {showSettings && (
                <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">Game Options</h4>
                  <div className="space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={gameSettings.allowChainReactions}
                        onChange={(e) => setGameSettings(prev => ({
                          ...prev,
                          allowChainReactions: e.target.checked
                        }))}
                        className="mt-0.5 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 dark:focus:ring-blue-400"
                      />
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          Allow Chain Reactions
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          When enabled, moved pieces can trigger additional boops, creating chain reactions across the board.
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              )}
              
              <button
                onClick={createGame}
                disabled={!playerName.trim() || isCreating || isJoining}
                className="w-full bg-amber-600 hover:bg-amber-700 dark:bg-amber-700 dark:hover:bg-amber-800 text-white p-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isCreating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating Game...
                  </>
                ) : (
                  '🎮 Create New Game'
                )}
              </button>
              {!playerName.trim() && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  Enter your name above to create a game
                </p>
              )}
            </div>
            
            {/* Join Game Section */}
            <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Join Existing Game
              </h3>
              <div className="space-y-3">
                <div>
                  <label htmlFor="gameCode" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Game Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="gameCode"
                    type="text"
                    placeholder="Enter game code from friend"
                    value={gameCode}
                    onChange={(e) => setGameCode(e.target.value)}
                    disabled={isJoining || isCreating}
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 dark:focus:ring-green-400 disabled:opacity-50"
                  />
                </div>
                
                <button
                  onClick={joinGame}
                  disabled={!playerName.trim() || !gameCode.trim() || isJoining || isCreating}
                  className="w-full bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800 text-white p-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {isJoining ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Joining Game...
                    </>
                  ) : (
                    '🚀 Join Game'
                  )}
                </button>
                
                {/* Clear validation messages */}
                {(!playerName.trim() || !gameCode.trim()) && (
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {!playerName.trim() && !gameCode.trim() && "Enter your name and game code to join"}
                    {!playerName.trim() && gameCode.trim() && "Enter your name to join the game"}
                    {playerName.trim() && !gameCode.trim() && "Enter the game code from your friend"}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100 dark:from-gray-900 dark:to-gray-800 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-4 border-amber-600 dark:border-amber-400 mx-auto mb-4"></div>
          <p className="text-amber-800 dark:text-amber-300 text-lg font-medium">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error || !currentGame) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100 dark:from-gray-900 dark:to-gray-800 p-8 flex items-center justify-center">
        <div className="text-center bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700">
          <div className="text-red-600 dark:text-red-400 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <p className="text-lg font-medium text-gray-900 dark:text-gray-100">Error loading game</p>
            {error && <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{error.message}</p>}
          </div>
          <button
            onClick={() => setShowJoinCreate(true)}
            className="bg-amber-600 hover:bg-amber-700 dark:bg-amber-700 dark:hover:bg-amber-800 text-white px-6 py-3 rounded-lg transition-colors"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  const hasKittens = myPoolPieces.some(p => p.type === 'kitten');
  const hasCats = myPoolPieces.some(p => p.type === 'cat');

  // Copy game code to clipboard
  const copyGameCode = async () => {
    if (!gameId) return;
    
    try {
      await navigator.clipboard.writeText(gameId);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000); // Reset after 2 seconds
    } catch (err) {
      console.error('Failed to copy game code:', err);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = gameId;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      } catch (fallbackErr) {
        console.error('Fallback copy failed:', fallbackErr);
      }
      document.body.removeChild(textArea);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100 dark:from-gray-900 dark:to-gray-800 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-800 dark:text-amber-400 mb-2">🐱 Boop</h1>
          <div className="flex items-center justify-center gap-2 text-sm text-gray-700 dark:text-gray-300 mb-4">
            <span>Game Code:</span>
            <span className="font-mono bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded text-gray-900 dark:text-gray-100">
              {gameId}
            </span>
            <button
              onClick={copyGameCode}
              className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                isCopied
                  ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 border border-green-300 dark:border-green-600'
                  : 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 border border-blue-300 dark:border-blue-600 hover:bg-blue-200 dark:hover:bg-blue-800'
              }`}
              title="Copy game code"
            >
              {isCopied ? (
                <>
                  <span className="inline-block mr-1">✓</span>
                  Copied!
                </>
              ) : (
                <>
                  <span className="inline-block mr-1">📋</span>
                  Copy
                </>
              )}
            </button>
          </div>
          
          {currentGame.status === 'waiting' && (
            <div className="bg-yellow-100 dark:bg-yellow-900 border border-yellow-400 dark:border-yellow-600 text-yellow-800 dark:text-yellow-200 px-4 py-3 rounded mb-4">
              Waiting for second player to join...
            </div>
          )}
          
          {currentGame.status === 'playing' && (
            <div className={`px-4 py-3 rounded mb-4 border ${
              isAnimating
                ? 'bg-yellow-100 dark:bg-yellow-900 border-yellow-400 dark:border-yellow-600 text-yellow-800 dark:text-yellow-200'
                : isMyTurn 
                  ? 'bg-green-100 dark:bg-green-900 border-green-400 dark:border-green-600 text-green-800 dark:text-green-200' 
                  : 'bg-blue-100 dark:bg-blue-900 border-blue-400 dark:border-blue-600 text-blue-800 dark:text-blue-200'
            }`}>
              {isAnimating 
                ? "🎬 Playing animations..." 
                : isMyTurn 
                  ? "Your turn!" 
                  : `${opponentPlayer?.name}'s turn`}
            </div>
          )}

          {currentGame.status === 'finished' && (
            <div className={`px-4 py-3 rounded mb-4 border ${
              currentGame.winner === playerId
                ? 'bg-green-100 dark:bg-green-900 border-green-400 dark:border-green-600 text-green-800 dark:text-green-200'
                : 'bg-red-100 dark:bg-red-900 border-red-400 dark:border-red-600 text-red-800 dark:text-red-200'
            }`}>
              {currentGame.winner === playerId ? 'You won! 🎉' : `${opponentPlayer?.name} won!`}
            </div>
          )}
        </div>

        <div className="flex flex-col xl:flex-row gap-8">
          {/* Game Board */}
          <div className="flex-1">
            <div className="bg-amber-100 dark:bg-gray-800 p-6 rounded-lg shadow-xl border border-amber-200 dark:border-gray-700">
              <div className="grid grid-cols-6 gap-1 bg-amber-200 dark:bg-gray-700 p-3 rounded">
                {board.map((row, rowIndex) =>
                  row.map((cell, colIndex) => (
                    <div
                      key={`${rowIndex}-${colIndex}`}
                      className={`aspect-square bg-amber-50 dark:bg-gray-600 border-2 border-amber-300 dark:border-gray-500 rounded flex items-center justify-center cursor-pointer transition-all duration-200 ${
                        isMyTurn && !cell && currentGame.status === 'playing' && myPoolPieces.length > 0
                          ? 'hover:bg-amber-100 dark:hover:bg-gray-500 hover:border-amber-500 dark:hover:border-gray-400 hover:scale-105' 
                          : ''
                      }`}
                      onClick={() => {
                        if (isMyTurn && !cell && currentGame.status === 'playing') {
                          placePiece(rowIndex, colIndex);
                        }
                      }}
                    >
                      {cell && (
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-lg transition-all duration-500 ${
                            cell.owner === 'orange' 
                              ? 'bg-gradient-to-br from-orange-400 to-orange-600' 
                              : 'bg-gradient-to-br from-gray-500 to-gray-700'
                          } ${
                            animatingPieces.has(cell.id) ? 'piece-move' : ''
                          } ${
                            graduatingPieces.has(cell.id) ? 'piece-graduation' : ''
                          } ${
                            fallingPieces.has(cell.id) ? 'piece-fall-off' : ''
                          }`}
                        >
                          {cell.type === 'kitten' ? '🐱' : '🦁'}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Side Panel */}
          <div className="w-full xl:w-80 space-y-4">
            {/* Piece Selection */}
            {isMyTurn && currentGame.status === 'playing' && (
              <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700">
                <h3 className="font-bold text-lg mb-3 text-gray-900 dark:text-gray-100">Select Piece</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedPieceType('kitten')}
                    disabled={!hasKittens}
                    className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                      selectedPieceType === 'kitten'
                        ? 'border-amber-500 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200'
                        : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    } ${!hasKittens ? 'opacity-50 cursor-not-allowed' : 'hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-800'}`}
                  >
                    🐱 Kitten ({myPoolPieces.filter(p => p.type === 'kitten').length})
                  </button>
                  <button
                    onClick={() => setSelectedPieceType('cat')}
                    disabled={!hasCats}
                    className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                      selectedPieceType === 'cat'
                        ? 'border-amber-500 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200'
                        : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    } ${!hasCats ? 'opacity-50 cursor-not-allowed' : 'hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-800'}`}
                  >
                    🦁 Cat ({myPoolPieces.filter(p => p.type === 'cat').length})
                  </button>
                </div>
              </div>
            )}

            {/* Player Info */}
            <div className={`p-4 rounded-lg shadow-xl border ${
              currentPlayer?.color === 'orange' 
                ? 'bg-orange-100 dark:bg-orange-900 border-orange-200 dark:border-orange-700' 
                : 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
            }`}>
              <h3 className="font-bold text-lg mb-3 text-gray-900 dark:text-gray-100">
                {currentPlayer?.name} (You)
              </h3>
              <div className="space-y-2 text-gray-800 dark:text-gray-200">
                <div className="flex justify-between">
                  <span>Reserve Cats:</span>
                  <span className="font-semibold">{currentPlayer?.reserveCats || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pool:</span>
                  <span className="font-semibold">
                    {myPoolPieces.filter(p => p.type === 'kitten').length} 🐱 + {myPoolPieces.filter(p => p.type === 'cat').length} 🦁
                  </span>
                </div>
              </div>
            </div>

            {/* Opponent Info */}
            {opponentPlayer && (
              <div className={`p-4 rounded-lg shadow-xl border ${
                opponentPlayer.color === 'orange' 
                  ? 'bg-orange-100 dark:bg-orange-900 border-orange-200 dark:border-orange-700' 
                  : 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
              }`}>
                <h3 className="font-bold text-lg mb-3 text-gray-900 dark:text-gray-100">
                  {opponentPlayer.name}
                </h3>
                <div className="space-y-2 text-gray-800 dark:text-gray-200">
                  <div className="flex justify-between">
                    <span>Reserve Cats:</span>
                    <span className="font-semibold">{opponentPlayer.reserveCats}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pool:</span>
                    <span className="font-semibold">
                      {pieces.filter(p => p.playerId === opponentPlayer.id && p.inPool && p.type === 'kitten').length} 🐱 + {pieces.filter(p => p.playerId === opponentPlayer.id && p.inPool && p.type === 'cat').length} 🦁
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Game Rules */}
            <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700">
              <h3 className="font-bold text-lg mb-3 text-gray-900 dark:text-gray-100">Game Info</h3>
              
              {/* Current Game Settings */}
              <div className="mb-3 pb-3 border-b border-gray-200 dark:border-gray-600">
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Settings</h4>
                <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                  <div className="flex items-center gap-2">
                    {currentGameSettings.allowChainReactions ? (
                      <span className="text-green-600 dark:text-green-400">✓ Chain Reactions</span>
                    ) : (
                      <span className="text-gray-500">✗ Chain Reactions</span>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Quick Rules */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Quick Rules</h4>
                <ul className="text-xs space-y-1 text-gray-600 dark:text-gray-400">
                  <li>• Place pieces to "boop" adjacent pieces</li>
                  <li>• Get 3 kittens in a row to graduate them to cats</li>
                  <li>• Win with 3 cats in a row or 8 cats on board</li>
                  <li>• Cats can boop kittens, but not vice versa</li>
                  {currentGameSettings.allowChainReactions && (
                    <li className="text-amber-600 dark:text-amber-400">• Moved pieces can trigger chain reactions!</li>
                  )}
                </ul>
              </div>
            </div>

            {/* Game Controls */}
            <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setShowJoinCreate(true)}
                className="w-full bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white p-3 rounded-lg transition-colors"
              >
                Leave Game
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * COMPONENT ARCHITECTURE SUMMARY
 * 
 * This component demonstrates several important React and game development patterns:
 * 
 * 1. REAL-TIME MULTIPLAYER:
 *    - InstantDB for automatic data synchronization
 *    - No manual state management between players
 *    - Reactive updates when any player makes changes
 * 
 * 2. ANIMATION SYSTEM:
 *    - Sequential animation execution with proper timing
 *    - Visual feedback before database commits
 *    - State management to prevent conflicts during animations
 * 
 * 3. GAME RULE IMPLEMENTATION:
 *    - Faithful recreation of official Boop rules
 *    - Proper sequencing: place → boop → graduate → check win
 *    - Edge case handling (pieces falling off board, chain reactions)
 * 
 * 4. REACT PATTERNS:
 *    - useState for local component state
 *    - Custom hooks (useQuery) for data fetching
 *    - Derived state calculations from database queries
 *    - Event handlers with async/await for complex operations
 * 
 * 5. USER EXPERIENCE:
 *    - Smooth animations and visual feedback
 *    - Clear game state indicators
 *    - Responsive design for different screen sizes
 *    - Error handling and loading states
 * 
 * LEARNING OPPORTUNITIES FOR REACT BEGINNERS:
 * - Study the useState patterns for managing multiple related states
 * - Observe how async functions handle complex multi-step operations
 * - Learn about Set data structures for efficient piece tracking
 * - Understand how derived state reduces the need for manual state management
 * - See how proper component structure keeps related logic together
 * 
 * GAME DEVELOPMENT TAKEAWAYS:
 * - Always implement and test edge cases (pieces falling off board)
 * - Visual feedback should happen before permanent state changes
 * - Complex game rules require careful sequencing and testing
 * - Real-time multiplayer requires thinking about state synchronization
 * - Animation systems need proper timing and cleanup to prevent bugs
 */
