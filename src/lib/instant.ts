/**
 * INSTANTDB CONFIGURATION
 * 
 * This file sets up the real-time database connection for our multiplayer Boop game.
 * InstantDB provides automatic synchronization between all connected players.
 * 
 * KEY CONCEPTS FOR REACT BEGINNERS:
 * 1. ENVIRONMENT VARIABLES: Sensitive config stored in .env files
 * 2. TYPESCRIPT SCHEMAS: Type definitions that match database structure
 * 3. DATABASE INITIALIZATION: One-time setup exported for use across app
 * 4. REAL-TIME DATABASE: Changes automatically sync to all connected clients
 * 
 * WHY INSTANTDB OVER OTHER SOLUTIONS:
 * - No backend code required (handles real-time sync automatically)
 * - Built-in React hooks for easy integration
 * - Optimistic updates for responsive UI
 * - Automatic conflict resolution for multiplayer scenarios
 * - TypeScript support for compile-time error checking
 */

import { init } from '@instantdb/react';

// App ID from environment variable (fallback for development)
// In production, this should always come from process.env
const APP_ID = process.env.NEXT_PUBLIC_INSTANTDB_APP_ID || '9d0453e5-717f-49aa-a0c5-63e6df111593';

/**
 * DATABASE SCHEMA DEFINITION
 * 
 * This TypeScript interface defines the structure of our database.
 * It ensures type safety and provides autocomplete in the IDE.
 * 
 * SCHEMA DESIGN PRINCIPLES:
 * 1. Flat structure (no nested objects) for better real-time performance
 * 2. Foreign keys (gameId, playerId) to link related records
 * 3. Optional fields (?) for data that might not always be present
 * 4. Descriptive field names that match the game domain
 * 
 * ENTITY BREAKDOWN:
 * - games: Overall game state and metadata
 * - players: Individual player information and resources
 * - pieces: Individual game pieces with positions and ownership
 * - moves: Move history for replay and debugging (optional)
 */
type Schema = {
  // GAME SESSIONS
  games: {
    id: string;                 // Unique game identifier
    createdAt: number;          // Timestamp when game was created
    currentPlayer: string;      // Player ID whose turn it is
    status: string;             // 'waiting', 'playing', 'finished'
    updatedAt: number;          // Last modification timestamp
    winner?: string;            // Player ID of winner (if game finished)
    settings?: string;          // JSON string containing game settings (rule variations)
  };
  
  // PLAYER INFORMATION
  players: {
    id: string;                 // Unique player identifier
    gameId: string;             // Links to games table
    userId: string;             // External user system integration (if needed)
    name: string;               // Display name for the player
    color: string;              // 'orange' or 'gray' (player colors in Boop)
    reserveCats: number;        // Number of cats available for graduation
  };
  
  // GAME PIECES
  pieces: {
    id: string;                 // Unique piece identifier
    gameId: string;             // Links to games table
    playerId: string;           // Links to players table (piece ownership)
    type: string;               // 'kitten' or 'cat'
    position?: string;          // Board position (0-35) or null if in pool
    inPool: boolean;            // True if piece is available to place, false if on board
  };
  
  // MOVE HISTORY (Optional - for replays and debugging)
  moves: {
    id: string;                 // Unique move identifier
    gameId: string;             // Links to games table
    playerId: string;           // Links to players table
    moveNumber: number;         // Sequential move counter
    pieceType: string;          // Type of piece that was moved
    fromPosition?: string;      // Starting position (null for new placement)
    toPosition: string;         // Ending position
    timestamp: number;          // When the move occurred
  };
};

/**
 * DATABASE INITIALIZATION
 * 
 * Creates the InstantDB client that will be used throughout the application.
 * This only happens once when the module is imported.
 * 
 * INSTANTDB FEATURES:
 * - Automatic real-time synchronization
 * - Optimistic updates (UI updates immediately, syncs in background)
 * - Offline support (changes sync when connection returns)
 * - Built-in React hooks (useQuery, useAuth, etc.)
 * - Automatic conflict resolution
 */
const db = init({ appId: APP_ID });

// Export the database client for use in components
export { db };
export type { Schema };

/**
 * USAGE PATTERNS IN THE APPLICATION:
 * 
 * 1. QUERYING DATA:
 *    const { data } = db.useQuery({ games: { $: { where: { id: gameId } } } });
 * 
 * 2. UPDATING DATA:
 *    await db.transact([db.tx.pieces[pieceId].update({ position: newPosition })]);
 * 
 * 3. CREATING DATA:
 *    await db.transact([db.tx.games[gameId].update({ status: 'finished' })]);
 * 
 * 4. REAL-TIME SUBSCRIPTIONS:
 *    The useQuery hook automatically subscribes to changes and re-renders components
 * 
 * LEARNING OPPORTUNITIES FOR REACT BEGINNERS:
 * - Study how databases can be integrated with React hooks
 * - Observe the separation between data structure (schema) and UI logic
 * - Learn about environment variables and configuration management
 * - Understand how TypeScript improves database code reliability
 * - See how real-time features can be added without complex WebSocket code
 * 
 * This configuration enables the entire multiplayer experience with just a few lines of code!
 */
