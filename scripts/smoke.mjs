import { spawn } from 'node:child_process';
const server = spawn(process.execPath,['--import','tsx','server/index.ts'],{env:{...process.env,PORT:'0',HOST:'127.0.0.1',DATABASE_URL:''},stdio:['ignore','pipe','pipe']});
try {
  const port = await new Promise((resolve,reject) => {
    const timer = setTimeout(() => reject(new Error('Server startup timed out.')),15000);
    let log = ''; server.stdout.on('data',chunk => { log += chunk; const match = log.match(/listening on (\d+)/); if (match) { clearTimeout(timer); resolve(Number(match[1])); } });
    server.once('error',reject); server.once('exit',code => reject(new Error(`Server exited ${code}`)));
    server.stderr.on('data',chunk => process.stderr.write(chunk));
  });
  const base = `http://127.0.0.1:${port}`;
  const page = await fetch(base); const html = await page.text();
  if (!page.ok || !html.includes('GambitLab')) throw new Error('Built site not found. Run pnpm build first.');
  const wasm = await fetch(base + '/engine/stockfish-19-lite-single.wasm');
  if (!wasm.ok || !wasm.headers.get('content-type')?.includes('wasm')) throw new Error('WASM asset unavailable.');
  const health = await fetch(base + '/api/health');
  if (!health.ok || (await health.json()).status !== 'ok') throw new Error('Health endpoint unavailable.');
  console.log('Production site, engine asset and game server responded.');
} finally { server.kill(); }
