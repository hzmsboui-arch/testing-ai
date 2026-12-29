import { mkdir, copyFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const root = dirname(require.resolve('stockfish/package.json'));
await mkdir('public/engine', { recursive: true });
for (const file of ['stockfish-19-lite-single.js','stockfish-19-lite-single.wasm']) {
  await copyFile(join(root,'bin',file), join('public/engine',file));
}
await copyFile(join(root,'Copying.txt'), 'public/engine/Copying.txt');
await import('./copy-licenses.mjs');
