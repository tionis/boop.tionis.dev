import { init } from '@instantdb/react';

// App ID from environment variable
const APP_ID = process.env.NEXT_PUBLIC_INSTANTDB_APP_ID || '9d0453e5-717f-49aa-a0c5-63e6df111593';

// Define the schema for type safety
type Schema = {
  games: {
    id: string;
    createdAt: number;
    currentPlayer: string;
    status: string;
    updatedAt: number;
    winner?: string;
    settings?: string; // JSON string containing game settings
  };
  players: {
    id: string;
    gameId: string;
    userId: string;
    name: string;
    color: string;
    reserveCats: number;
  };
  pieces: {
    id: string;
    gameId: string;
    playerId: string;
    type: string;
    position?: string;
    inPool: boolean;
  };
  moves: {
    id: string;
    gameId: string;
    playerId: string;
    moveNumber: number;
    pieceType: string;
    fromPosition?: string;
    toPosition: string;
    timestamp: number;
  };
};

// Initialize InstantDB
const db = init({ appId: APP_ID });

export { db };
export type { Schema };
