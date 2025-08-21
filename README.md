# boop.tionis.dev
A simple boop game

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

# 🐱 Boop - Multiplayer Cat Strategy Game

A real-time multiplayer implementation of the strategy board game "Boop" built with Next.js, TypeScript, Tailwind CSS, and InstantDB.

## About Boop

Boop is a delightful two-player strategy game where players compete by placing cat pieces (kittens and cats) on a 6x6 grid. The core mechanic revolves around "booping" - when you place a piece, it pushes all adjacent pieces away!

### How to Win

1. **Primary Win Condition**: Get three of your Cat pieces in a row (horizontally, vertically, or diagonally)
2. **Alternative Win Condition**: Have all 8 of your pieces on the board as Cats

### Game Mechanics

- **Booping**: When you place a piece, all adjacent pieces are pushed one space away
- **Graduation**: Get three Kittens in a row to graduate them into Cats
- **Cat Power**: Cats can boop both Kittens and other Cats, but Kittens cannot boop Cats
- **Off-Board**: Pieces pushed off the edge return to your pool

## Features

- 🌐 **Real-time Multiplayer**: Play with friends online using InstantDB
- 🎮 **Complete Game Logic**: Full implementation of official Boop rules
- 📱 **Responsive Design**: Works on desktop, tablet, and mobile
- 🎨 **Beautiful UI**: Clean, cat-themed design with smooth animations
- 🔗 **Easy Sharing**: Share game codes to invite friends
- ⚡ **Live Updates**: See your opponent's moves in real-time

## How to Play Online

### Creating a Game
1. Enter your name
2. Click "Create New Game"
3. Share the game code with your friend

### Joining a Game
1. Enter your name
2. Enter the game code from your friend
3. Click "Join Game"

### During the Game
- Select piece type (Kitten or Cat) from your pool
- Click on empty squares to place pieces
- Watch as pieces "boop" adjacent pieces away
- Graduate Kittens to Cats by getting three in a row
- First to get three Cats in a row wins!

## Tech Stack

- **Frontend**: Next.js 15 with TypeScript
- **Styling**: Tailwind CSS
- **Database**: InstantDB for real-time multiplayer
- **Deployment**: Vercel-ready

## Getting Started

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd boop.tionis.dev
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000` to start playing!

## Game Rules Summary

### Setup
- Each player starts with 8 Kittens in their pool
- 8 Cat pieces in reserve (earned through graduation)
- Orange player goes first

### Turn Structure
1. **Place a piece** from your pool on any empty square
2. **Boop resolution** - all adjacent pieces are pushed away
3. **Check for graduation** - three of your pieces in a row
4. **Check for win condition**
5. Turn passes to opponent

### Graduation Rules
- **Standard**: Three Kittens in a row → graduate to three Cats
- **Mixed**: Three pieces (Kittens + Cats) in a row → all graduate
- **Emergency**: If all 8 pieces are on board, sacrifice one Kitten to get one Cat

### Special Rules
- Cats can boop any piece
- Kittens cannot boop Cats (Cats are immune)
- Pieces pushed off-board return to owner's pool
- Lines of two pieces block booping (solid wall effect)

## Development

The game implements the complete Boop ruleset including:
- ✅ Piece placement and booping mechanics
- ✅ Graduation system (Kittens → Cats)
- ✅ Win condition checking
- ✅ Cat immunity to Kitten boops
- ✅ Off-board piece management
- ✅ Real-time multiplayer synchronization

## Contributing

Feel free to submit issues and enhancement requests! The game is designed to be easily extendable.

## License

This project is open source and available under the MIT License.

---

**Have fun playing Boop! �**

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
