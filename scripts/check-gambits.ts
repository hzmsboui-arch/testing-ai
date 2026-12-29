import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { Chess } from 'chess.js';
import { gambits } from '../shared/gambits';
const require = createRequire(import.meta.url);
const engine = spawn(process.execPath, [require.resolve('stockfish/bin/stockfish-19-lite-single.js')], { stdio: ['pipe','pipe','inherit'] });
const reader = createInterface({ input: engine.stdout });
let receive: ((line: string) => void) | undefined;
reader.on('line', line => receive?.(line));
function until(command: string, match: (line: string) => boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Engine timed out')), 60000);
    receive = line => { if (match(line)) { clearTimeout(timeout); receive = undefined; resolve(line); } };
    engine.stdin.write(command + '\n');
  });
}
try {
  await until('uci', l => l === 'uciok');
  await until('isready', l => l === 'readyok');
  const results: Record<string, unknown> = {};
  for (const g of gambits) {
    const item: Record<string, unknown> = {};
    for (const key of ['line','decline'] as const) {
      const game = new Chess(); for (const san of g[key]) game.move(san);
      engine.stdin.write('position fen ' + game.fen() + '\n');
      let score: string | null = null;
      const best = await until('go depth 10', line => {
        const m = line.match(/\bscore (cp|mate) (-?\d+)/); if (m) score = `${m[1]} ${m[2]}`;
        return line.startsWith('bestmove ');
      });
      item[key] = { fen: game.fen(), sideToMove: game.turn(), scoreFromSideToMove: score, bestMove: best.split(' ')[1], depth: 10 };
    }
    results[g.id] = item;
  }
  await writeFile('shared/gambit-evaluations.json', JSON.stringify(results, null, 2) + '\n');
  console.log(`Evaluated ${gambits.length} gambits and alternatives.`);
} finally { engine.stdin.write('quit\n'); reader.close(); }
