import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const output = 'public/licenses';
await mkdir(output,{recursive:true});
const seen = new Set(); const entries = [];
async function scan(directory) {
  let names; try { names = await readdir(directory); } catch { return; }
  for (const name of names) {
    if (name.startsWith('.')) continue;
    const path = join(directory,name);
    if (name.startsWith('@')) { await scan(path); continue; }
    let pkg; try { pkg = JSON.parse(await readFile(join(path,'package.json'),'utf8')); } catch { continue; }
    const key = `${pkg.name}@${pkg.version}`; if (!pkg.name || seen.has(key)) continue;
    seen.add(key);
    const files = (await readdir(path)).filter(f => /^(licen[cs]e|copying|notice)(\.|-|$)/i.test(f));
    const texts = [];
    for (const file of files) { try { texts.push(await readFile(join(path,file),'utf8')); } catch { /* Skip directories. */ } }
    if (!texts.length) continue;
    const file = key.replace(/[^a-zA-Z0-9@._-]/g,'_') + '.txt';
    await writeFile(join(output,file),texts.join('\n\n'));
    entries.push({name:pkg.name,version:pkg.version,license:typeof pkg.license === 'string' ? pkg.license : 'See license',file});
  }
}
let store; try { store = await readdir('node_modules/.pnpm'); } catch { store = null; }
if (store) { for (const item of store) await scan(join('node_modules/.pnpm',item,'node_modules')); }
else await scan('node_modules');
await writeFile(join(output,'index.json'),JSON.stringify(entries.sort((a,b) => a.name.localeCompare(b.name)),null,2));
