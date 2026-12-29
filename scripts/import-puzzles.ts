import { createReadStream } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { createZstdDecompress } from 'node:zlib';
import { Chess } from 'chess.js';
import { playUci } from '../shared/chess';
import type { Puzzle } from '../shared/puzzleLogic';

function csv(line: string): string[] {
  const fields: string[] = []; let field = ''; let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (quoted && line[i+1] === '"') { field += '"'; i++; } else quoted = !quoted; }
    else if (c === ',' && !quoted) { fields.push(field); field = ''; }
    else field += c;
  }
  fields.push(field); return fields;
}
const source = process.argv[2] ?? 'https://database.lichess.org/lichess_db_puzzle.csv.zst';
const limit = Number(process.argv[3] ?? 1200);
const output = process.argv[4] ?? 'shared/puzzles.json';
if (!Number.isInteger(limit) || limit < 1) throw new Error('Limit must be a positive integer');
let input: Readable;
if (source.startsWith('https://')) {
  const response = await fetch(source);
  if (!response.ok || !response.body) throw new Error(`Download failed: ${response.status}`);
  input = Readable.fromWeb(response.body as never);
} else input = createReadStream(source);
const stream = source.endsWith('.zst') ? input.pipe(createZstdDecompress()) : input;
const lines = createInterface({ input: stream, crlfDelay: Infinity });
const result: Puzzle[] = [];
try {
  for await (const line of lines) {
    const [id, fen, rawMoves, rawRating, , popularity, , themes, , openings] = csv(line);
    if (!id || id === 'PuzzleId' || !fen || !rawMoves || Number(popularity) < 70) continue;
    const moves = rawMoves.split(' ');
    if (moves.length < 2 || !Number.isFinite(Number(rawRating))) continue;
    try { const game = new Chess(fen); for (const move of moves) playUci(game, move); }
    catch { continue; }
    result.push({ id, fen, moves, rating: Number(rawRating), themes: (themes ?? '').split(' ').filter(Boolean), openings: (openings ?? '').split(' ').filter(Boolean) });
    if (result.length >= limit) break;
  }
} finally { lines.close(); stream.destroy(); input.destroy(); }
await writeFile(output, JSON.stringify(result, null, 2) + '\n');
console.log(`Imported ${result.length} legal CC0 puzzles to ${output}`);
