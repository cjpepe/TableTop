/** All-time best maze times, per size + fog setting, stored on the device. */
import { readJSON, writeJSON } from '../../core/storage';

const KEY = 'maze.records';
const KEEP = 10;

export interface MazeRecord {
  name: string;
  ms: number;
  at: number;
}

type All = Record<string, MazeRecord[]>;

export const recordKey = (size: number, fog: boolean) => `${size}${fog ? '-fog' : ''}`;

const readAll = () => readJSON<All>(KEY, {});

export function getRecords(key: string): MazeRecord[] {
  return readAll()[key] ?? [];
}

/** Adds a time; returns its 1-based rank if it made the top 10, else null. */
export function addRecord(key: string, name: string, ms: number): number | null {
  const all = readAll();
  const list = all[key] ?? [];
  const entry = { name, ms, at: Date.now() };
  const idx = list.findIndex((r) => ms < r.ms);
  const pos = idx === -1 ? list.length : idx;
  if (pos >= KEEP) return null;
  list.splice(pos, 0, entry);
  all[key] = list.slice(0, KEEP);
  return writeJSON(KEY, all) ? pos + 1 : null;
}
