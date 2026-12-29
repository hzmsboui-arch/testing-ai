import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { gameResult, playUci, resultTag } from '../../shared/chess';
import type { Color, Preset } from '../../shared/online';
import { Board } from '../components/Board';
import { Engine } from '../engine';
import { clearOnline, command, socket, useOnline } from '../online';
import { PageTitle, query, type ProgressProps } from '../pageTypes';

function clock(ms: number) { const s = Math.max(0,Math.ceil(ms/1000)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; }
function read(pgn: string) { const g = new Chess(); if (pgn) g.loadPgn(pgn); return g; }
function ComputerGame({ setProgress }: Pick<ProgressProps,'setProgress'>) {
  const [pgn,setPgn] = useState(''); const [level,setLevel] = useState(2); const [minutes,setMinutes] = useState(10);
  const [remaining,setRemaining] = useState<Record<Color,number>>({w:600000,b:600000});
  const [result,setResult] = useState(''); const [notice,setNotice] = useState(''); const [thinking,setThinking] = useState(false);
  const saved = useRef(false); const game = useMemo(() => read(pgn),[pgn]);
  useEffect(() => {
    if (result) return;
    const side = game.turn(); const start = performance.now(); const initial = remaining[side];
    const timer = window.setInterval(() => {
      const left = Math.max(0,initial-(performance.now()-start));
      setRemaining(r => ({...r,[side]:left}));
      if (!left) setResult(`${side === 'w' ? 'Black' : 'White'} wins on time`);
    },100);
    return () => clearInterval(timer);
    // The clock baseline changes only when a move is played or a game starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[pgn,result,game]);
  useEffect(() => {
    if (result || game.turn() !== 'b') return;
    const active = new Engine(); let cancelled = false; setThinking(true);
    active.evaluate(game.fen(),[3,5,8,12][level-1]).then(e => {
      if (cancelled) return;
      const next = read(pgn); playUci(next,e.best); setPgn(next.pgn());
      const end = gameResult(next); if (end) setResult(end);
    }).catch(e => { if (!cancelled) setNotice(e instanceof Error ? e.message : 'Computer unavailable.'); })
      .finally(() => { if (!cancelled) setThinking(false); });
    return () => { cancelled = true; active.close(); setThinking(false); };
  },[game,pgn,level,result]);
  useEffect(() => {
    if (result && !saved.current) { saved.current = true; const finished = read(pgn); finished.setHeader('Result',resultTag(result));
      setProgress(p => ({...p,games:[{pgn:finished.pgn(),result,date:Date.now()},...p.games]})); }
  },[result,game,setProgress]);
  function reset() { setPgn(''); setResult(''); setNotice(''); saved.current = false; setRemaining({w:minutes*60000,b:minutes*60000}); }
  function move(from: Square,to: Square,promotion?: PieceSymbol) {
    if (result || game.turn() !== 'w') return false;
    try { const next = read(pgn); next.move({from,to,promotion}); setPgn(next.pgn()); const end = gameResult(next); if (end) setResult(end); return true; } catch { return false; }
  }
  async function draw() {
    const active = new Engine(); setNotice('Computer is considering the draw…');
    try { const e = await active.evaluate(game.fen(),8); if (Math.abs(e.cp) <= 35) setResult('Draw by agreement'); else setNotice('The computer declined the draw.'); }
    catch { setNotice('The computer could not assess the draw.'); } finally { active.close(); }
  }
  const history = game.history(); const last = game.history({verbose:true}).at(-1);
  return <><div className="panel"><div className="form-row"><label>Computer level<select value={level} disabled={history.length > 0 && !result} onChange={e => setLevel(Number(e.target.value))}>{[1,2,3,4].map(n => <option key={n} value={n}>Level {n}</option>)}</select></label>
    <label>Clock<select value={minutes} disabled={history.length > 0 && !result} onChange={e => { const m = Number(e.target.value); setMinutes(m); setRemaining({w:m*60000,b:m*60000}); }}>{[3,5,10,15,30].map(n => <option key={n} value={n}>{n} minutes</option>)}</select></label><button className="button" onClick={reset}>New game</button></div></div>
    <div className="layout-two"><div className="panel board-panel"><div className="clock-row"><span>Computer · Black</span><strong>{clock(remaining.b)}</strong></div>
      <Board fen={game.fen()} onMove={move} disabled={!!result || game.turn() !== 'w'} lastMove={last ? [last.from,last.to] : []}/>
      <div className="clock-row"><span>You · White</span><strong>{clock(remaining.w)}</strong></div></div>
    <div className="panel"><h2>{result || (thinking ? 'Computer is thinking…' : 'Your turn')}</h2><div className="button-row">
      <button className="button" disabled={!!result} onClick={() => setResult('Black wins by resignation')}>Resign</button><button className="button" disabled={!!result || thinking} onClick={draw}>Offer draw</button>
      {result && <button className="button primary" onClick={reset}>Rematch</button>}</div>{notice && <p className="notice">{notice}</p>}
      <h3 className="section-subtitle">Moves</h3><div className="move-list">{history.map((m,i) => <span className="tag" key={i}>{i%2 === 0 ? `${Math.floor(i/2)+1}. ` : ''}{m}</span>)}</div>
    </div></div></>;
}
function OnlineGame({ setProgress }: Pick<ProgressProps,'setProgress'>) {
  const { game, connected, notice, received } = useOnline();
  const [minutes,setMinutes] = useState(5); const [invite,setInvite] = useState(() => query('invite') ?? '');
  const [message,setMessage] = useState(''); const [queued,setQueued] = useState(false); const [now,setNow] = useState(Date.now());
  const saved = useRef(new Set<string>()); const joined = useRef(false);
  useEffect(() => { socket.connect(); }, []);
  useEffect(() => {
    if (connected && invite && !joined.current && !game) { joined.current = true; void command('game:join',invite).then(a => { if (!a.ok) setMessage(a.error ?? 'Invite unavailable.'); }); }
  },[connected,invite,game]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()),250); return () => clearInterval(timer); },[]);
  useEffect(() => {
    if (game?.status === 'finished' && !saved.current.has(game.id)) {
      saved.current.add(game.id); setProgress(p => ({...p,games:[{pgn:game.pgn,result:game.result,date:Date.now()},...p.games]}));
    }
    if (game?.status === 'live') setQueued(false);
  },[game,setProgress]);
  async function send(event: string,...args: unknown[]) { const ack = await command(event,...args); if (!ack.ok) setMessage(ack.error ?? 'Request failed.'); else setMessage(''); return ack; }
  async function match() { const a = await send('game:match',minutes); if (a.ok && !a.id) setQueued(true); }
  async function cancel() { await send('game:cancel'); setQueued(false); clearOnline(); }
  function shown(side: Color) { if (!game) return 0; return game.remaining[side] - (game.clockRunning && game.turn === side ? Math.max(0,now-received) : 0); }
  const link = game ? `${location.origin}${location.pathname}#/play?invite=${game.id}` : '';
  return <><div className="panel"><div className="button-row"><span className="tag">{connected ? 'Connected' : 'Connecting'}</span>{notice && <span className="muted">{notice}</span>}</div>
    {(!game || game.status === 'finished') && <><div className="form-row" style={{marginTop:12}}><label>Time control<select value={minutes} onChange={e => setMinutes(Number(e.target.value))}>{[3,5,10,15,30].map(n => <option key={n} value={n}>{n} minutes</option>)}</select></label>
      <button className="button primary" disabled={!connected || queued} onClick={match}>Find opponent</button><button className="button" disabled={!connected || queued} onClick={() => send('game:invite',minutes)}>Create invite</button></div>
      <div className="form-row"><label>Invite code<input value={invite} onChange={e => {setInvite(e.target.value); joined.current = true;}} placeholder="Paste game code"/></label><button className="button" disabled={!connected || !invite} onClick={() => send('game:join',invite)}>Join game</button></div></>}
    {queued && <div className="notice">Waiting for an opponent… <button className="button small" onClick={cancel}>Cancel</button></div>}
    {message && <p className="notice" role="status">{message}</p>}
    {game?.status === 'waiting' && <div className="notice"><p>Share this invite link with your opponent.</p><input aria-label="Invite link" readOnly value={link} onFocus={e => e.target.select()}/><button className="button small" onClick={cancel}>Cancel invite</button></div>}
  </div>
  {game && <div className="layout-two"><div className="panel board-panel"><div className="clock-row"><span>Opponent</span><strong>{clock(shown(game.color === 'w' ? 'b' : 'w'))}</strong></div>
    <Board fen={game.fen} orientation={game.color === 'w' ? 'white' : 'black'} lastMove={game.lastMove} disabled={!connected || game.status !== 'live' || game.turn !== game.color}
      onMove={(from,to,promotion) => { void send('game:move',{from,to,promotion}); return true; }}/>
    <div className="clock-row"><span>You</span><strong>{clock(shown(game.color))}</strong></div></div>
    <div className="panel"><h2>{game.result || (game.status === 'waiting' ? 'Waiting for opponent' : game.turn === game.color ? 'Your turn' : 'Opponent’s turn')}</h2>
      <div className="button-row">{game.status === 'live' && <><button className="button" onClick={() => send('game:resign')}>Resign</button><button className="button" onClick={() => send('game:draw')}>{game.drawOffered && game.drawOffered !== game.color ? 'Accept draw' : 'Offer draw'}</button></>}
      {game.status === 'finished' && <><button className="button primary" onClick={() => send('game:rematch')}>{game.rematchOffered && game.rematchOffered !== game.color ? 'Accept rematch' : 'Offer rematch'}</button><button className="button" onClick={clearOnline}>Close game</button></>}</div>
      {game.status === 'live' && <label style={{marginTop:16}}>Preset message<select defaultValue="" onChange={e => { if (e.target.value) void send('game:message',e.target.value as Preset); e.target.value = ''; }}><option value="">Choose a message</option>{['Good game','Your turn','Well played','Good luck'].map(m => <option key={m}>{m}</option>)}</select></label>}
      {game.message && <p className="notice">{game.message}</p>}
    </div></div>}
  </>;
}
export function PlayPage(props: ProgressProps) {
  const online = useOnline(); const [mode,setMode] = useState<'computer'|'online'>(() => query('invite') || online.game ? 'online' : 'computer');
  return <section className="page"><PageTitle kicker="PLAYING ROOM" title="Play chess" description="Play the computer or meet another player in a timed game."/>
    <div className="menu-select"><button className={'button ' + (mode === 'computer' ? 'selected' : '')} disabled={online.game?.status === 'live'} onClick={() => setMode('computer')}>Computer</button>
    <button className={'button ' + (mode === 'online' ? 'selected' : '')} onClick={() => setMode('online')}>Online players</button></div>
    {mode === 'computer' ? <ComputerGame setProgress={props.setProgress}/> : <OnlineGame setProgress={props.setProgress}/>}
  </section>;
}
