import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { lessons } from '../../shared/lessons';
import { explain, type CoachStyle } from '../../shared/coach';
import type { Evaluation } from '../../shared/analysis';
import { Board } from '../components/Board';
import { Icon } from '../components/Icon';
import { Engine } from '../engine';
import { PageTitle, query } from '../pageTypes';
const categories = ['All','Openings','Tactics','Endgames','Tricks'];
export function LearnPage() {
  const [category,setCategory] = useState(() => categories.includes(query('category') ?? '') ? query('category')! : 'All'); const [id,setId] = useState<string|null>(null); const [step,setStep] = useState(0);
  const lesson = lessons.find(l => l.id === id);
  const fen = useMemo(() => { const game = new Chess(lesson?.fen); for (const m of lesson?.moves.slice(0,step) ?? []) game.move(m); return game.fen(); },[lesson,step]);
  return <section className="page"><PageTitle kicker="LESSON LIBRARY" title="Learn chess" description="Short, playable lessons on the patterns that shape a game."/>
    {lesson ? <div className="layout-two"><div className="panel board-panel"><Board fen={fen} disabled/><div className="button-row" style={{marginTop:12}}><button className="button small" disabled={!step} onClick={() => setStep(step-1)}>Previous</button><button className="button primary small" disabled={step >= lesson.moves.length} onClick={() => setStep(step+1)}>Next move</button></div></div>
      <div className="panel"><button className="button small" onClick={() => setId(null)}>All lessons</button><h2 style={{marginTop:14}}>{lesson.title}</h2><p>{lesson.summary}</p><div className="move-list">{lesson.moves.map((m,i) => <button key={i} className={i < step ? 'current' : ''} onClick={() => setStep(i+1)}>{m}</button>)}</div><p className="muted">Move {step} of {lesson.moves.length}</p></div></div> : <>
      <div className="menu-select">{categories.map(c => <button key={c} className={'button small ' + (category === c ? 'selected' : '')} onClick={() => setCategory(c)}>{c}</button>)}</div>
      <div className="lesson-grid">{lessons.filter(l => category === 'All' || l.category === category).map(l => <article className="lesson-card" key={l.id}><span className="tag">{l.category}</span><h3 style={{marginTop:10}}>{l.title}</h3><p>{l.summary}</p><button className="card-link" onClick={() => { setId(l.id); setStep(0); }}>Open lesson <Icon name="arrow" size={16}/></button></article>)}</div></>}
  </section>;
}
const coaches: {name:string; style:CoachStyle; title:string; color:string; symbol:string}[] = [
  {name:'Mara',style:'beginner',title:'Beginner guide',color:'sage',symbol:'♙'},
  {name:'Rook',style:'attacking',title:'Attacking coach',color:'peach',symbol:'♖'},
  {name:'Vale',style:'positional',title:'Positional coach',color:'lavender',symbol:'♗'},
  {name:'Ash',style:'endgame',title:'Endgame coach',color:'sage',symbol:'♔'},
];
export function CoachesPage() {
  const [style,setStyle] = useState<CoachStyle>('beginner');
  const [fen,setFen] = useState(() => { const saved = sessionStorage.getItem('gambitlab:coach-fen'); sessionStorage.removeItem('gambitlab:coach-fen'); return saved ?? new Chess().fen(); });
  const [draft,setDraft] = useState(fen); const [evaluation,setEvaluation] = useState<Evaluation|null>(null);
  const [status,setStatus] = useState(''); const [busy,setBusy] = useState(false); const engine = useRef<Engine|null>(null);
  useEffect(() => () => { engine.current?.close(); engine.current = null; },[]);
  async function analyze() {
    if (busy) return;
    const e = new Engine(); engine.current = e; setBusy(true); setStatus('Analyzing with Stockfish…');
    try { const g = new Chess(fen); if (g.isGameOver()) { setStatus('This position is already over.'); return; }
      const result = await e.evaluate(fen); if (engine.current === e) { setEvaluation(result); setStatus(''); }
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Analysis failed.'); }
    finally { if (engine.current === e) { e.close(); engine.current = null; setBusy(false); } }
  }
  function loadFen() { try { const g = new Chess(draft.trim()); setFen(g.fen()); setEvaluation(null); setStatus(''); } catch { setStatus('Enter a valid FEN position.'); } }
  const explanation = evaluation ? explain(fen,evaluation,style) : null;
  return <section className="page"><PageTitle kicker="COACH STUDIO" title="Meet your coaches" description="Four perspectives, grounded in the same Stockfish analysis."/>
    <div className="lesson-grid coach-grid">{coaches.map(c => <button key={c.style} className={'lesson-card coach-card ' + (style === c.style ? 'chosen' : '')} onClick={() => setStyle(c.style)} aria-pressed={style === c.style}>
      <span className={'coach-avatar ' + c.color}>{c.symbol}</span><strong>{c.name}</strong><span className="muted">{c.title}</span></button>)}</div>
    <div className="layout-two" style={{marginTop:18}}><div className="panel board-panel"><Board fen={fen} disabled={busy} onMove={(from,to,promotion) => { try { const g = new Chess(fen); g.move({from,to,promotion}); setFen(g.fen()); setDraft(g.fen()); setEvaluation(null); setStatus(''); return true; } catch { return false; } }}/>
      <details style={{marginTop:12}}><summary>Load a FEN position</summary><label>FEN<input value={draft} onChange={e => setDraft(e.target.value)}/></label><button className="button small" disabled={busy} onClick={loadFen}>Load position</button></details></div>
      <div className="panel"><h2>{coaches.find(c => c.style === style)?.name}’s coaching</h2><p>Choose a position or move a piece, then request an explanation.</p>
      <button className="button primary" style={{marginTop:14}} disabled={busy} onClick={analyze}>{busy ? 'Analyzing…' : 'Explain this position'}</button>
      {status && <p className="notice" role="status">{status}</p>}{explanation && <div className="notice"><p>{explanation.text}</p><a className="text-link" href={'#/learn?category=' + explanation.study}>Study {explanation.study} <Icon name="arrow" size={16}/></a></div>}</div></div>
  </section>;
}
export function CreditsPage() {
  const [licenses,setLicenses] = useState<{name:string;version:string;license:string;file:string}[]>([]);
  useEffect(() => { void fetch(import.meta.env.BASE_URL + 'licenses/index.json').then(r => r.ok ? r.json() : []).then(setLicenses).catch(() => {}); },[]);
  return <section className="page"><PageTitle kicker="PROJECT INFORMATION" title="Credits & licenses" description="GambitLab uses freely available chess data and open-source software."/>
    <div className="panel"><h2>Chess data</h2><p>Puzzles are from the <a className="text-link" href="https://database.lichess.org/#puzzles">Lichess open database</a>, released under CC0. The included development sample contains 1,200 puzzles.</p></div>
    <div className="panel"><h2>Engine</h2><p><a className="text-link" href="https://stockfishchess.org/">Stockfish</a> and <a className="text-link" href="https://github.com/nmrugg/stockfish.js">Stockfish.js</a> are distributed under GPL-3.0. The engine license is included with the engine assets.</p><div className="button-row"><a className="text-link" href={import.meta.env.BASE_URL + 'engine/Copying.txt'}>Read GPL license</a><a className="text-link" href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2">Source for version 19.0.2</a></div></div>
    <div className="panel"><h2>Software</h2><ul className="plain-list"><li><a className="text-link" href="https://github.com/jhlywa/chess.js">chess.js</a> · BSD-2-Clause</li><li><a className="text-link" href="https://github.com/Clariity/react-chessboard">react-chessboard</a> · MIT</li><li><a className="text-link" href="https://react.dev/">React</a>, <a className="text-link" href="https://vite.dev/">Vite</a>, <a className="text-link" href="https://socket.io/">Socket.IO</a> · MIT</li><li><a className="text-link" href="https://node-postgres.com/">node-postgres</a> · MIT</li></ul></div>
    <div className="panel"><h2>Game imports</h2><p>Chess.com games are requested from the <a className="text-link" href="https://www.chess.com/news/view/published-data-api">official public API</a>. GambitLab is an independent project.</p></div>
    <div className="panel"><details><summary>Installed package license notices</summary>{licenses.length ? <ul className="plain-list">{licenses.map(l => <li key={l.name + l.version}><a className="text-link" href={import.meta.env.BASE_URL + 'licenses/' + encodeURIComponent(l.file)}>{l.name} {l.version}</a> · {l.license}</li>)}</ul> : <p className="muted">License notices are generated when the app starts or builds.</p>}</details></div>
  </section>;
}
