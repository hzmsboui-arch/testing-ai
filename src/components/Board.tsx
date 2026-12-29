import { useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess, type Square, type PieceSymbol } from 'chess.js';
import { pieces } from './Pieces';

type Props = {
  fen: string; onMove?: (from: Square, to: Square, promotion?: PieceSymbol) => boolean;
  orientation?: 'white' | 'black'; lastMove?: string[]; disabled?: boolean; id?: string;
};
export function Board({ fen, onMove, orientation = 'white', lastMove = [], disabled = false, id }: Props) {
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [notation, setNotation] = useState(''); const [error, setError] = useState('');
  const game = new Chess(fen);
  const legal = selected ? game.moves({ square: selected, verbose: true }).map(m => m.to) : [];
  function move(from: Square, to: Square, piece?: PieceSymbol) {
    if (!onMove || disabled) return false;
    const possible = game.moves({ square: from, verbose: true }).find(m => m.to === to);
    if (!possible) return false;
    if (possible.isPromotion() && !piece) { setPromotion({ from, to }); return false; }
    const accepted = onMove(from, to, piece);
    if (accepted) setSelected(null);
    return accepted;
  }
  const styles: Record<string, React.CSSProperties> = {};
  for (const sq of lastMove) styles[sq] = { backgroundColor: 'rgba(234, 184, 75, .48)' };
  for (const sq of legal) styles[sq] = { background: 'radial-gradient(circle, rgba(22,52,44,.38) 22%, transparent 25%)' };
  if (selected) styles[selected] = { backgroundColor: 'rgba(238, 185, 73, .7)' };
  return <div className="board-wrap" aria-label="Chess board">
    <Chessboard options={{ id, pieces, position: fen, boardOrientation: orientation, allowDragging: !disabled && !!onMove,
      allowDrawingArrows: false, showNotation: true, animationDurationInMs: 180,
      darkSquareStyle: { backgroundColor: '#709487' }, lightSquareStyle: { backgroundColor: '#e6e5ce' },
      boardStyle: { borderRadius: '5px' }, squareStyles: styles,
      onPieceDrop: ({ sourceSquare, targetSquare }) => !!targetSquare && move(sourceSquare as Square, targetSquare as Square),
      onSquareClick: ({ square }) => {
        if (disabled || !onMove) return;
        const sq = square as Square;
        if (selected && selected !== sq && move(selected, sq)) return;
        setSelected(game.get(sq)?.color === game.turn() ? sq : null);
      },
    }} />
    {promotion && <div className="promotion" role="dialog" aria-label="Choose promotion">
      <strong>Promote pawn</strong><div className="button-row">{(['q','r','b','n'] as PieceSymbol[]).map(p =>
        <button key={p} onClick={() => { move(promotion.from, promotion.to, p); setPromotion(null); }}>{({q:'Queen',r:'Rook',b:'Bishop',n:'Knight'} as Record<string,string>)[p]}</button>)}
      <button onClick={() => setPromotion(null)}>Cancel</button></div>
    </div>}
    {!disabled && onMove && <form className="notation-form" onSubmit={e => {
      e.preventDefault();
      try {
        const copy = new Chess(fen); const value = notation.trim();
        const m = /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(value)
          ? copy.move({from:value.slice(0,2) as Square,to:value.slice(2,4) as Square,promotion:value[4] as PieceSymbol})
          : copy.move(value);
        if (onMove(m.from,m.to,m.promotion)) { setNotation(''); setError(''); }
        else setError('That move was not accepted.');
      } catch { setError('Enter a legal move such as e4 or e2e4.'); }
    }}><label>Enter a move<input value={notation} onChange={e => setNotation(e.target.value)} placeholder="e4 or e2e4" autoComplete="off"/></label><button className="button small" type="submit">Play move</button>
      {error && <span className="notation-error" role="status">{error}</span>}</form>}
  </div>;
}
