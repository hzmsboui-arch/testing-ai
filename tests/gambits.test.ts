import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { gambits } from '../shared/gambits';
test('at least twenty unique gambits have legal main and alternative lines', () => {
  assert.ok(gambits.length >= 20);
  assert.equal(new Set(gambits.map(g => g.id)).size, gambits.length);
  for (const g of gambits) for (const line of [g.line, g.decline]) {
    const game = new Chess();
    for (const san of line) assert.doesNotThrow(() => game.move(san), `${g.id}: ${san}`);
    assert.ok(g.idea && g.trap && g.defense);
  }
});
