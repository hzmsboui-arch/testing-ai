import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { io, type Socket } from 'socket.io-client';
import type { Ack, OnlineState } from '../shared/online';
function connected(url: string): Promise<Socket> {
  return new Promise((resolve,reject) => {
    const s = io(url,{forceNew:true,transports:['websocket'],reconnectionDelay:300});
    s.once('connect',() => resolve(s)); s.once('connect_error',reject);
  });
}
function request(s: Socket, event: string, ...args: unknown[]): Promise<Ack> {
  return s.timeout(5000).emitWithAck(event,...args) as Promise<Ack>;
}
test('two clients complete an invited game with server-authoritative moves', {timeout:30000}, async () => {
  const server = spawn(process.execPath,['--import','tsx','server/index.ts'],{env:{...process.env,PORT:'0',HOST:'127.0.0.1',DATABASE_URL:''},stdio:['ignore','pipe','pipe']});
  let a: Socket | undefined, b: Socket | undefined;
  try {
    const port = await new Promise<number>((resolve,reject) => {
      let output = ''; server.stdout.on('data',chunk => { output += chunk; const match = output.match(/listening on (\d+)/); if (match) resolve(Number(match[1])); });
      server.once('error',reject); server.once('exit',code => reject(new Error(`Server exited ${code}`)));
      server.stderr.on('data',chunk => { output += chunk; });
    });
    a = await connected(`http://127.0.0.1:${port}`); b = await connected(`http://127.0.0.1:${port}`);
    let latest: OnlineState | undefined; a.on('game:state',(s: OnlineState) => { latest = s; });
    const invite = await request(a,'game:invite',5); assert.ok(invite.ok && invite.id);
    assert.ok((await request(b,'game:join',invite.id)).ok);
    const first = a;
    const recovered = new Promise<boolean>(resolve => first.once('connect',() => resolve(first.recovered)));
    first.io.engine.close();
    assert.equal(await recovered,true);
    assert.equal((await request(b,'game:move',{from:'e7',to:'e5'})).ok,false);
    for (const [s,from,to] of [[a,'f2','f3'],[b,'e7','e5'],[a,'g2','g4'],[b,'d8','h4']] as const)
      assert.ok((await request(s,'game:move',{from,to})).ok);
    assert.equal(latest?.status,'finished'); assert.match(latest?.result ?? '',/Black wins by checkmate/);
    assert.ok((await request(a,'game:rematch')).ok); assert.ok((await request(b,'game:rematch')).ok);
    assert.equal(latest?.status,'live'); assert.equal(latest?.color,'b');
  } finally { a?.disconnect(); b?.disconnect(); server.kill(); }
});
