import { useEffect, useMemo, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { puzzles } from '../../shared/puzzles';
import { dailyIndex, puzzleStart, updateRating, type Puzzle } from '../../shared/puzzleLogic';
import { playUci } from '../../shared/chess';
import { Board } from '../components/Board';
import { PageTitle, query, type ProgressProps } from '../pageTypes';

type Mode = 'daily'|'mixed'|'timed'|'streak'|'retry';
const modes: [Mode,string][] = [['daily','Daily'],['mixed','Mixed'],['timed','Timed'],['streak','Streak'],['retry','Retry mistakes']];
function PuzzleBoard({ puzzle, finish, next, locked }: { puzzle: Puzzle; finish: (ok: boolean) => void; next: () => void; locked: boolean }) {
  const first = puzzle.startAtSolution ? 0 : 1;
  const [cursor, setCursor] = useState(first);
  const [result, setResult] = useState<'solved'|'missed'|null>(null);
  const [hint, setHint] = useState(false);
  const game = useMemo(() => { const g = puzzleStart(puzzle); for (const m of puzzle.moves.slice(first,cursor)) playUci(g,m); return g; }, [puzzle,cursor,first]);
  function attempt(from: Square, to: Square, promotion?: PieceSymbol) {
    if (result || locked) return false;
    const copy = new Chess(game.fen());
    try {
      const move = copy.move({ from, to, promotion });
      const uci = move.from + move.to + (move.promotion ?? '');
      if (uci !== puzzle.moves[cursor] && !copy.isCheckmate()) {
        setResult('missed'); finish(false); return false;
      }
      const end = copy.isCheckmate() ? puzzle.moves.length : Math.min(cursor + 2, puzzle.moves.length);
      setCursor(end);
      if (end >= puzzle.moves.length) { setResult('solved'); finish(true); }
      return true;
    } catch { return false; }
  }
  const side = game.turn() === 'w' ? 'White' : 'Black';
  return <div className="layout-two"><div className="panel board-panel"><Board fen={game.fen()} orientation={puzzleStart(puzzle).turn() === 'w' ? 'white' : 'black'} onMove={attempt} disabled={!!result || locked}/></div>
    <div className="panel"><span className="tag">{puzzle.startAtSolution ? 'Personal puzzle · unrated' : `Rating ${puzzle.rating}`}</span><h2 style={{marginTop:12}}>{result === 'solved' ? 'Puzzle solved' : result === 'missed' ? 'Review the solution' : `${side} to move`}</h2>
      <p>{result === 'solved' ? 'You found the complete line.' : result === 'missed' ? 'That move differs from the puzzle solution.' : 'Find the best continuation. Your opponent’s replies are played automatically.'}</p>
      {hint && !result && <div className="notice">Look at the piece on {puzzle.moves[cursor]?.slice(0,2)}.</div>}
      {result === 'missed' && <div className="notice">Solution from the start · {puzzle.moves.slice(first).join(' ')}</div>}
      <div className="button-row" style={{marginTop:16}}>{!result && <button className="button" onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Show hint'}</button>}
      {result && <button className="button primary" onClick={next}>Next puzzle</button>}</div>
      <p className="muted" style={{marginTop:16}}>Puzzle {puzzle.id} · {puzzle.startAtSolution ? 'From your analysis' : 'Lichess CC0'}</p>
    </div></div>;
}
export function PuzzlesPage({ progress, setProgress }: ProgressProps) {
  const [mode, setMode] = useState<Mode>(() => modes.find(([m]) => m === query('mode'))?.[0] ?? 'daily');
  const [theme, setTheme] = useState(''); const [opening, setOpening] = useState('');
  const [rating, setRating] = useState('all'); const [index, setIndex] = useState(0); const [round, setRound] = useState(0);
  const [retryIds, setRetryIds] = useState(progress.mistakes ?? []);
  const [score, setScore] = useState(0); const [ended, setEnded] = useState(false);
  const [deadline, setDeadline] = useState(() => Date.now() + 180000); const [seconds, setSeconds] = useState(180);
  const themes = useMemo(() => [...new Set(puzzles.flatMap(p => p.themes))].sort(), []);
  const openings = useMemo(() => [...new Set(puzzles.flatMap(p => p.openings[0] ? [p.openings[0]] : []))].sort(), []);
  const queue = useMemo(() => {
    const available = mode === 'retry' ? [...puzzles, ...(progress.customPuzzles ?? [])] : puzzles;
    let list = available.filter(p => (!theme || p.themes.includes(theme)) && (!opening || p.openings.some(o => o === opening || o.startsWith(opening + '_'))) &&
      (rating === 'all' || (rating === 'low' ? p.rating < 1200 : rating === 'mid' ? p.rating >= 1200 && p.rating < 1800 : p.rating >= 1800)));
    if (mode === 'retry') list = list.filter(p => retryIds.includes(p.id));
    if (mode === 'daily') { const daily = puzzles[dailyIndex(new Date().toISOString().slice(0,10), puzzles.length)]; return daily ? [daily] : []; }
    return list;
  }, [theme,opening,rating,mode,retryIds,progress.customPuzzles]);
  const puzzle = queue.length ? queue[index % queue.length] : undefined;
  useEffect(() => {
    if (mode !== 'timed' || ended) return;
    const timer = window.setInterval(() => { const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); setSeconds(left); if (!left) setEnded(true); }, 250);
    return () => clearInterval(timer);
  }, [mode,ended,deadline]);
  function reset() { setIndex(0); setRound(r => r + 1); setScore(0); setEnded(false); setSeconds(180); setDeadline(Date.now() + 180000); }
  function changeMode(m: Mode) { setMode(m); setRetryIds(progress.mistakes ?? []); reset(); }
  function finish(ok: boolean) {
    if (!puzzle) return;
    setScore(s => ok ? s + 1 : s);
    if (!ok && mode === 'streak') setEnded(true);
    setProgress(p => ({ ...p, attempts: p.attempts + 1, puzzleRating: puzzle.startAtSolution ? p.puzzleRating : updateRating(p.puzzleRating,puzzle.rating,ok),
      solved: ok ? [...new Set([...p.solved,puzzle.id])] : p.solved,
      mistakes: ok ? (p.mistakes ?? []).filter(id => id !== puzzle.id) : [...new Set([...(p.mistakes ?? []),puzzle.id])],
    }));
  }
  return <section className="page"><PageTitle kicker="TACTICS STUDIO" title="Puzzle training" description="Practice real positions from the Lichess open puzzle database."/>
    <div className="panel"><div className="menu-select">{modes.map(([m,label]) => <button key={m} className={'button small ' + (mode === m ? 'selected' : '')} onClick={() => changeMode(m)}>{label}</button>)}</div>
      {mode !== 'daily' && <div className="form-row"><label>Theme<select value={theme} onChange={e => { setTheme(e.target.value); reset(); }}><option value="">All themes</option>{themes.map(t => <option key={t}>{t}</option>)}</select></label>
      <label>Opening<select value={opening} onChange={e => { setOpening(e.target.value); reset(); }}><option value="">All openings</option>{openings.map(t => <option key={t} value={t}>{t.replaceAll('_',' ')}</option>)}</select></label>
      <label>Rating<select value={rating} onChange={e => { setRating(e.target.value); reset(); }}><option value="all">All ratings</option><option value="low">Under 1200</option><option value="mid">1200–1799</option><option value="high">1800+</option></select></label></div>}
      <div className="button-row"><span className="tag">Your rating {progress.puzzleRating}</span><span className="tag">{queue.length} positions</span>
      {mode === 'timed' && <span className="tag">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</span>}
      {(mode === 'timed' || mode === 'streak') && <span className="tag">Solved {score}</span>}</div>
    </div>
    {ended ? <div className="panel"><h2>Session complete</h2><p>You solved {score} puzzles.</p><button className="button primary" onClick={reset}>Start again</button></div> : puzzle ?
      <PuzzleBoard key={puzzle.id + ':' + round} puzzle={puzzle} finish={finish} locked={ended} next={() => { if (mode === 'daily') changeMode('mixed'); else { setIndex(i => i + 1); setRound(r => r + 1); } }}/>
      : <div className="panel"><h2>No matching puzzles</h2><p>{mode === 'retry' ? 'Your recorded mistakes will appear here.' : 'Try a different filter.'}</p><button className="button" onClick={() => { setTheme(''); setOpening(''); setRating('all'); changeMode('mixed'); }}>Browse all puzzles</button></div>}
  </section>;
}
