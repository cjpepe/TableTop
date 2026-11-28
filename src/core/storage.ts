/**
 * Everything the app keeps on the device goes through readJSON/writeJSON (localStorage,
 * keys prefixed "tabletop."). Failures are swallowed: games still play, they just don't persist.
 */
import type { AnyGame, Player } from './types';

const PREFIX = 'tabletop.';

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Returns false if storage is full or unavailable. */
export function writeJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Short unique id. (crypto.randomUUID needs a secure context, which the LAN dev server isn't.) */
export function newId(prefix = '') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- saved games ----------

const SAVES_KEY = 'saves';
const MAX_SAVES = 20;

export interface HistoryEntry {
  /** Index of the player who made the move. */
  p: number;
  m: unknown;
}

export interface SavedGame {
  id: string;
  gameId: string;
  /** The game's `version` when this save was made (missing = 1). */
  v?: number;
  options: unknown;
  players: Player[];
  history: HistoryEntry[];
  /** History entries before this index can't be taken back (they belong to earlier turns). */
  lock?: number;
  createdAt: number;
  updatedAt: number;
}

export function newSave(game: AnyGame, options: unknown, players: Player[]): SavedGame {
  const now = Date.now();
  return { id: newId(), gameId: game.id, v: game.version ?? 1, options, players, history: [], createdAt: now, updatedAt: now };
}

export function listSaves(): SavedGame[] {
  return readJSON<SavedGame[]>(SAVES_KEY, []).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function putSave(save: SavedGame) {
  const others = listSaves().filter((s) => s.id !== save.id);
  writeJSON(SAVES_KEY, [save, ...others].slice(0, MAX_SAVES));
}

export function deleteSave(id: string) {
  writeJSON(SAVES_KEY, listSaves().filter((s) => s.id !== id));
}

// ---------- misc ----------

const PLAYED_KEY = 'played';

/** Whether a game has been started on this device before (tutorial defaults off after that). */
export function hasPlayed(gameId: string): boolean {
  return readJSON<string[]>(PLAYED_KEY, []).includes(gameId);
}

export function markPlayed(gameId: string) {
  const played = readJSON<string[]>(PLAYED_KEY, []);
  if (!played.includes(gameId)) writeJSON(PLAYED_KEY, [...played, gameId]);
}

const ROSTER_KEY = 'roster';

/** Who sat in each setup row last time: a saved profile, or a guest name. */
export interface SeatChoice {
  name: string;
  profileId?: string;
}

export function loadRoster(): SeatChoice[] {
  // Older versions stored plain names.
  return readJSON<(string | SeatChoice)[]>(ROSTER_KEY, []).map((r) => (typeof r === 'string' ? { name: r } : r));
}

export function saveRoster(rows: SeatChoice[]) {
  writeJSON(ROSTER_KEY, rows);
}
