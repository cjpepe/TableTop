import { rng, shuffle } from '../../core/random';

export type GridSize = 'small' | 'medium' | 'large';

export const GRIDS: Record<GridSize, { cols: number; rows: number }> = {
  small: { cols: 4, rows: 4 },
  medium: { cols: 6, rows: 5 },
  large: { cols: 6, rows: 6 },
};

export const SYMBOLS = ['🐶', '🐱', '🦊', '🐸', '🐵', '🐼', '🦁', '🐷', '🐙', '🦋', '🐢', '🦄', '🍕', '🍩', '🍓', '🚀', '⚽', '🎈'];

/** Move: a card index to flip, or CONTINUE to turn two mismatched cards back over. */
export const CONTINUE = -1;

export interface MemoryOptions {
  grid: GridSize;
  seed: number;
}

export interface MemoryState {
  cols: number;
  rows: number;
  /** Symbol index for each card. */
  cards: number[];
  /** Player who matched each card, or null if still in play. */
  owner: (number | null)[];
  /** Face-up cards not yet matched (0-2). Two means a mismatch waiting for CONTINUE. */
  up: number[];
  turn: number;
  playerCount: number;
  /** Outcome of the last completed pair, for strip messages. */
  last: { player: number; match: boolean } | null;
}

export function init(playerCount: number, o: MemoryOptions): MemoryState {
  const { cols, rows } = GRIDS[o.grid];
  const pairs = (cols * rows) / 2;
  const symbols = shuffle(SYMBOLS.map((_, i) => i), rng(o.seed)).slice(0, pairs);
  const cards = shuffle([...symbols, ...symbols], rng(o.seed + 1));
  return { cols, rows, cards, owner: Array(cards.length).fill(null), up: [], turn: 0, playerCount, last: null };
}

export const isOver = (s: MemoryState) => s.owner.every((o) => o !== null);

export function legalMoves(s: MemoryState): number[] {
  if (isOver(s)) return [];
  if (s.up.length === 2) return [CONTINUE];
  return s.cards.flatMap((_, i) => (s.owner[i] === null && !s.up.includes(i) ? [i] : []));
}

export function applyMove(s: MemoryState, m: number): MemoryState {
  if (m === CONTINUE) return { ...s, up: [], turn: (s.turn + 1) % s.playerCount };

  const up = [...s.up, m];
  if (up.length < 2) return { ...s, up };

  const [a, b] = up;
  if (s.cards[a] === s.cards[b]) {
    const owner = s.owner.slice();
    owner[a] = s.turn;
    owner[b] = s.turn;
    // A match keeps the turn.
    return { ...s, owner, up: [], last: { player: s.turn, match: true } };
  }
  return { ...s, up, last: { player: s.turn, match: false } };
}

export function scores(s: MemoryState): number[] {
  const out = Array(s.playerCount).fill(0);
  for (const o of s.owner) if (o !== null) out[o] += 0.5;
  return out;
}
