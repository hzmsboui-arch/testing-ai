import { useState } from 'react';
import type { Puzzle } from '../shared/puzzleLogic';
export function useStored<T>(key: string, initial: T): [T, (value: T | ((old: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try { const raw = localStorage.getItem('gambitlab:' + key); return raw ? JSON.parse(raw) as T : initial; }
    catch { return initial; }
  });
  function update(next: T | ((old: T) => T)) {
    setValue(old => {
      const result = typeof next === 'function' ? (next as (old: T) => T)(old) : next;
      try { localStorage.setItem('gambitlab:' + key, JSON.stringify(result)); } catch { /* Storage may be unavailable. */ }
      return result;
    });
  }
  return [value, update];
}
export type Progress = { gambits: Record<string, { step: number; misses: number; last: number }>; solved: string[]; mistakes?: string[]; customPuzzles?: Puzzle[]; attempts: number; puzzleRating: number; games: { pgn: string; result: string; date: number }[] };
export const initialProgress: Progress = { gambits: {}, solved: [], mistakes: [], attempts: 0, puzzleRating: 1200, games: [] };
