import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { lessons } from '../shared/lessons';
import { explain } from '../shared/coach';
test('lesson demonstrations are legal', () => {
  for (const l of lessons) { const g = new Chess(l.fen); for (const m of l.moves) assert.doesNotThrow(() => g.move(m),`${l.id}: ${m}`); }
});
test('coach explanations describe an actual legal move', () => {
  for (const style of ['beginner','attacking','positional','endgame'] as const) {
    const e = explain(new Chess().fen(),{cp:20,best:'e2e4',pv:['e2e4'],depth:12},style);
    assert.match(e.text,/e4/); assert.equal(e.study,'Openings');
  }
});
