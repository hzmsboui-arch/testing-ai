import { useEffect, useMemo, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { gambits } from '../../shared/gambits';
import { fromLine } from '../../shared/chess';
import evaluations from '../../shared/gambit-evaluations.json';
import { Board } from '../components/Board';
import { Icon } from '../components/Icon';
import { PageTitle, query, type ProgressProps } from '../pageTypes';

export function TrainerPage({ progress, setProgress }: ProgressProps) {
  const [id, setId] = useState(() => gambits.find(g => g.id === query('id'))?.id ?? 'kings');
  const [mode, setMode] = useState<'study'|'practice'>('study');
  const [variation, setVariation] = useState<'line'|'decline'>('line');
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('');
  const g = gambits.find(item => item.id === id)!;
  const line = g[variation];
  const game = useMemo(() => fromLine(line.slice(0, step)), [line, step]);
  const record = progress.gambits[id];
  const expected = step < line.length && game.turn() === g.side;
  useEffect(() => {
    if (mode !== 'practice' || step >= line.length || expected) return;
    const timer = window.setTimeout(() => setStep(s => s + 1), 500);
    return () => clearTimeout(timer);
  }, [mode, step, line.length, expected]);
  function select(next: string) { setId(next); setStep(0); setMode('study'); setVariation('line'); setMessage(''); }
  function start() {
    setVariation('line'); setMode('practice'); setMessage('');
    setStep(record && record.step < g.line.length ? record.step : 0);
  }
  function attempt(from: Square, to: Square, promotion?: PieceSymbol) {
    if (!expected) return false;
    const copy = new Chess(game.fen());
    try {
      const played = copy.move({ from, to, promotion });
      if (played.san !== line[step]) {
        setMessage('That move is legal, but it differs from this line. Try again.');
        setProgress(p => ({ ...p, gambits: { ...p.gambits, [id]: { step, misses: (p.gambits[id]?.misses ?? 0) + 1, last: Date.now() } } }));
        return false;
      }
      setStep(step + 1); setMessage(step + 1 === line.length ? 'Line complete. Well played.' : 'Correct move.');
      const done = line.slice(step+1).every((_,i) => ((step+1+i)%2 === 0 ? 'w' : 'b') !== g.side);
      if (done) setMessage('Line complete. Well played.');
      setProgress(p => ({ ...p, gambits: { ...p.gambits, [id]: { step: done ? line.length : step + 1,
        misses: Math.max(0,(p.gambits[id]?.misses ?? 0) - (done ? 1 : 0)), last: Date.now() } } }));
      return true;
    } catch { return false; }
  }
  const next = [...gambits].sort((a,b) => (progress.gambits[b.id]?.misses ?? 0) - (progress.gambits[a.id]?.misses ?? 0))[0];
  const evaluation = (evaluations as Record<string, Record<string, { scoreFromSideToMove: string; sideToMove: string; depth: number }>>)[id]?.[variation];
  return <section className="page"><PageTitle kicker="OPENING PRACTICE" title="Gambit trainer" description="Study the ideas, explore the alternatives, and recall the moves against a scripted opponent."/>
    <div className="panel"><div className="form-row"><label>Choose a gambit<select value={id} onChange={e => select(e.target.value)}>{gambits.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      {next && (progress.gambits[next.id]?.misses ?? 0) > 0 && <button className="button" onClick={() => select(next.id)}>Review missed lines</button>}</div>
      <div className="menu-select"><button className={'button small ' + (mode === 'study' ? 'selected' : '')} onClick={() => { setMode('study'); setStep(0); setMessage(''); }}>Study line</button>
      <button className={'button small ' + (mode === 'practice' ? 'selected' : '')} onClick={start}>Practice moves</button></div></div>
    <div className="layout-two"><div className="panel board-panel"><Board fen={game.fen()} orientation={g.side === 'w' ? 'white' : 'black'} disabled={mode !== 'practice' || !expected} onMove={attempt}/>
      {mode === 'study' && <div className="button-row" style={{marginTop:12}}><button className="button small" disabled={step === 0} onClick={() => setStep(0)}>Start</button><button className="button small" disabled={!step} onClick={() => setStep(step - 1)}>Previous</button><button className="button small" disabled={step === line.length} onClick={() => setStep(step + 1)}>Next move</button><button className="button small" onClick={() => setStep(line.length)}>End</button></div>}
      <p className="muted" style={{marginTop:10}} aria-live="polite">{mode === 'practice' ? (step === line.length ? 'Practice complete' : expected ? 'Your turn · play the next move' : 'Opponent is moving…') : `Move ${step} of ${line.length}`}</p>
      {message && <div className="notice" role="status">{message}</div>}
      {mode === 'practice' && <div className="button-row"><button className="button small" onClick={() => setMessage(expected ? `Hint: ${line[step]}` : 'Wait for the opponent’s move.')}>Show hint</button><button className="button small" onClick={() => { setStep(0); setMessage(''); }}>Restart line</button></div>}
      {mode === 'practice' && step === line.length && <button className="button primary small" style={{marginTop:10}} onClick={() => {
        const choices = gambits.filter(item => item.id !== id).sort((a,b) => (progress.gambits[b.id]?.misses ?? 0) - (progress.gambits[a.id]?.misses ?? 0));
        select(choices[0].id);
      }}>Next recommended line</button>}
    </div><div><div className="panel"><span className="tag">Play as {g.side === 'w' ? 'White' : 'Black'}</span><h2 style={{marginTop:10}}>{g.name}</h2><p>{g.idea}</p>
      {mode === 'study' && <div className="menu-select" style={{marginTop:14}}>{(['line','decline'] as const).map(v => <button key={v} className={'button small ' + (variation === v ? 'selected' : '')} onClick={() => { setVariation(v); setStep(0); }}>{v === 'line' ? 'Main line' : 'Alternative'}</button>)}</div>}
      <div className="move-list">{line.map((m,i) => <button key={i} className={i < step ? 'current' : ''} disabled={mode === 'practice'} onClick={() => setStep(i + 1)}>{i % 2 === 0 ? `${Math.floor(i/2)+1}. ` : ''}{m}</button>)}</div>
      {mode === 'study' && step === line.length && evaluation && <p className="muted">Stockfish depth {evaluation.depth}: {evaluation.scoreFromSideToMove} from the side to move ({evaluation.sideToMove === 'w' ? 'White' : 'Black'}).</p>}
    </div><div className="panel"><h3>Common tactical idea</h3><p>{g.trap}</p><h3 className="section-subtitle">How to respond</h3><p>{g.defense}</p></div>
    <button className="button primary" onClick={start}>Practice this gambit <Icon name="arrow" size={17}/></button></div></div>
  </section>;
}
