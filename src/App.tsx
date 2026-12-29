import { lazy, Suspense, useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { Board } from './components/Board';
import { BrandMark, Icon } from './components/Icon';
import { initialProgress, useStored } from './storage';
import { gambits } from '../shared/gambits';
import { useOnline } from './online';
import './style.css';
const PlayPage = lazy(() => import('./pages/PlayPage').then(m => ({default:m.PlayPage})));
const TrainerPage = lazy(() => import('./pages/TrainerPage').then(m => ({default:m.TrainerPage})));
const PuzzlesPage = lazy(() => import('./pages/PuzzlesPage').then(m => ({default:m.PuzzlesPage})));
const AnalyzerPage = lazy(() => import('./pages/AnalyzerPage').then(m => ({default:m.AnalyzerPage})));
const LearnPage = lazy(() => import('./pages/LearnPages').then(m => ({default:m.LearnPage})));
const CoachesPage = lazy(() => import('./pages/LearnPages').then(m => ({default:m.CoachesPage})));
const CreditsPage = lazy(() => import('./pages/LearnPages').then(m => ({default:m.CreditsPage})));

const nav = [ ['home','Home'], ['trainer','Gambit trainer'], ['puzzles','Puzzles'], ['play','Play'], ['analyzer','Analyzer'], ['learn','Learn'], ['coaches','Coaches'] ];
const heroGame = new Chess();
for (const move of ['e4','e5','Nf3','Nc6','Bc4']) heroGame.move(move);
function go(page: string) { location.hash = '/' + page; }
function route() { return location.hash.replace(/^#\/?/, '').split('?')[0] || 'home'; }
export default function App() {
  const [page, setPage] = useState(route);
  const [theme, setTheme] = useStored<'light'|'dark'>('theme', 'light');
  const [progress, setProgress] = useStored('progress', initialProgress);
  const [name, setName] = useStored('name', 'Guest learner');
  const online = useOnline();
  const liveMarker = () => { const stamp = Number(localStorage.getItem('gambitlab:live')); return stamp > 0 && Date.now()-stamp < 15000; };
  const [otherLive, setOtherLive] = useState(liveMarker);
  useEffect(() => {
    const sync = () => setOtherLive(liveMarker());
    const timer = window.setInterval(() => {
      if (online.game?.status === 'live') localStorage.setItem('gambitlab:live',String(Date.now()));
      sync();
    },3000);
    window.addEventListener('storage',sync); return () => { window.removeEventListener('storage',sync); clearInterval(timer); };
  }, [online.game?.status]);
  useEffect(() => { if (online.game?.status === 'live' && page !== 'play') go('play'); }, [online.game?.status,page]);
  useEffect(() => { const update = () => { setPage(route()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update); }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const shared = { progress, setProgress };
  return <>
    <header className="site-header"><div className="header-inner">
      <a className="brand" href="#/home" aria-label="GambitLab home"><BrandMark/><span>Gambit<span className="brand-lab">Lab</span></span></a>
      <nav className="main-nav" aria-label="Main navigation">{nav.map(([id, label]) => <a key={id} className={page === id ? 'active' : ''} href={'#/' + id} aria-current={page === id ? 'page' : undefined}>{label}</a>)}</nav>
      <div className="header-actions"><button className="icon-button theme-toggle" aria-label={'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' mode'} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}><Icon name={theme === 'light' ? 'moon' : 'sun'} size={19}/></button>
      <a className={'profile-link ' + (page === 'profile' ? 'active' : '')} href="#/profile" aria-label="Profile"><span className="avatar"><Icon name="user" size={17}/></span><span>Profile</span></a></div>
    </div></header>
    <main className="main-content">
      {otherLive && !online.game && <div className="notice">An online game is active in another tab. Return to that tab to finish it.</div>}
      {!(otherLive && !online.game) && <Suspense fallback={<p className="notice" role="status">Loading GambitLab…</p>}>
      {page === 'home' && <>
        <section className="hero">
          <div className="hero-pattern" aria-hidden="true"/>
          <div className="hero-copy"><div className="eyebrow hero-eyebrow"><span className="eyebrow-dot"/> CHESS TRAINING STUDIO</div>
            <h1>A better game<br/>starts here<span className="hero-period">.</span></h1>
            <p>Explore gambits, sharpen your tactics, and play your way to a stronger game.</p>
            <div className="button-row hero-buttons"><button className="button primary" onClick={() => go('trainer')}>Explore gambits <Icon name="arrow" size={18}/></button><button className="button hero-secondary" onClick={() => go('play')}><Icon name="play" size={18}/> Play a game</button></div>
            <div className="hero-note"><span className="note-line"/> Free to learn. Free to play.</div>
          </div>
          <div className="hero-art" aria-label="Italian opening position"><div className="hero-board"><Board fen={heroGame.fen()} disabled lastMove={['f1','c4']} id="hero-board"/></div></div>
        </section>
        <section className="workspace-section"><div className="section-heading"><div><div className="eyebrow section-kicker">YOUR DASHBOARD</div><h2>Your workspace</h2></div><a className="text-link" href="#/profile">View profile <Icon name="arrow" size={16}/></a></div>
          <div className="dashboard-grid">
            <article className="dash-card"><div className="card-icon sage"><Icon name="book" size={23}/></div><div className="card-label">TRAINER</div><h3>Continue learning</h3><p>{Object.keys(progress.gambits).length ? 'Pick up your gambit practice where you left off.' : 'Start with the King’s Gambit and learn the ideas behind the moves.'}</p><button className="card-link" onClick={() => { const latest = Object.entries(progress.gambits).sort((a,b) => b[1].last-a[1].last)[0]?.[0]; go('trainer' + (latest ? '?id=' + encodeURIComponent(latest) : '')); }}>Open trainer <Icon name="arrow" size={17}/></button></article>
            <article className="dash-card"><div className="card-icon peach"><Icon name="puzzle" size={23}/></div><div className="card-label">DAILY PRACTICE</div><h3>Daily puzzle</h3><p>Find the best move in today’s tactical position.</p><button className="card-link" onClick={() => go('puzzles?mode=daily')}>Solve puzzle <Icon name="arrow" size={17}/></button></article>
            <article className="dash-card"><div className="card-icon lavender"><Icon name="chart" size={23}/></div><div className="card-label">YOUR STATS</div><h3>My progress</h3><p>{progress.solved.length} puzzles solved · {Object.keys(progress.gambits).length} gambits practiced</p><button className="card-link" onClick={() => go('profile')}>See progress <Icon name="arrow" size={17}/></button></article>
          </div>
        </section>
        <section className="explore-strip"><div><div className="eyebrow section-kicker">EXPLORE THE STUDIO</div><h2>More ways to train</h2></div><div className="strip-links"><a href="#/learn"><Icon name="book"/> Lessons <Icon name="arrow" size={16}/></a><a href="#/coaches"><Icon name="people"/> Coaches <Icon name="arrow" size={16}/></a><a href="#/analyzer"><Icon name="chart"/> Analyzer <Icon name="arrow" size={16}/></a></div></section>
      </>}
      {page === 'trainer' && <TrainerPage {...shared}/>}
      {page === 'puzzles' && <PuzzlesPage {...shared}/>}
      {page === 'play' && <PlayPage {...shared}/>}
      {page === 'analyzer' && <AnalyzerPage {...shared}/>}
      {page === 'learn' && <LearnPage/>}
      {page === 'coaches' && <CoachesPage/>}
      {page === 'credits' && <CreditsPage/>}
      {page === 'profile' && <section className="page"><div className="eyebrow section-kicker">YOUR PROFILE</div><h1>Profile & progress</h1><div className="panel"><h2>Local profile</h2><label>Display name <input value={name} maxLength={30} onChange={e => setName(e.target.value)}/></label><p className="muted">Your guest progress is saved in this browser.</p><div className="stat-grid"><div><strong>{progress.solved.length}</strong><span>Puzzles solved</span></div><div><strong>{progress.puzzleRating}</strong><span>Puzzle rating</span></div><div><strong>{Object.keys(progress.gambits).length}</strong><span>Gambits practiced</span></div><div><strong>{progress.games.length}</strong><span>Games played</span></div></div></div>
        <div className="panel"><h2>Settings</h2><label>Appearance <select value={theme} onChange={e => setTheme(e.target.value as 'light'|'dark')}><option value="light">Light</option><option value="dark">Dark</option></select></label></div>
        <div className="panel"><h2>Game history</h2>{progress.games.length ? progress.games.map((g,i) => <div className="list-row" key={i}><span>{g.result} · {new Date(g.date).toLocaleDateString()}</span><button className="button small" onClick={() => { sessionStorage.setItem('gambitlab:analysis', g.pgn); go('analyzer'); }}>Analyze</button></div>) : <p className="muted">Completed games will appear here.</p>}</div></section>}
      {!['home','trainer','puzzles','play','analyzer','learn','coaches','credits','profile'].includes(page) && <section className="page"><h1>Page not found</h1><a href="#/home">Return home</a></section>}
      </Suspense>}
    </main>
    <footer className="site-footer"><span>GambitLab · Free chess learning</span><a href="#/credits">Credits & licenses</a><span>{gambits.length} gambits · Lichess puzzles</span></footer>
  </>;
}
