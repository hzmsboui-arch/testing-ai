import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { canMate, gameResult, resultTag } from '../shared/chess';
import type { Color, OnlineState } from '../shared/online';
export class LiveGame {
  readonly chess = new Chess();
  players: Partial<Record<Color,string>> = {};
  remaining: Record<Color,number>;
  status: OnlineState['status'] = 'waiting';
  result = ''; drawOffered: Color | null = null; rematchOffered: Color | null = null;
  message = ''; lastMove: string[] = []; private lastTick = 0;
  constructor(readonly id: string, readonly minutes: number) { this.remaining = { w: minutes*60000, b: minutes*60000 }; }
  start(now = Date.now()) { this.status = 'live'; this.lastTick = now; }
  colorOf(player: string): Color | null { return this.players.w === player ? 'w' : this.players.b === player ? 'b' : null; }
  tick(now = Date.now()) {
    if (this.status !== 'live') return;
    const turn = this.chess.turn();
    this.remaining[turn] = Math.max(0, this.remaining[turn] - Math.max(0, now-this.lastTick));
    this.lastTick = now;
    if (!this.remaining[turn]) {
      const opponent = turn === 'w' ? 'b' : 'w';
      this.finish(canMate(this.chess,opponent) ? `${turn === 'w' ? 'Black' : 'White'} wins on time` : 'Draw on time by insufficient mating material');
    }
  }
  finish(result: string) { this.status = 'finished'; this.result = result; this.drawOffered = null; this.chess.setHeader('Result',resultTag(result)); }
  move(player: string, from: Square, to: Square, promotion?: PieceSymbol, now = Date.now()): string | null {
    this.tick(now);
    if (this.status !== 'live' || this.colorOf(player) !== this.chess.turn()) return 'It is not your turn.';
    try {
      const m = this.chess.move({from,to,promotion}); this.lastMove = [m.from,m.to]; this.drawOffered = null;
      const result = gameResult(this.chess); if (result) this.finish(result);
      return null;
    } catch { return 'That move is not legal.'; }
  }
  snapshot(color: Color): OnlineState {
    return { id: this.id, fen: this.chess.fen(), pgn: this.chess.pgn(), turn: this.chess.turn(), color,
      status: this.status, remaining: { ...this.remaining }, clockRunning: this.status === 'live', result: this.result,
      drawOffered: this.drawOffered, rematchOffered: this.rematchOffered, message: this.message, lastMove: this.lastMove };
  }
}
