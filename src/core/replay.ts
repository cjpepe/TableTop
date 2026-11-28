/** Rebuilding game state from a save: the one place saves are turned back into a game. */
import type { AnyGame } from './types';
import type { HistoryEntry, SavedGame } from './storage';

/** The save's options, with defaults filled in for options added since it was made. */
export function saveOptions(game: AnyGame, save: SavedGame): unknown {
  return { ...game.defaultOptions, ...(save.options as object) };
}

/** Replays moves into game state. Throws if the rules reject the saved data. */
export function replay(game: AnyGame, save: SavedGame, history: HistoryEntry[] = save.history): unknown {
  return history.reduce((s, h) => game.applyMove(s, h.m), game.init(save.players, saveOptions(game, save)));
}

/**
 * Whether a move is allowed: checked by the game's acceptsMove, or else matched against
 * legalMoves (pass them in if already computed).
 */
export function isLegalMove(game: AnyGame, state: unknown, move: unknown, legal?: unknown[]): boolean {
  if (game.acceptsMove) return game.acceptsMove(state, move);
  const key = JSON.stringify(move);
  return (legal ?? game.legalMoves(state)).some((l) => JSON.stringify(l) === key);
}

/** Whether a save can still be played with the current rules. */
export function canResume(game: AnyGame | undefined, save: SavedGame): game is AnyGame {
  if (!game || (save.v ?? 1) !== (game.version ?? 1)) return false;
  try {
    replay(game, save);
    return true;
  } catch {
    return false;
  }
}
