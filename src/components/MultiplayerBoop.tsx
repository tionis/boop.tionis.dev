'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/lib/instant';
import { id } from '@instantdb/react';

type Player = {
  id: string;
  gameId: string;
  userId: string;
  name: string;
  color: string;
  reserveCats: number;
};

type Game = {
  id: string;
  createdAt: number;
  currentPlayer: string;
  status: string;
  updatedAt: number;
  winner?: string;
};

type Piece = {
  id: string;
  gameId: string;
  playerId: string;
  type: string;
  position?: string;
  inPool: boolean;
};

export default function MultiplayerBoop() {
  const [gameId, setGameId] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [playerName, setPlayerName] = useState('');
  const [gameCode, setGameCode] = useState('');
  const [showJoinCreate, setShowJoinCreate] = useState(true);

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

  // Create a new game
  const createGame = async () => {
    if (!playerName.trim()) return;

    const newGameId = id();
    const newPlayerId = id();
    const userId = `user_${Date.now()}`; // Simple user ID for demo

    try {
      // Create game
      await db.transact([
        db.tx.games[newGameId].update({
          createdAt: Date.now(),
          currentPlayer: newPlayerId,
          status: 'waiting',
          updatedAt: Date.now(),
        }),
      ]);

      // Create player
      await db.transact([
        db.tx.players[newPlayerId].update({
          gameId: newGameId,
          userId: userId,
          name: playerName,
          color: 'orange',
          reserveCats: 8,
        }),
      ]);

      // Create initial pieces (8 kittens for the first player)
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

      setGameId(newGameId);
      setPlayerId(newPlayerId);
      setShowJoinCreate(false);
    } catch (err) {
      console.error('Error creating game:', err);
    }
  };

  // Join an existing game
  const joinGame = async () => {
    if (!playerName.trim() || !gameCode.trim()) return;

    try {
      // For simplicity, we'll just try to join and let the server handle validation

      const newPlayerId = id();
      const userId = `user_${Date.now()}`;

      // Create second player
      await db.transact([
        db.tx.players[newPlayerId].update({
          gameId: gameCode,
          userId: userId,
          name: playerName,
          color: 'gray',
          reserveCats: 8,
        }),
      ]);

      // Create initial pieces (8 kittens for the second player)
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

      // Update game status to playing
      await db.transact([
        db.tx.games[gameCode].update({
          status: 'playing',
          updatedAt: Date.now(),
        }),
      ]);

      setGameId(gameCode);
      setPlayerId(newPlayerId);
      setShowJoinCreate(false);
    } catch (err) {
      console.error('Error joining game:', err);
    }
  };

  if (showJoinCreate) {
    return (
      <div className="min-h-screen bg-amber-50 p-8">
        <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-6">
          <h1 className="text-3xl font-bold text-center text-amber-800 mb-8">
            🐱 Boop Multiplayer
          </h1>
          
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Your name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full p-3 border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            
            <button
              onClick={createGame}
              disabled={!playerName.trim()}
              className="w-full bg-amber-600 text-white p-3 rounded-lg hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Create New Game
            </button>
            
            <div className="text-center text-gray-500">or</div>
            
            <input
              type="text"
              placeholder="Game code"
              value={gameCode}
              onChange={(e) => setGameCode(e.target.value)}
              className="w-full p-3 border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            
            <button
              onClick={joinGame}
              disabled={!playerName.trim() || !gameCode.trim()}
              className="w-full bg-green-600 text-white p-3 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Join Game
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-amber-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-amber-800">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-amber-50 p-8 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p>Error loading game: {error.message}</p>
          <button
            onClick={() => setShowJoinCreate(true)}
            className="mt-4 bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  if (!currentGame) {
    return (
      <div className="min-h-screen bg-amber-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <p className="text-amber-800 mb-4">Game not found</p>
          <button
            onClick={() => setShowJoinCreate(true)}
            className="bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  const myPlayerPieces = pieces.filter(p => p.playerId === playerId);
  const opponentPlayer = players.find(p => p.id !== playerId);
  const opponentPieces = pieces.filter(p => p.playerId === opponentPlayer?.id);

  // Build board state from pieces
  const board: Array<Array<{ type: string; owner: string } | null>> = Array(6).fill(null).map(() => Array(6).fill(null));
  pieces.forEach(piece => {
    if (piece.position && !piece.inPool) {
      const [row, col] = piece.position.split(',').map(Number);
      if (row >= 0 && row < 6 && col >= 0 && col < 6) {
        const player = players.find(p => p.id === piece.playerId);
        board[row][col] = {
          type: piece.type,
          owner: player?.color || 'unknown'
        };
      }
    }
  });

  const isMyTurn = currentGame.currentPlayer === playerId;
  const myPoolPieces = myPlayerPieces.filter(p => p.inPool);

  // Place piece function
  const placePiece = async (row: number, col: number, pieceType: string) => {
    if (!isMyTurn || board[row][col] !== null) return;

    const availablePiece = myPoolPieces.find(p => p.type === pieceType);
    if (!availablePiece) return;

    try {
      // Update piece position
      await db.transact([
        db.tx.pieces[availablePiece.id].update({
          position: `${row},${col}`,
          inPool: false,
        }),
      ]);

      // Switch turns
      const nextPlayer = players.find(p => p.id !== playerId);
      if (nextPlayer) {
        await db.transact([
          db.tx.games[gameId!].update({
            currentPlayer: nextPlayer.id,
            updatedAt: Date.now(),
          }),
        ]);
      }
    } catch (err) {
      console.error('Error placing piece:', err);
    }
  };

  return (
    <div className="min-h-screen bg-amber-50 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-800 mb-2">🐱 Boop</h1>
          <div className="text-sm text-gray-600 mb-4">
            Game Code: <span className="font-mono bg-gray-200 px-2 py-1 rounded">{gameId}</span>
          </div>
          
          {currentGame.status === 'waiting' && (
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded mb-4">
              Waiting for second player to join...
            </div>
          )}
          
          {currentGame.status === 'playing' && (
            <div className={`px-4 py-3 rounded mb-4 ${
              isMyTurn 
                ? 'bg-green-100 border border-green-400 text-green-700' 
                : 'bg-blue-100 border border-blue-400 text-blue-700'
            }`}>
              {isMyTurn ? "Your turn!" : `${opponentPlayer?.name}'s turn`}
            </div>
          )}
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Game Board */}
          <div className="flex-1">
            <div className="bg-amber-100 p-6 rounded-lg shadow-lg">
              <div className="grid grid-cols-6 gap-1 bg-amber-200 p-2 rounded">
                {board.map((row, rowIndex) =>
                  row.map((cell, colIndex) => (
                    <div
                      key={`${rowIndex}-${colIndex}`}
                      className={`aspect-square bg-amber-50 border-2 border-amber-300 rounded flex items-center justify-center cursor-pointer hover:bg-amber-100 transition-colors ${
                        isMyTurn && !cell ? 'hover:border-amber-500' : ''
                      }`}
                      onClick={() => {
                        if (isMyTurn && !cell && myPoolPieces.length > 0) {
                          const hasKittens = myPoolPieces.some(p => p.type === 'kitten');
                          const hasCats = myPoolPieces.some(p => p.type === 'cat');
                          
                          // For now, just place kittens. TODO: Add piece selection UI
                          if (hasKittens) {
                            placePiece(rowIndex, colIndex, 'kitten');
                          } else if (hasCats) {
                            placePiece(rowIndex, colIndex, 'cat');
                          }
                        }
                      }}
                    >
                      {cell && (
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${
                            cell.owner === 'orange' ? 'bg-orange-500' : 'bg-gray-600'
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

          {/* Player Panels */}
          <div className="w-full lg:w-80 space-y-4">
            {/* Current Player */}
            <div className={`p-4 rounded-lg shadow-lg ${
              currentPlayer?.color === 'orange' ? 'bg-orange-100' : 'bg-gray-100'
            }`}>
              <h3 className="font-bold text-lg mb-2">
                {currentPlayer?.name} (You)
              </h3>
              <div className="space-y-2">
                <div>Reserve Cats: {currentPlayer?.reserveCats || 0}</div>
                <div>
                  Pool: {myPoolPieces.filter(p => p.type === 'kitten').length} 🐱 + {myPoolPieces.filter(p => p.type === 'cat').length} 🦁
                </div>
              </div>
            </div>

            {/* Opponent Player */}
            {opponentPlayer && (
              <div className={`p-4 rounded-lg shadow-lg ${
                opponentPlayer.color === 'orange' ? 'bg-orange-100' : 'bg-gray-100'
              }`}>
                <h3 className="font-bold text-lg mb-2">
                  {opponentPlayer.name}
                </h3>
                <div className="space-y-2">
                  <div>Reserve Cats: {opponentPlayer.reserveCats}</div>
                  <div>
                    Pool: {opponentPieces.filter(p => p.inPool && p.type === 'kitten').length} 🐱 + {opponentPieces.filter(p => p.inPool && p.type === 'cat').length} 🦁
                  </div>
                </div>
              </div>
            )}

            {/* Game Controls */}
            <div className="p-4 bg-white rounded-lg shadow-lg">
              <button
                onClick={() => setShowJoinCreate(true)}
                className="w-full bg-red-600 text-white p-2 rounded-lg hover:bg-red-700"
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
