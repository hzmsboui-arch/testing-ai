export type Color = 'w'|'b';
export type Preset = 'Good game'|'Your turn'|'Well played'|'Good luck';
export type OnlineState = {
  id: string; fen: string; pgn: string; turn: Color; color: Color;
  status: 'waiting'|'live'|'finished'; remaining: Record<Color,number>;
  clockRunning: boolean; result: string; drawOffered: Color | null; rematchOffered: Color | null;
  message: string; lastMove: string[];
};
export type Ack = { ok: boolean; error?: string; id?: string };
