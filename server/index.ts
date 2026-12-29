import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { Server } from 'socket.io';
import { Pool } from 'pg';
import sirv from 'sirv';
import type { PieceSymbol, Square } from 'chess.js';
import { LiveGame } from './game';
import type { Ack, Color, Preset } from '../shared/online';

const port = Number(process.env.PORT ?? 3001);
const serve = existsSync('dist/index.html') ? sirv('dist', {single:true}) : null;
const http = createServer((req,res) => {
  if (req.url === '/api/health') { res.writeHead(200, {'Content-Type':'application/json'}); res.end(JSON.stringify({ status:'ok', database: !!pool })); }
  else if (serve) serve(req,res);
  else { res.writeHead(404); res.end('Not found'); }
});
const io = new Server(http, { connectionStateRecovery: { maxDisconnectionDuration: 120000 } });
const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null;
if (pool) await pool.query('CREATE TABLE IF NOT EXISTS games (id text PRIMARY KEY, pgn text NOT NULL, result text NOT NULL, played_at timestamptz NOT NULL DEFAULT now())');
const games = new Map<string,LiveGame>();
const playerGame = new Map<string,string>();
const queue = new Map<number,string>();
const recorded = new Set<string>();
const presets: Preset[] = ['Good game','Your turn','Well played','Good luck'];
function publish(game: LiveGame) {
  for (const color of ['w','b'] as Color[]) {
    const player = game.players[color]; if (player) io.to(player).emit('game:state',game.snapshot(color));
  }
  if (game.status === 'finished' && !recorded.has(game.id)) {
    recorded.add(game.id);
    if (pool) void pool.query('INSERT INTO games (id,pgn,result) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',[game.id,game.chess.pgn(),game.result]).catch(console.error);
  }
}
function create(player: string, minutes: number) {
  const game = new LiveGame(randomUUID(),minutes); game.players.w = player;
  games.set(game.id,game); playerGame.set(player,game.id); return game;
}
function join(game: LiveGame, player: string) {
  game.players.b = player; playerGame.set(player,game.id); game.start(); publish(game);
}
function current(player: string) { const id = playerGame.get(player); return id ? games.get(id) : undefined; }
function available(player: string) { const g = current(player); return !g || g.status === 'finished'; }
function minutesValue(value: unknown) { return typeof value === 'number' && [3,5,10,15,30].includes(value) ? value : 5; }
io.on('connection', socket => {
  const player = socket.id;
  const reply = (ack: (a: Ack) => void, error?: string, id?: string) => ack?.({ok: !error, ...(error ? {error} : {}), ...(id ? {id} : {})});
  socket.on('game:resume', () => { const g = current(player); if (g) publish(g); });
  socket.on('game:match', (minutes: unknown, ack: (a: Ack) => void) => {
    if (!available(player)) return reply(ack,'You already have a game.');
    const m = minutesValue(minutes); const other = queue.get(m);
    if (other && other !== player && io.sockets.sockets.has(other) && available(other)) {
      queue.delete(m); const g = create(other,m); join(g,player); reply(ack,undefined,g.id);
    } else { queue.set(m,player); reply(ack); }
  });
  socket.on('game:cancel', (ack: (a: Ack) => void) => {
    for (const [m,p] of queue) if (p === player) queue.delete(m);
    const g = current(player); if (g?.status === 'waiting') { games.delete(g.id); playerGame.delete(player); }
    reply(ack);
  });
  socket.on('game:invite', (minutes: unknown, ack: (a: Ack) => void) => {
    if (!available(player)) return reply(ack,'You already have a game.');
    const g = create(player,minutesValue(minutes)); publish(g); reply(ack,undefined,g.id);
  });
  socket.on('game:join', (id: string, ack: (a: Ack) => void) => {
    if (!available(player)) return reply(ack,'You already have a game.');
    const g = games.get(id); if (!g || g.status !== 'waiting' || g.players.w === player) return reply(ack,'Invite is unavailable.');
    join(g,player); reply(ack,undefined,g.id);
  });
  socket.on('game:move', (data: {from: Square; to: Square; promotion?: PieceSymbol}, ack: (a: Ack) => void) => {
    const g = current(player); if (!g || !data) return reply(ack,'No game.');
    const error = g.move(player,data.from,data.to,data.promotion); publish(g); reply(ack,error ?? undefined);
  });
  socket.on('game:resign', (ack: (a: Ack) => void) => {
    const g = current(player); if (!g || g.status !== 'live') return reply(ack,'No live game.');
    const color = g.colorOf(player); g.finish(`${color === 'w' ? 'Black' : 'White'} wins by resignation`); publish(g); reply(ack);
  });
  socket.on('game:draw', (ack: (a: Ack) => void) => {
    const g = current(player); if (!g || g.status !== 'live') return reply(ack,'No live game.');
    const color = g.colorOf(player)!;
    if (g.drawOffered && g.drawOffered !== color) g.finish('Draw by agreement'); else g.drawOffered = color;
    publish(g); reply(ack);
  });
  socket.on('game:rematch', (ack: (a: Ack) => void) => {
    const g = current(player); if (!g || g.status !== 'finished') return reply(ack,'Finish the game first.');
    const color = g.colorOf(player)!;
    if (g.rematchOffered && g.rematchOffered !== color && g.players.w && g.players.b) {
      const next = new LiveGame(randomUUID(),g.minutes); next.players = { w:g.players.b, b:g.players.w };
      games.set(next.id,next); playerGame.set(next.players.w!,next.id); playerGame.set(next.players.b!,next.id); next.start(); publish(next);
    } else { g.rematchOffered = color; publish(g); }
    reply(ack);
  });
  socket.on('game:message', (message: Preset, ack: (a: Ack) => void) => {
    const g = current(player); if (!g || !presets.includes(message)) return reply(ack,'Message unavailable.');
    g.message = message; publish(g); reply(ack);
  });
  socket.on('disconnect', () => { for (const [m,p] of queue) if (p === player) queue.delete(m); });
});
setInterval(() => {
  for (const game of games.values()) if (game.status === 'live') {
    const before = game.status; game.tick(); if (before !== game.status) publish(game);
  }
}, 250).unref();
http.listen(port, process.env.HOST ?? '127.0.0.1', () => {
  const address = http.address(); console.log(`GambitLab server listening on ${typeof address === 'object' && address ? address.port : port}`);
});
