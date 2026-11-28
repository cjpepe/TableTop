import type { Player } from './types';

const SAVES_KEY = 'tabletop.saves';
const ROSTER_KEY = 'tabletop.roster';
const MAX_SAVES = 20;

export interface HistoryEntry {
  /** Index of the player who made the move. */
  p: number;
  m: unknown;
}

export interface SavedGame {
  id: string;
  gameId: string;
  options: unknown;
  players: Player[];
  history: HistoryEntry[];
  /** History entries before this index can't be taken back (they belong to earlier turns). */
  lock?: number;
  createdAt: number;
  updatedAt: number;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable; games still play, they just won't persist.
  }
}

function newId() {
  // crypto.randomUUID needs a secure context, which the LAN dev server isn't.
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function newSave(gameId: string, options: unknown, players: Player[]): SavedGame {
  const now = Date.now();
  return { id: newId(), gameId, options, players, history: [], createdAt: now, updatedAt: now };
}

export function listSaves(): SavedGame[] {
  return read<SavedGame[]>(SAVES_KEY, []).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function putSave(save: SavedGame) {
  const others = listSaves().filter((s) => s.id !== save.id);
  write(SAVES_KEY, [save, ...others].slice(0, MAX_SAVES));
}

export function deleteSave(id: string) {
  write(SAVES_KEY, listSaves().filter((s) => s.id !== id));
}

const PLAYED_KEY = 'tabletop.played';

/** Whether a game has been started on this device before (tutorial defaults off after that). */
export function hasPlayed(gameId: string): boolean {
  return read<string[]>(PLAYED_KEY, []).includes(gameId);
}

export function markPlayed(gameId: string) {
  const played = read<string[]>(PLAYED_KEY, []);
  if (!played.includes(gameId)) write(PLAYED_KEY, [...played, gameId]);
}

/** Who sat in each setup row last time: a saved profile, or a guest name. */
export interface SeatChoice {
  name: string;
  profileId?: string;
}

export function loadRoster(): SeatChoice[] {
  // Older versions stored plain names.
  return read<(string | SeatChoice)[]>(ROSTER_KEY, []).map((r) => (typeof r === 'string' ? { name: r } : r));
}

export function saveRoster(rows: SeatChoice[]) {
  write(ROSTER_KEY, rows);
}
