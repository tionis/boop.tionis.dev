'use client';

import { useState, useCallback } from 'react';
import { GameState, Piece, Position } from '../types/game';
import { BoopGame } from '../utils/gameLogic';
import { GameBoard } from './GameBoard';
import { PlayerPanel } from './PlayerPanel';

export function BoopGameComponent() {
  const [gameState, setGameState] = useState<GameState>(() => BoopGame.createInitialGameState());

  const handlePieceSelect = useCallback((piece: Piece) => {
    if (piece.owner !== gameState.currentPlayer) return;
    setGameState(prev => ({
      ...prev,
      selectedPiece: prev.selectedPiece?.id === piece.id ? null : piece
    }));
  }, [gameState.currentPlayer]);

  const handleCellClick = useCallback((position: Position) => {
    if (!gameState.selectedPiece || gameState.gamePhase === 'gameOver') return;

    const result = BoopGame.placePiece(gameState, gameState.selectedPiece, position);
    
    if (result.success) {
      setGameState(prev => {
        const newState = { ...prev };
        newState.selectedPiece = null;
        newState.message = result.message;
        
        if (!result.won) {
          BoopGame.switchTurn(newState);
        }
        
        return newState;
      });
    } else {
      setGameState(prev => ({
        ...prev,
        message: result.message
      }));
    }
  }, [gameState]);

  const handleNewGame = useCallback(() => {
    setGameState(BoopGame.createInitialGameState());
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">🐱 Boop! 🐾</h1>
          <p className="text-gray-600 mb-4">{gameState.message}</p>
          {gameState.winner && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
              🎉 {gameState.winner.charAt(0).toUpperCase() + gameState.winner.slice(1)} Player Wins! 🎉
            </div>
          )}
          <button
            onClick={handleNewGame}
            className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded transition-colors"
          >
            New Game
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Orange Player Panel */}
          <div className="order-1 lg:order-1">
            <PlayerPanel
              player={gameState.players.orange}
              isCurrentPlayer={gameState.currentPlayer === 'orange'}
              selectedPiece={gameState.selectedPiece}
              onPieceSelect={handlePieceSelect}
            />
          </div>

          {/* Game Board */}
          <div className="order-3 lg:order-2 flex justify-center">
            <GameBoard
              board={gameState.board}
              onCellClick={handleCellClick}
              selectedPiece={gameState.selectedPiece}
            />
          </div>

          {/* Gray Player Panel */}
          <div className="order-2 lg:order-3">
            <PlayerPanel
              player={gameState.players.gray}
              isCurrentPlayer={gameState.currentPlayer === 'gray'}
              selectedPiece={gameState.selectedPiece}
              onPieceSelect={handlePieceSelect}
            />
          </div>
        </div>

        {/* Game Rules Summary */}
        <div className="mt-8 bg-white rounded-lg p-6 shadow-lg">
          <h2 className="text-2xl font-bold mb-4">How to Play</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h3 className="font-bold mb-2">Goal:</h3>
              <ul className="list-disc list-inside space-y-1">
                <li>Get 3 cats in a row, OR</li>
                <li>Have all 8 pieces on board as cats</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-2">The Boop:</h3>
              <ul className="list-disc list-inside space-y-1">
                <li>New pieces push adjacent pieces away</li>
                <li>Pieces pushed off board return to pool</li>
                <li>Cats can't be booped by kittens</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-2">Graduation:</h3>
              <ul className="list-disc list-inside space-y-1">
                <li>3 kittens in a row → 3 cats in pool</li>
                <li>Mixed lines graduate kittens only</li>
              </ul>
            </div>
            <div>
              <h3 className="font-bold mb-2">Symbols:</h3>
              <ul className="list-disc list-inside space-y-1">
                <li>🐾 = Kitten (small, can be booped)</li>
                <li>🐱 = Cat (large, stable, wins games)</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
