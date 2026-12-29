import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { classifyMove, formatEval, type Evaluation } from '../../shared/analysis';
import { Board } from '../components/Board';
import { Engine } from '../engine';
import { PageTitle, type ProgressProps } from '../pageTypes';

type RemoteGame = { pgn: string; white: { username: string }; black: { username: string }; end_time: number };
const values: Record<string,number> = { p:1,n:3,b:3,r:5,q:9,k:100 };
function load(pgn: string): Chess { const game = new Chess(); if (pgn.trim()) game.loadPgn(pgn); return game; }
function uci(m: Move) { return m.from + m.to + (m.promotion ?? ''); }
function isSacrifice(fen: string, next: Evaluation | undefined, move: Move) {
  if (!next || values[move.piece] < 3) return false;
  try { const g = new Chess(fen); const reply = g.move({ from: next.best.slice(0,2) as Square, to: next.best.slice(2,4) as Square, promotion: next.best[4] as PieceSymbol });
    return reply.to === move.to && !!reply.captured && values[reply.piece] < values[reply.captured];
  } catch { return false; }
}
export function AnalyzerPage({ setProgress }: ProgressProps) {
  const [pgn, setPgn] = useState(() => { const saved = sessionStorage.getItem('gambitlab:analysis'); sessionStorage.removeItem('gambitlab:analysis'); return saved ?? ''; });
  const [draft, setDraft] = useState(''); const [ply, setPly] = useState(0);
  const [evals, setEvals] = useState<(Evaluation | null)[]>([]);
  const [busy, setBusy] = useState(false); const [status, setStatus] = useState('');
  const [username, setUsername] = useState(''); const [remote, setRemote] = useState<RemoteGame[]>([]); const [importing, setImporting] = useState(false);
  const engine = useRef<Engine | null>(null);
  const game = useMemo(() => load(pgn), [pgn]);
  const moves = useMemo(() => game.history({verbose:true}), [game]);
  const positions = useMemo(() => moves.length ? [moves[0].before, ...moves.map(m => m.after)] : [game.fen()], [moves,game]);
  const fen = positions[ply] ?? positions[0]; const current = evals[ply];
  const currentGame = useMemo(() => new Chess(fen), [fen]);
  const labels = moves.map((m,i) => {
    const before = evals[i], after = evals[i+1];
    if (!before || !after) return null;
    return classifyMove(before,-after.cp,uci(m),isSacrifice(m.after,after,m));
  });
  const rated = labels.filter((l): l is NonNullable<typeof l> => !!l);
  const accuracy = rated.length ? Math.round(rated.reduce((sum,l) => sum+l.accuracy,0)/rated.length) : null;
  useEffect(() => () => { engine.current?.close(); engine.current = null; }, []);
  function stop() { engine.current?.close(); engine.current = null; setBusy(false); setStatus('Analysis stopped.'); }
  function replace(next: string) {
    try { const parsed = load(next); stop(); setPgn(next); setPly(parsed.history().length); setEvals([]); setStatus(''); }
    catch { setStatus('Could not read that PGN. Check the move notation and try again.'); }
  }
  async function analyze(all: boolean) {
    if (busy) return;
    setBusy(true); setStatus('Starting Stockfish…');
    const active = new Engine(); engine.current = active;
    const indices = all ? positions.map((_,i) => i) : [ply];
    const results = [...evals];
    try {
      for (const i of indices) {
        if (engine.current !== active) return;
        setStatus(`Analyzing position ${i + 1} of ${positions.length}…`);
        const position = new Chess(positions[i]);
        if (position.isGameOver()) results[i] = { cp: position.isCheckmate() ? -10000 : 0, best: '', pv: [], depth: 12 };
        else results[i] = await active.evaluate(positions[i]);
        setEvals([...results]);
      }
      setStatus('Analysis complete.');
    } catch (e) { if (engine.current === active) setStatus(e instanceof Error ? e.message : 'Analysis failed.'); }
    finally { if (engine.current === active) { active.close(); engine.current = null; setBusy(false); } }
  }
  function move(from: Square, to: Square, promotion?: PieceSymbol) {
    if (busy) return false;
    try {
      const branch = new Chess(moves[0]?.before ?? positions[0]);
      for (const m of moves.slice(0,ply)) branch.move(m.san);
      branch.move({from,to,promotion});
      setPgn(branch.pgn()); setPly(ply + 1); setEvals([]); setStatus(''); return true;
    } catch { return false; }
  }
  async function importGames() {
    if (!username.trim()) return;
    setImporting(true); setRemote([]); setStatus('Loading Chess.com archives…');
    try {
      const base = 'https://api.chess.com/pub/player/' + encodeURIComponent(username.trim().toLowerCase()) + '/games';
      const archiveResponse = await fetch(base + '/archives');
      if (!archiveResponse.ok) throw new Error('Player or archives unavailable.');
      const archives = (await archiveResponse.json() as { archives: string[] }).archives;
      const found: RemoteGame[] = [];
      for (const url of archives.slice(-3).reverse()) {
        const response = await fetch(url); if (!response.ok) throw new Error('Could not load games.');
        const data = await response.json() as { games: RemoteGame[] };
        found.push(...data.games.filter(g => !!g.pgn).reverse()); if (found.length >= 20) break;
      }
      setRemote(found.slice(0,20)); setStatus(found.length ? 'Choose a game to analyze.' : 'No recent games found.');
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Chess.com import failed.'); }
    finally { setImporting(false); }
  }
  function savePuzzle(i: number) {
    const before = evals[i]; if (!before?.best) return;
    const id = `analysis-${Date.now()}-${i}`;
    const puzzle = { id, fen: positions[i], moves: before.pv.slice(0, Math.min(5,before.pv.length)), rating: 1200, themes: ['myMistake'], openings: [], startAtSolution: true };
    if (puzzle.moves.length % 2 === 0) puzzle.moves.pop();
    setProgress(p => ({ ...p, customPuzzles: [...(p.customPuzzles ?? []),puzzle], mistakes: [...(p.mistakes ?? []),id] }));
    setStatus('Saved to Puzzles → Retry mistakes.');
  }
  const whiteCp = current ? current.cp * (currentGame.turn() === 'w' ? 1 : -1) : 0;
  let bestSan = '';
  if (current?.best) { try { bestSan = new Chess(fen).move({ from: current.best.slice(0,2) as Square, to: current.best.slice(2,4) as Square, promotion: current.best[4] as PieceSymbol }).san; } catch { /* No move in terminal positions. */ } }
  let secondSan = '';
  if (current?.secondBest) { const m = current.secondBest; try { secondSan = new Chess(fen).move({from:m.slice(0,2) as Square,to:m.slice(2,4) as Square,promotion:m[4] as PieceSymbol}).san; } catch { /* No second move. */ } }
  return <section className="page"><PageTitle kicker="GAME REVIEW" title="Game analyzer" description="Review a PGN, import a public Chess.com game, or explore a position on the board."/>
    <div className="panel"><div className="form-row"><label>Chess.com username<input value={username} onChange={e => setUsername(e.target.value)} placeholder="Enter username"/></label><button className="button" disabled={importing || busy || !username.trim()} onClick={importGames}>{importing ? 'Loading…' : 'Import recent games'}</button></div>
      {remote.length > 0 && <label>Recent public games<select defaultValue="" disabled={busy} onChange={e => { if (e.target.value) replace(remote[Number(e.target.value)].pgn); }}><option value="">Choose a game</option>{remote.map((g,i) => <option key={i} value={i}>{g.white.username} vs {g.black.username} · {new Date(g.end_time*1000).toLocaleDateString()}</option>)}</select></label>}
      <details><summary>Paste a PGN</summary><label style={{marginTop:10}}>PGN text<textarea rows={4} value={draft} onChange={e => setDraft(e.target.value)} placeholder="1. e4 e5 2. Nf3 Nc6"/></label><button className="button" disabled={busy || !draft.trim()} onClick={() => replace(draft)}>Load PGN</button></details>
    </div>
    <div className="layout-two"><div className="panel board-panel"><div className="board-eval"><div className="eval-bar" aria-label={`Evaluation ${current ? formatEval(whiteCp) : 'unavailable'}`}><div className="eval-white" style={{height: `${Math.max(2,Math.min(98,50+45*Math.tanh(whiteCp/350)))}%`}}/></div>
      <Board fen={fen} onMove={move} disabled={busy}/></div><div className="button-row" style={{marginTop:12}}>
      <button className="button small" disabled={!ply} onClick={() => setPly(0)}>Start</button><button className="button small" disabled={!ply} onClick={() => setPly(ply-1)}>Previous</button>
      <button className="button small" disabled={ply >= moves.length} onClick={() => setPly(ply+1)}>Next</button><button className="button small" disabled={ply >= moves.length} onClick={() => setPly(moves.length)}>End</button>
      <button className="button small" disabled={busy} onClick={() => replace('')}>New board</button></div></div>
      <div><div className="panel"><h2>Engine review</h2><div className="button-row"><button className="button primary" disabled={busy} onClick={() => analyze(true)}>Analyze game</button><button className="button" disabled={busy} onClick={() => analyze(false)}>Analyze position</button>{busy && <button className="button" onClick={stop}>Stop</button>}</div>
      {status && <div className="notice" role="status">{status}</div>}
      <div className="stat-grid" style={{gridTemplateColumns:'repeat(2,1fr)'}}><div><strong>{current ? formatEval(whiteCp) : '—'}</strong><span>White evaluation</span></div><div><strong>{accuracy === null ? '—' : accuracy + '%'}</strong><span>Mean move accuracy</span></div></div>
      {bestSan && <p style={{marginTop:12}}>Engine’s best move <strong>{bestSan}</strong> · depth {current?.depth}</p>}</div>
      {secondSan && <p className="muted">Second choice {secondSan}</p>}
      <button className="button" onClick={() => { sessionStorage.setItem('gambitlab:coach-fen',fen); location.hash = '/coaches'; }}>Ask a coach about this position</button>
      <div className="panel"><h2>Move list</h2>{moves.length ? <div className="move-list">{moves.map((m,i) => <button key={i} className={ply === i+1 ? 'current' : ''} onClick={() => setPly(i+1)} title={labels[i]?.label}>{i%2 === 0 ? `${Math.floor(i/2)+1}. ` : ''}{m.san}{labels[i] ? ` · ${labels[i]?.label}` : ''}</button>)}</div> : <p className="muted">Move a piece to explore a variation, or load a game.</p>}
      {ply > 0 && labels[ply-1] && ['Inaccuracy','Mistake','Blunder'].includes(labels[ply-1]!.label) && <button className="button" onClick={() => savePuzzle(ply-1)}>Turn this mistake into a puzzle</button>}</div></div>
    </div><details className="panel"><summary>How move labels are calculated</summary><p>At depth 12, loss is the difference between the engine’s best evaluation before the move and the evaluation after it, from the mover’s perspective. Best matches the engine’s first choice. Great is a best move with a second-choice gap of at least 150 centipawns. Brilliant is a best move whose moved piece is captured by a lower-value piece in the engine’s reply, with at most 30 centipawns lost and an evaluation of at least −50. Other moves are Good below 50, Inaccuracy below 100, Mistake below 250, and Blunder at 250 or more. These labels are heuristics. Accuracy is 100 × exp(−loss / 300), averaged across reviewed moves.</p></details>
  </section>;
}
