# Boop Game - Project Structure Guide

## Overview
This document provides a comprehensive guide to the project structure for the Boop multiplayer board game. It's designed to help developers (including LLMs) quickly understand the codebase organization and architectural decisions.

## Technology Stack
- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: InstantDB (real-time)
- **Deployment**: Vercel

## Directory Structure

```
boop.tionis.dev/
├── public/                       # Static assets
│   ├── file.svg                 # UI icons
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
├── src/                         # Source code
│   ├── app/                     # Next.js App Router directory
│   │   ├── favicon.ico         # Site favicon
│   │   ├── globals.css         # Global styles and Tailwind imports
│   │   ├── layout.tsx          # Root layout component
│   │   └── page.tsx            # Home page component (documented)
│   ├── components/             # React components
│   │   ├── BoopGame.tsx        # Legacy single-player component
│   │   ├── EnhancedMultiplayerBoop.tsx  # Main game component (HEAVILY DOCUMENTED)
│   │   ├── GameBoard.tsx       # Board rendering component
│   │   ├── GamePiece.tsx       # Individual piece component
│   │   ├── MultiplayerBoop.tsx # Earlier multiplayer version
│   │   └── PlayerPanel.tsx     # Player info and controls
│   ├── lib/                    # External service configurations
│   │   └── instant.ts          # InstantDB configuration (documented)
│   ├── types/                  # TypeScript type definitions
│   │   └── game.ts             # Game-related types (documented)
│   └── utils/                  # Utility functions
│       └── gameLogic.ts        # Core game logic (documented)
├── docs/                       # Documentation
│   ├── README.md               # Documentation overview
│   ├── project-structure.md   # This file
│   └── developer-guide.md      # Comprehensive developer guide
├── .env.local                  # Environment variables (not in repo)
├── .gitignore                  # Git ignore patterns
├── README.md                   # Basic project information
├── next-env.d.ts              # Next.js TypeScript declarations
├── next.config.ts             # Next.js configuration
├── package.json               # Dependencies and scripts
├── postcss.config.mjs         # PostCSS configuration for Tailwind
├── rules.md                   # Game rules reference
├── tailwind.config.ts         # Tailwind CSS configuration
└── tsconfig.json              # TypeScript configuration
```

## Component Architecture

### Core Components

#### 1. `EnhancedMultiplayerBoop.tsx` (MAIN COMPONENT)
**Purpose**: Complete multiplayer Boop game implementation
**Key Features**:
- Real-time multiplayer game state management
- Complex animation system for piece movements
- Game creation and joining functionality
- Rule enforcement and win condition checking
- Heavily documented for learning purposes

**State Management**:
- Local UI state (selected pieces, animations)
- Real-time database state (game, players, pieces)
- Derived state (board representation, player pools)

**Key Functions**:
- `calculateAnimationSequence()`: Pre-calculates all move effects
- `executeAnimationSequence()`: Renders animations with proper timing
- `handlePiecePlacement()`: Main move handler with validation
- `createBoardFromPieces()`: Converts database format to 2D grid

#### 2. Legacy Components (Reference Only)
- `BoopGame.tsx`: Single-player implementation
- `MultiplayerBoop.tsx`: Earlier multiplayer version
- `GameBoard.tsx`, `GamePiece.tsx`, `PlayerPanel.tsx`: Modular components

### Data Flow Architecture

```
User Interaction
    ↓
React Event Handler
    ↓
Validation & Animation Calculation
    ↓
Sequential Animation Execution
    ↓
Database Transaction (InstantDB)
    ↓
Automatic Re-render (useQuery hook)
    ↓
Updated UI for All Players
```

## Database Schema (InstantDB)

### Entity Relationships
```
games (1) ←→ (many) players
games (1) ←→ (many) pieces
players (1) ←→ (many) pieces
games (1) ←→ (many) moves [optional]
```

### Key Entities

#### `games`
- Game session metadata and state
- Current player tracking
- Game status and winner
- Settings configuration (JSON)

#### `players`
- Player information per game
- Color assignment and display names
- Resource tracking (reserve cats)

#### `pieces`
- Individual game pieces
- Position and ownership tracking
- Pool vs. board state management

#### `moves` (optional)
- Move history for replay/debugging
- Temporal data for game analysis

## File-by-File Guide

### Configuration Files

#### `next.config.ts`
- Next.js build and runtime configuration
- Environment variable handling
- Build optimization settings

#### `tailwind.config.ts`
- Tailwind CSS customization
- Custom color schemes and animations
- Component-specific styling utilities

#### `tsconfig.json`
- TypeScript compiler settings
- Path aliases and module resolution
- Strict type checking configuration

### Source Code Files

#### **MOST IMPORTANT**: `src/components/EnhancedMultiplayerBoop.tsx`
```tsx
/**
 * This is the heart of the application containing:
 * - Complete game implementation
 * - Real-time multiplayer logic
 * - Animation system
 * - Extensive documentation for learning
 */
```

#### `src/types/game.ts`
```typescript
/**
 * TypeScript definitions for:
 * - Game entities and relationships
 * - Piece types and player colors
 * - State interfaces and result types
 * - Learning examples for TypeScript patterns
 */
```

#### `src/utils/gameLogic.ts`
```typescript
/**
 * Pure game logic including:
 * - Rule implementation and validation
 * - Board state calculations
 * - Win condition checking
 * - Spatial algorithms for piece movement
 */
```

#### `src/lib/instant.ts`
```typescript
/**
 * Database configuration:
 * - InstantDB client initialization
 * - Schema definitions for type safety
 * - Environment variable handling
 * - Real-time sync setup
 */
```

## Key Architectural Patterns

### 1. **Separation of Concerns**
- **UI Logic**: React components handle presentation
- **Business Logic**: Pure functions in utils/ handle game rules
- **Data Logic**: InstantDB handles persistence and sync
- **Type Safety**: TypeScript definitions ensure consistency

### 2. **Real-Time State Management**
- **Database as Source of Truth**: InstantDB stores canonical state
- **Optimistic Updates**: UI updates immediately, syncs in background
- **Reactive Components**: useQuery hooks trigger automatic re-renders
- **Conflict Resolution**: InstantDB handles simultaneous updates

### 3. **Animation System**
- **Calculate-First Approach**: Determine all effects before animation
- **Sequential Execution**: Animations play in correct order
- **State Synchronization**: Visual changes match database updates
- **Performance Optimization**: Minimal re-renders during animation

### 4. **Game Rule Implementation**
- **Phase-Based Processing**: Place → Boop → Graduate → Check Win
- **Edge Case Handling**: Pieces falling off board, blocked movements
- **Rule Validation**: Type-safe validation at multiple levels
- **Deterministic Logic**: Same inputs always produce same outputs

## Development Workflow

### Adding New Features
1. **Update Types** (`src/types/game.ts`): Define new data structures
2. **Update Schema** (`src/lib/instant.ts`): Add database fields if needed
3. **Implement Logic** (`src/utils/gameLogic.ts`): Add pure business logic
4. **Update Component** (`src/components/EnhancedMultiplayerBoop.tsx`): Add UI integration
5. **Test Integration**: Verify real-time sync and animations

### Debugging Guide
1. **Game Logic Issues**: Check console logs in browser dev tools
2. **Database Issues**: Use InstantDB dashboard for real-time data inspection
3. **Animation Issues**: Verify state transitions and timing
4. **Type Issues**: Use TypeScript compiler output for guidance

## LLM Quick Start Guide

### Most Important Files to Understand
1. **`src/components/EnhancedMultiplayerBoop.tsx`** - Main game logic and UI
2. **`src/types/game.ts`** - Data structure definitions
3. **`src/utils/gameLogic.ts`** - Pure game rule implementation
4. **`src/lib/instant.ts`** - Database configuration

### Common Modification Patterns
- **New Game Rules**: Start in `gameLogic.ts`, then update main component
- **UI Changes**: Focus on the main component's render section
- **Database Changes**: Update schema in `instant.ts`, then component queries
- **Animation Changes**: Modify the animation system in main component

### Testing Approach
- **Local Testing**: Run `npm run dev` for development server
- **Multiplayer Testing**: Open multiple browser tabs with different player IDs
- **Rule Testing**: Modify settings in the game creation flow
- **Database Testing**: Use InstantDB dashboard for real-time monitoring

## Performance Considerations

### Optimization Opportunities
- **Memoization**: Add `useMemo` for expensive board calculations
- **Component Splitting**: Break main component into smaller pieces
- **State Normalization**: Optimize data structures for frequent updates
- **Animation Performance**: Use CSS transforms for smooth movement

### Scaling Considerations
- **Component Architecture**: Consider more granular component breakdown
- **State Management**: Evaluate Context API for complex shared state
- **Database Queries**: Optimize InstantDB queries for larger datasets
- **Error Handling**: Add error boundaries and graceful degradation

## Documentation Philosophy

This project uses **progressive documentation** - starting with basic concepts and building to advanced patterns. Each documented file includes:

1. **Purpose and Context**: Why this file exists and how it fits
2. **Learning Objectives**: What React/TypeScript concepts are demonstrated
3. **Implementation Details**: How specific features work
4. **Architectural Decisions**: Why code is structured this way
5. **Extension Points**: How to modify and extend functionality

This makes the codebase both a working game and a learning resource for React development patterns.
