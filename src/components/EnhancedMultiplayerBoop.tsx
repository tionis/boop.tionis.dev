'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/lib/instant';
import { id } from '@instantdb/react';

// Game logic functions
function positionToCoords(position: string): [number, number] {
  return position.split(',').map(Number) as [number, number];
}

function coordsToPosition(row: number, col: number): string {
  return `${row},${col}`;
}

function getAdjacentPositions(row: number, col: number): Array<[number, number]> {
  const positions: Array<[number, number]> = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const newRow = row + dr;
      const newCol = col + dc;
      if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 6) {
        positions.push([newRow, newCol]);
      }
    }
  }
  return positions;
}

function checkThreeInLine(board: any[][], row: number, col: number, owner: string): Array<[number, number]> | null {
  const directions = [
    [0, 1], [1, 0], [1, 1], [1, -1] // horizontal, vertical, diagonal
  ];

  for (const [dx, dy] of directions) {
    const line: Array<[number, number]> = [[row, col]];
    
    // Check forward
    for (let i = 1; i < 3; i++) {
      const newRow = row + dx * i;
      const newCol = col + dy * i;
      if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 6 && 
          board[newRow][newCol]?.owner === owner) {
        line.push([newRow, newCol]);
      } else {
        break;
      }
    }
    
    // Check backward
    for (let i = 1; i < 3; i++) {
      const newRow = row - dx * i;
      const newCol = col - dy * i;
      if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 6 && 
          board[newRow][newCol]?.owner === owner) {
        line.unshift([newRow, newCol]);
      } else {
        break;
      }
    }
    
    if (line.length >= 3) {
      return line.slice(0, 3); // Return first 3 in line
    }
  }
  
  return null;
}

function checkWinCondition(board: any[][], pieces: any[], playerId: string): boolean {
  // Check for 3 cats in a row
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const cell = board[row][col];
      if (cell?.playerId === playerId && cell?.type === 'cat') {
        const line = checkThreeInLine(board, row, col, cell.owner);
        if (line) {
          // Check if all pieces in line are cats
          const allCats = line.every(([r, c]) => board[r][c]?.type === 'cat');
          if (allCats) return true;
        }
      }
    }
  }
  
  // Check for 8 cats on board
  const playerPiecesOnBoard = pieces.filter(p => p.playerId === playerId && !p.inPool);
  const catsOnBoard = playerPiecesOnBoard.filter(p => p.type === 'cat');
  if (catsOnBoard.length === 8) return true;
  
  return false;
}

export default function EnhancedMultiplayerBoop() {
  const [gameId, setGameId] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState('');
  const [gameCode, setGameCode] = useState('');
  const [showJoinCreate, setShowJoinCreate] = useState(true);
  const [selectedPieceType, setSelectedPieceType] = useState<'kitten' | 'cat'>('kitten');
  const [isJoining, setIsJoining] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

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

  const currentGame = data?.games?.[0];
  const players = data?.players || [];
  const pieces = data?.pieces || [];
  const currentPlayer = players.find(p => p.id === playerId);
  const opponentPlayer = players.find(p => p.id !== playerId);

  // Build board state from pieces
  const board: Array<Array<any | null>> = Array(6).fill(null).map(() => Array(6).fill(null));
  pieces.forEach(piece => {
    if (piece.position && !piece.inPool) {
      const [row, col] = positionToCoords(piece.position);
      if (row >= 0 && row < 6 && col >= 0 && col < 6) {
        const player = players.find(p => p.id === piece.playerId);
        board[row][col] = {
          ...piece,
          owner: player?.color || 'unknown'
        };
      }
    }
  });

  const isMyTurn = currentGame?.currentPlayer === playerId;
  const myPoolPieces = pieces.filter(p => p.playerId === playerId && p.inPool);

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

  // Enhanced place piece with boop mechanics
  const placePiece = async (row: number, col: number) => {
    if (!isMyTurn || board[row][col] !== null || !playerId || !gameId) return;

    const availablePiece = myPoolPieces.find(p => p.type === selectedPieceType);
    if (!availablePiece) return;

    try {
      const transactions = [];
      
      // Place the piece
      transactions.push(
        db.tx.pieces[availablePiece.id].update({
          position: coordsToPosition(row, col),
          inPool: false,
        })
      );

      // Handle boop mechanics
      const adjacentPositions = getAdjacentPositions(row, col);
      
      for (const [adjRow, adjCol] of adjacentPositions) {
        const adjacentPiece = board[adjRow][adjCol];
        if (adjacentPiece) {
          // Calculate push direction
          const pushRow = adjRow + (adjRow - row);
          const pushCol = adjCol + (adjCol - col);
          
          // Check if piece can be booped by this piece type
          const canBoop = selectedPieceType === 'cat' || adjacentPiece.type === 'kitten';
          
          if (canBoop) {
            // Check if push destination is valid
            if (pushRow >= 0 && pushRow < 6 && pushCol >= 0 && pushCol < 6 && 
                board[pushRow][pushCol] === null) {
              // Move piece to new position
              transactions.push(
                db.tx.pieces[adjacentPiece.id].update({
                  position: coordsToPosition(pushRow, pushCol),
                })
              );
            } else {
              // Piece falls off board - return to pool
              transactions.push(
                db.tx.pieces[adjacentPiece.id].update({
                  position: null,
                  inPool: true,
                })
              );
            }
          }
        }
      }

      // Execute all moves
      await db.transact(transactions);

      // After a short delay, check for graduation and win conditions
      setTimeout(async () => {
        await checkForGraduationAndWin();
      }, 100);

    } catch (err) {
      console.error('Error placing piece:', err);
    }
  };

  const checkForGraduationAndWin = async () => {
    if (!playerId || !gameId) return;

    // Refresh board state
    const updatedPieces = pieces.filter(p => p.playerId === playerId && !p.inPool);
    
    // Check for three in a line for graduation
    let graduationLine: Array<[number, number]> | null = null;
    
    for (const piece of updatedPieces) {
      if (piece.position) {
        const [row, col] = positionToCoords(piece.position);
        const player = players.find(p => p.id === playerId);
        if (player) {
          const line = checkThreeInLine(board, row, col, player.color);
          if (line) {
            graduationLine = line;
            break;
          }
        }
      }
    }

    const transactions = [];

    // Handle graduation
    if (graduationLine && currentPlayer) {
      const piecesToGraduate = graduationLine.map(([row, col]) => {
        return pieces.find(p => p.position === coordsToPosition(row, col) && p.playerId === playerId);
      }).filter(Boolean);

      const kittensToGraduate = piecesToGraduate.filter(p => p?.type === 'kitten');
      const catsInLine = piecesToGraduate.filter(p => p?.type === 'cat');

      if (kittensToGraduate.length > 0) {
        // Remove graduated pieces from board
        for (const piece of piecesToGraduate) {
          if (piece) {
            transactions.push(
              db.tx.pieces[piece.id].delete()
            );
          }
        }

        // Add cats to pool
        const newCatCount = kittensToGraduate.length + catsInLine.length;
        for (let i = 0; i < newCatCount && currentPlayer.reserveCats > 0; i++) {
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
            reserveCats: Math.max(0, currentPlayer.reserveCats - newCatCount),
          })
        );
      }
    }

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
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Create New Game
              </h3>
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
              isMyTurn 
                ? 'bg-green-100 dark:bg-green-900 border-green-400 dark:border-green-600 text-green-800 dark:text-green-200' 
                : 'bg-blue-100 dark:bg-blue-900 border-blue-400 dark:border-blue-600 text-blue-800 dark:text-blue-200'
            }`}>
              {isMyTurn ? "Your turn!" : `${opponentPlayer?.name}'s turn`}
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
                          className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-lg ${
                            cell.owner === 'orange' 
                              ? 'bg-gradient-to-br from-orange-400 to-orange-600' 
                              : 'bg-gradient-to-br from-gray-500 to-gray-700'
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
              <h3 className="font-bold text-lg mb-3 text-gray-900 dark:text-gray-100">Quick Rules</h3>
              <ul className="text-sm space-y-2 text-gray-700 dark:text-gray-300">
                <li>• Place pieces to "boop" adjacent pieces</li>
                <li>• Get 3 kittens in a row to graduate them to cats</li>
                <li>• Win with 3 cats in a row or 8 cats on board</li>
                <li>• Cats can boop kittens, but not vice versa</li>
              </ul>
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
