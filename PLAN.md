# GambitLab build plan

Build a responsive chess learning app in seven phases. Verify each phase with the type checker, automated tests and a running app where the environment permits.

## Checklist

- [x] 1. Board, legal moves, promotion and game rules
- [x] 2. Gambit library, guided practice and spaced retries
- [x] 3. Lichess puzzle import, filters and solving modes
- [x] 4. Stockfish analysis, move labels and mistake puzzles
- [ ] 5. Profiles, game history and real-time games
- [x] 6. Position-grounded coaches and lessons
- [x] 7. Responsive polish, credits, deployment guide and end-to-end verification

Record verification results and any limitations here as work progresses.

Phase 1 — board type check and chess rule tests passed. Vite started on port 5173. The temporary phase-one entry will be removed after integration.

Phase 2 — 25 main and alternative lines passed chess.js checks. Stockfish depth 10 endpoint evaluations are saved in shared/gambit-evaluations.json. Trainer type check and tests passed.

Phase 3 — streamed 1,200 CC0 puzzles from the official Lichess database. All sample sequences passed legality tests, and the puzzle page and importer passed type checking.

Phase 4 — the analyzer, worker wrapper and label tests passed type checking and tests. Engine assets are copied from the installed Stockfish package.

Phase 5 — server chess rules, clocks, invitations and rematches passed a two-client integration test. Online state is held in memory and completed games can be stored in PostgreSQL. Account sign-in is not implemented; profiles and progress remain local to the browser.

Phase 6 — four coaches and twelve lessons passed type checking and legal-move tests.

Phase 7 — the production build and smoke check passed. Browser testing completed a two-tab game and analyzed an imported Chess.com game. All 13 automated tests passed. PostgreSQL was not available for a live database test. Account registration, password handling and request rate limiting remain outstanding.
