export type Evaluation = { cp: number; best: string; pv: string[]; depth: number; secondCp?: number; secondBest?: string };
export type Label = 'Brilliant'|'Great'|'Best'|'Good'|'Inaccuracy'|'Mistake'|'Blunder';
export function scoreValue(kind: string, value: number): number {
  return kind === 'mate' ? Math.sign(value || 1) * (10000 - Math.min(99, Math.abs(value)) * 10) : value;
}
export function classifyMove(before: Evaluation, afterFromMover: number, played: string, sacrifice: boolean): { label: Label; loss: number; accuracy: number } {
  const loss = Math.max(0, Math.round(before.cp - afterFromMover));
  let label: Label;
  if (played === before.best && sacrifice && before.depth >= 10 && afterFromMover >= -50 && loss <= 30) label = 'Brilliant';
  else if (played === before.best && before.depth >= 10 && before.secondCp !== undefined && before.cp - before.secondCp >= 150) label = 'Great';
  else if (played === before.best) label = 'Best';
  else if (loss < 50) label = 'Good';
  else if (loss < 100) label = 'Inaccuracy';
  else if (loss < 250) label = 'Mistake';
  else label = 'Blunder';
  return { label, loss, accuracy: Math.round(100 * Math.exp(-loss / 300)) };
}
export function formatEval(cp: number): string {
  if (Math.abs(cp) >= 9000) return (cp < 0 ? '−' : '+') + 'M';
  return (cp > 0 ? '+' : '') + (cp / 100).toFixed(2);
}
