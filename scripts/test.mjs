import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
const files = (await readdir('tests')).filter(name => name.endsWith('.test.ts')).sort().map(name => join('tests',name));
if (!files.length) throw new Error('No tests found.');
const result = spawnSync(process.execPath,['--import','tsx','--test',...files],{stdio:'inherit'});
process.exit(result.status ?? 1);
