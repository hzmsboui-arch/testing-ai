import { Chess } from 'chess.js';
import { playUci } from './chess';
export type Puzzle = { id: string; fen: string; moves: string[]; rating: number; themes: string[]; openings: string[]; startAtSolution?: boolean };
export function puzzleStart(puzzle: Puzzle): Chess {
  const game = new Chess(puzzle.fen);
  if (!puzzle.startAtSolution) playUci(game, puzzle.moves[0]);
  return game;
}
export function updateRating(rating: number, opponent: number, success: boolean): number {
  const expected = 1 / (1 + 10 ** ((opponent - rating) / 400));
  return Math.max(100, Math.round(rating + 24 * ((success ? 1 : 0) - expected)));
}
export function dailyIndex(date: string, count: number): number {
  let hash = 0; for (const c of date) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return count ? hash % count : 0;
}
