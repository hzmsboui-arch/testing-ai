import { scoreValue, type Evaluation } from '../shared/analysis';
export class Engine {
  private worker: Worker;
  private listener: ((line: string) => void) | null = null;
  private failure: ((error: Error) => void) | null = null;
  private ready: Promise<void>;
  constructor() {
    this.worker = new Worker(import.meta.env.BASE_URL + 'engine/stockfish-19-lite-single.js');
    this.worker.onmessage = event => { for (const line of String(event.data).split('\n')) this.listener?.(line.trim()); };
    this.worker.onerror = () => this.failure?.(new Error('Stockfish could not start. Check the engine assets.'));
    this.ready = this.init();
  }
  private command(s: string) { this.worker.postMessage(s); }
  private wait(command: string, done: (line: string) => boolean): Promise<void> {
    return new Promise((resolve,reject) => {
      const timer = window.setTimeout(() => { this.listener = null; this.failure = null; reject(new Error('Engine timed out.')); }, 90000);
      this.failure = error => { clearTimeout(timer); reject(error); };
      this.listener = line => { if (done(line)) { clearTimeout(timer); this.listener = null; this.failure = null; resolve(); } };
      this.command(command);
    });
  }
  private async init() { await this.wait('uci', l => l === 'uciok'); await this.wait('isready', l => l === 'readyok'); }
  async evaluate(fen: string, depth = 12): Promise<Evaluation> {
    await this.ready;
    this.command('setoption name MultiPV value 2');
    await this.wait('isready', l => l === 'readyok');
    this.command('position fen ' + fen);
    const lines = new Map<number, { cp: number; pv: string[]; depth: number }>();
    let best = '';
    await this.wait('go depth ' + depth, line => {
      const match = line.match(/^info depth (\d+).*? multipv (\d+) score (cp|mate) (-?\d+).*? pv (.+)$/);
      if (match) {
        const n = Number(match[2]); const d = Number(match[1]);
        if (d >= (lines.get(n)?.depth ?? 0)) lines.set(n, { cp: scoreValue(match[3],Number(match[4])), pv: match[5].split(' '), depth: d });
      }
      if (line.startsWith('bestmove ')) { best = line.split(' ')[1]; return true; }
      return false;
    });
    const first = lines.get(1);
    if (!first || best === '(none)') throw new Error('No legal engine move in this position.');
    return { ...first, best, secondCp: lines.get(2)?.cp, secondBest: lines.get(2)?.pv[0] };
  }
  close() { this.failure?.(new Error('Analysis stopped.')); this.worker.terminate(); }
}
