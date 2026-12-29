import { Chess, type Move, type Square, type PieceSymbol } from 'chess.js';

export type UciMove = { from: Square; to: Square; promotion?: PieceSymbol };
export function parseUci(uci: string): UciMove {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) throw new Error('Invalid move notation');
  return { from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square,
    ...(uci[4] ? { promotion: uci[4] as PieceSymbol } : {}) };
}
export function playUci(game: Chess, uci: string): Move {
  return game.move(parseUci(uci));
}
export function fromLine(line: string[]): Chess {
  const game = new Chess();
  for (const san of line) game.move(san);
  return game;
}
export function toPgn(game: Chess): string { return game.pgn(); }
export function canMate(game: Chess, color: 'w'|'b'): boolean {
  const pieces = game.board().flat().filter(p => p && p.type !== 'k');
  const own = pieces.filter(p => p?.color === color);
  if (!own.length) return false;
  if (pieces.some(p => p?.color !== color)) return true;
  if (own.length === 1 && (own[0]?.type === 'b' || own[0]?.type === 'n')) return false;
  if (own.every(p => p?.type === 'b')) {
    const squareColor = (sq: string) => (sq.charCodeAt(0) + Number(sq[1])) % 2;
    if (own.every(p => squareColor(p!.square) === squareColor(own[0]!.square))) return false;
  }
  return true;
}
export function resultTag(result: string): string {
  return result.startsWith('White wins') ? '1-0' : result.startsWith('Black wins') ? '0-1' : '1/2-1/2';
}
export function gameResult(game: Chess): string | null {
  if (game.isCheckmate()) return game.turn() === 'w' ? 'Black wins by checkmate' : 'White wins by checkmate';
  if (game.isStalemate()) return 'Draw by stalemate';
  if (game.isThreefoldRepetition()) return 'Draw by repetition';
  if (game.isInsufficientMaterial()) return 'Draw by insufficient material';
  if (game.isDraw()) return 'Draw';
  return null;
}
