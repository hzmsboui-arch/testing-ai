import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMove, scoreValue, formatEval } from '../shared/analysis';
const base = { cp: 100, best: 'e2e4', pv: ['e2e4'], depth: 12 };
test('all move labels use documented thresholds', () => {
  assert.equal(classifyMove(base,90,'e2e4',true).label,'Brilliant');
  assert.equal(classifyMove({...base,secondCp:-60},90,'e2e4',false).label,'Great');
  assert.equal(classifyMove(base,90,'e2e4',false).label,'Best');
  for (const [after,label] of [[51,'Good'],[50,'Inaccuracy'],[0,'Mistake'],[-150,'Blunder']] as const)
    assert.equal(classifyMove(base,after,'d2d4',false).label,label);
});
test('mate and centipawn scores format consistently', () => {
  assert.equal(scoreValue('cp',35),35); assert.ok(scoreValue('mate',-3) < -9000);
  assert.equal(formatEval(35),'+0.35');
});
