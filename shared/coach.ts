import { Chess, type Square, type PieceSymbol } from 'chess.js';
import type { Evaluation } from './analysis';
export type CoachStyle = 'beginner'|'attacking'|'positional'|'endgame';
export function explain(fen: string, evaluation: Evaluation, style: CoachStyle): { text: string; study: string } {
  const game = new Chess(fen);
  const move = game.move({from:evaluation.best.slice(0,2) as Square,to:evaluation.best.slice(2,4) as Square,promotion:evaluation.best[4] as PieceSymbol});
  const piece = ({p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'} as Record<string,string>)[move.piece];
  const captured = move.captured ? ({p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'} as Record<string,string>)[move.captured] : '';
  const action = game.isCheckmate() ? 'delivers checkmate' : move.isKingsideCastle() || move.isQueensideCastle() ? 'castles the king' :
    move.captured ? `captures a ${captured}${move.san.includes('+') ? ' with check' : ''}` : move.san.includes('+') ? 'gives check' : `moves the ${piece} to ${move.to}`;
  const board = new Chess(fen).board().flat().filter(Boolean);
  const endgame = board.length <= 12 && !board.some(p => p?.type === 'q');
  const detail = style === 'beginner' ? `A ${piece} moves from ${move.from} to ${move.to}.` :
    style === 'attacking' ? (/[+#]/.test(move.san) || move.captured ? 'This move is forcing because it gives check or captures material.' : 'The engine prefers a quiet move here.') :
    style === 'positional' ? (['d4','e4','d5','e5'].includes(move.to) ? 'The destination is one of the four central squares.' : `The ${piece} changes its placement to ${move.to}.`) :
    `The position starts with ${board.length} pieces and pawns${endgame ? ' in a queenless endgame' : ''}.`;
  const study = endgame ? 'Endgames' : move.captured || /[+#]/.test(move.san) ? 'Tactics' : 'Openings';
  return {text:`${move.san} ${action}. ${detail} Stockfish searched to depth ${evaluation.depth}.`,study};
}
