import type { PieceRenderObject } from 'react-chessboard';
function Piece({ type, white }: { type: string; white: boolean }) {
  const fill = white ? '#f8f2dd' : '#263b32';
  const stroke = white ? '#34483a' : '#14271f';
  const detail = white ? '#71816a' : '#9baa8c';
  return <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true" style={{display:'block'}}>
    <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
      {type === 'P' && <><circle cx="24" cy="13" r="6"/><path d="M19 19h10l-2 5 5 10H16l5-10z"/></>}
      {type === 'R' && <><path d="M12 7h5v5h4V7h6v5h4V7h5v11l-5 4 2 12H15l2-12-5-4z"/><path d="M15 18h18M18 24h12" fill="none" stroke={detail}/></>}
      {type === 'N' && <><path d="M14 34c0-6 3-11 8-15l-5 2-7-4 7-8 7 1 3-5 3 6c7 4 9 12 5 23z"/><path d="m18 13 4 1m5 5c4 3 5 7 4 11" fill="none" stroke={detail}/><circle cx="21" cy="13" r="1.2" fill={stroke} stroke="none"/></>}
      {type === 'B' && <><path d="M24 5c-2 5-9 8-9 15 0 4 3 7 6 8l-5 6h16l-5-6c4-2 6-5 6-9 0-6-6-10-9-14z"/><path d="m26 11-6 10m-2 8h12" fill="none" stroke={detail}/></>}
      {type === 'Q' && <><path d="m11 15 5 15-2 4h20l-2-4 5-15-9 7-4-12-4 12z"/><circle cx="10" cy="12" r="2.5"/><circle cx="24" cy="7" r="2.5"/><circle cx="38" cy="12" r="2.5"/><path d="M17 29h14" fill="none" stroke={detail}/></>}
      {type === 'K' && <><path d="M21 5h6v5h5v5h-5v4l7 4-4 11H18l-4-11 7-4v-4h-5v-5h5z"/><path d="M17 24h14m-12 6h10" fill="none" stroke={detail}/></>}
      <path d="M15 34h18l3 5v3H12v-3z"/><path d="M15 38h18" fill="none" stroke={detail}/>
    </g>
  </svg>;
}
export const pieces: PieceRenderObject = Object.fromEntries(['w','b'].flatMap(color =>
  ['P','R','N','B','Q','K'].map(type => [color + type, () => <Piece type={type} white={color === 'w'}/>])));
