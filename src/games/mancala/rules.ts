/**
 * Kalah. Canonical layout (player 0's view, sowing counter-clockwise):
 *   pits 0-5   player 0's row, left -> right
 *   6          player 0's store (right end)
 *   pits 7-12  player 1's row, right -> left (as seen by player 0)
 *   13         player 1's store (left end)
 */
export type Side = 0 | 1;

export interface MancalaOptions {
  seeds: number;
}

export interface MancalaState {
  pits: number[];
  turn: Side;
  /** Pit indexes that received a seed in the last move (for highlighting). */
  sown: number[];
  last: number | null;
  /** Seeds captured by the last move (including the capturing seed), 0 if none. */
  captured: number;
  /** True if the last move ended in the mover's store (they go again). */
  again: boolean;
  over: boolean;
}

export const STORE: Record<Side, number> = { 0: 6, 1: 13 };
export const ownPits = (p: Side) => (p === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]);
export const opposite = (i: number) => 12 - i;
const owner = (i: number): Side => (i <= 6 ? 0 : 1);

export function init(o: MancalaOptions): MancalaState {
  const pits = Array(14).fill(o.seeds);
  pits[6] = 0;
  pits[13] = 0;
  return { pits, turn: 0, sown: [], last: null, captured: 0, again: false, over: false };
}

export function legalMoves(s: MancalaState): number[] {
  return s.over ? [] : ownPits(s.turn).filter((i) => s.pits[i] > 0);
}

export function applyMove(s: MancalaState, m: number): MancalaState {
  const pits = s.pits.slice();
  const me = s.turn;
  const skip = STORE[(1 - me) as Side];
  let seeds = pits[m];
  pits[m] = 0;
  let i = m;
  const sown: number[] = [];
  while (seeds > 0) {
    i = (i + 1) % 14;
    if (i === skip) continue;
    pits[i]++;
    sown.push(i);
    seeds--;
  }

  let captured = 0;
  const again = i === STORE[me];
  // Capture: last seed lands in an empty pit on your own side, opposite pit has seeds.
  if (!again && owner(i) === me && i !== STORE[me] && pits[i] === 1 && pits[opposite(i)] > 0) {
    captured = pits[opposite(i)] + 1;
    pits[STORE[me]] += captured;
    pits[i] = 0;
    pits[opposite(i)] = 0;
  }

  // Game ends when either row is empty; remaining seeds go to that row's owner.
  let over = false;
  if (ownPits(0).every((p) => pits[p] === 0) || ownPits(1).every((p) => pits[p] === 0)) {
    over = true;
    for (const side of [0, 1] as Side[]) {
      for (const p of ownPits(side)) {
        pits[STORE[side]] += pits[p];
        pits[p] = 0;
      }
    }
  }

  return { pits, turn: again && !over ? me : ((1 - me) as Side), sown, last: m, captured, again, over };
}

export const scores = (s: MancalaState) => [s.pits[6], s.pits[13]];
