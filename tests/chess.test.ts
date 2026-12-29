import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { canMate, fromLine, gameResult, parseUci, playUci } from '../shared/chess';
test('legal lines and UCI moves preserve chess rules', () => {
  const game = fromLine(['e4','e5','Nf3']);
  assert.equal(game.turn(), 'b');
  assert.throws(() => playUci(game, 'e2e5'));
  assert.deepEqual(parseUci('a7a8q'), { from: 'a7', to: 'a8', promotion: 'q' });
  assert.throws(() => parseUci('bad'));
});
test('castling, en passant, promotion and mating material', () => {
  assert.equal(fromLine(['e4','e5','Nf3','Nc6','Bc4','Nf6','O-O']).get('g1')?.type,'k');
  assert.equal(fromLine(['e4','a6','e5','d5','exd6']).get('d5'),undefined);
  const promotion = new Chess('7k/P7/8/8/8/8/8/6K1 w - - 0 1');
  promotion.move({from:'a7',to:'a8',promotion:'n'}); assert.equal(promotion.get('a8')?.type,'n');
  assert.equal(canMate(new Chess('7k/8/8/8/8/8/8/6K1 w - - 0 1'),'w'),false);
});
test('checkmate and stalemate are reported', () => {
  assert.equal(gameResult(fromLine(['f3','e5','g4','Qh4#'])), 'Black wins by checkmate');
  assert.equal(gameResult(new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'Draw by stalemate');
});
