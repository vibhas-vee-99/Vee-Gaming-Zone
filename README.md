# Vee Gaming Zone

Play Snakes & Ladders, Ludo, and Chess in a browser. The home page opens Snakes & Ladders. Chess supports a shared-board match between two players or a game against the computer.

[Play Vee Gaming Zone](https://veegamingzone.vercel.app)

## Run locally

Use Node.js and the pnpm version pinned in [package.json](package.json). From the repository root, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the game board](http://localhost:3000), [Ludo](http://localhost:3000/ludo), or [Chess](http://localhost:3000/chess).

## Game rules

[Snakes & Ladders](lib/game.ts) and [Ludo](lib/ludo.ts) keep their rules separate from the board components. The [chess match logic](lib/chess-match.ts) reconstructs positions from move history with chess.js and tracks each player’s remaining time. Run `pnpm test` to exercise the [rule tests](tests/game-rules.test.mjs).
