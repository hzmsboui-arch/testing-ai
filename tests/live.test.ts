import test from 'node:test';
import assert from 'node:assert/strict';
import { LiveGame } from '../server/game';
import type { Square } from 'chess.js';
test('server checks turns and legal moves through checkmate', () => {
  const game = new LiveGame('test',5); game.players = {w:'a',b:'b'}; game.start(1000);
  assert.ok(game.move('b','e7','e5',undefined,1000));
  assert.ok(game.move('a','e2','e5',undefined,1000));
  const moves: [string,Square,Square][] = [['a','f2','f3'],['b','e7','e5'],['a','g2','g4'],['b','d8','h4']];
  for (const [p,f,t] of moves) assert.equal(game.move(p,f,t,undefined,1000),null);
  assert.equal(game.status,'finished'); assert.match(game.result,/Black wins by checkmate/);
});
test('server clocks expire independently of clients', () => {
  const game = new LiveGame('clock',3); game.players = {w:'a',b:'b'}; game.start(1000);
  game.tick(181000); assert.equal(game.status,'finished'); assert.equal(game.remaining.w,0);
  assert.match(game.result,/Black wins on time/);
});
