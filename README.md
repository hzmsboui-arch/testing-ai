# GambitLab

A free chess learning studio built with React, TypeScript, Vite, chess.js, react-chessboard, Stockfish, Socket.IO and PostgreSQL. There are no ads, subscriptions or paid feature gates.

## Run locally

Install Node.js 22.15 or newer and pnpm 11. Then open a terminal in this folder.

```sh
pnpm install
pnpm server
```

In a second terminal run

```sh
pnpm dev
```

Open the local address printed by Vite, usually `http://127.0.0.1:5173`. The game server listens on port 3001. Vite forwards the Socket.IO and API requests to it. The development server works without PostgreSQL and keeps completed games in browser history.

To test a person-to-person game, open the site in two separate browser profiles or two different browsers on the same computer. Choose Play, Online players, then create an invite in one browser and open its link in the other. Matchmaking also works when both players choose the same clock.

## Checks

```sh
pnpm typecheck
pnpm test
pnpm build
```

The tests cover legal gambit and lesson lines, the Lichess sample, evaluation labels, clocks, and a two-client game with reconnection and rematch. The socket test starts a temporary local server.

## Build and publish

```sh
pnpm build
pnpm start
```

The Node server serves the built `dist` directory and Socket.IO on the same port. Set `PORT` to the port supplied by your host and `HOST` to `0.0.0.0` when the host requires a network listener. Set `DATABASE_URL` to a PostgreSQL connection string to store completed online games in the `games` table. The table is created at startup. Without it, the server runs in memory. Use a host that supports a long-running Node process and WebSocket connections.

GambitLab itself has no usage fees. Hosting, database storage, bandwidth and electricity can incur costs. Free hosting has limits. For example, [Render’s free web services](https://render.com/docs/free) can spin down after 15 minutes of inactivity, share 750 free instance hours per workspace each month, and its free Postgres databases expire after 30 days. [Neon’s free plan](https://neon.com/docs/introduction/plans) lists 100 compute-unit hours, 1 GB of storage and 5 GB of public transfer per project per month. Provider terms can change. A single always-running game server needs sufficient uptime and WebSocket capacity.

## Content and engine

- `shared/gambits.ts` contains 25 original instructional write-ups and legal main and alternative lines. Practice uses a scripted opponent and prioritizes missed lines for review.
- `shared/gambit-evaluations.json` records depth-10 Stockfish endpoint evaluations. Rebuild it with `pnpm exec tsx scripts/check-gambits.ts`.
- The included 1,200 puzzles are a streamed sample from the [Lichess CC0 database](https://database.lichess.org/#puzzles). Import a local CSV or `.zst` file with `pnpm import:puzzles PATH LIMIT OUTPUT`. The default command streams 1,200 entries from Lichess. Node 22.15+ provides Zstandard decompression.
- Stockfish runs in a browser worker. The build copies the single-threaded WASM engine and GPL license into `public/engine`. The [corresponding Stockfish.js source](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) and [Stockfish source](https://github.com/official-stockfish/Stockfish) are available upstream. See the Credits page for other licenses.
- Analyzer labels use documented depth-12 centipawn loss thresholds and heuristic definitions for Great and Brilliant. The analyzer displays its rules in the interface. Personal mistake puzzles are saved in the browser.
- Chess.com imports use the [official read-only public API](https://www.chess.com/news/view/published-data-api). An internet connection is required for imports.

## Current limitations

Account registration and sign-in, password handling and request rate limiting are not implemented. Profiles, ratings and history are local to the browser. PostgreSQL persistence is available for completed online games, but it was not tested against a running database in this workspace.

Live games and matchmaking are held in one server process. A server restart ends active games. Socket.IO can recover short transport interruptions for up to two minutes, but a full page reload cannot recover a seat. The interface blocks its own analysis while a live game is active in the same browser storage context. It cannot control other applications or independent browser profiles.
