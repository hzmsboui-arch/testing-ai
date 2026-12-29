import type { Progress } from './storage';
export type ProgressProps = { progress: Progress; setProgress: (value: Progress | ((old: Progress) => Progress)) => void };
export function query(name: string) { return new URLSearchParams(location.hash.split('?')[1] ?? '').get(name); }
export function PageTitle({ kicker, title, description }: { kicker: string; title: string; description: string }) {
  return <div className="page-title"><div className="eyebrow section-kicker">{kicker}</div><h1>{title}</h1><p>{description}</p></div>;
}
