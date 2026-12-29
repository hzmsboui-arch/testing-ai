import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { puzzles } from '../shared/puzzles';
import { puzzleStart, updateRating, dailyIndex } from '../shared/puzzleLogic';
import { playUci } from '../shared/chess';
test('sample contains legal Lichess puzzle sequences', () => {
  assert.ok(puzzles.length >= 100);
  for (const p of puzzles) {
    const g = new Chess(p.fen); for (const m of p.moves) playUci(g,m);
    assert.equal(puzzleStart(p).history().length, 1);
  }
});
test('rating and daily selection are deterministic', () => {
  assert.equal(updateRating(1200,1200,true),1212);
  assert.equal(updateRating(1200,1200,false),1188);
  assert.equal(dailyIndex('2026-12-29',1200),dailyIndex('2026-12-29',1200));
});
