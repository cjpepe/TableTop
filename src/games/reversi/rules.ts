export type Side = 0 | 1;

export interface ReversiState {
  /** Row-major 8x8. */
  cells: (Side | null)[];
  turn: Side;
  last: number | null;
  /** Discs flipped by the last move. */
  flipped: number[];
  /** Player whose turn was skipped after the last move (they had no legal move). */
  skipped: Side | null;
  over: boolean;
}

const N = 8;
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

/** Discs that placing `p` at `i` would flip (empty if the move is illegal). */
export function flipsFor(cells: (Side | null)[], i: number, p: Side): number[] {
  if (cells[i] !== null) return [];
  const r0 = Math.floor(i / N), c0 = i % N;
  const out: number[] = [];
  for (const [dr, dc] of DIRS) {
    const run: number[] = [];
    let r = r0 + dr, c = c0 + dc;
    while (r >= 0 && r < N && c >= 0 && c < N && cells[r * N + c] === 1 - p) {
      run.push(r * N + c);
      r += dr;
      c += dc;
    }
    if (run.length && r >= 0 && r < N && c >= 0 && c < N && cells[r * N + c] === p) out.push(...run);
  }
  return out;
}

function movesFor(cells: (Side | null)[], p: Side): number[] {
  const out: number[] = [];
  for (let i = 0; i < N * N; i++) if (flipsFor(cells, i, p).length) out.push(i);
  return out;
}

export function init(): ReversiState {
  const cells: (Side | null)[] = Array(N * N).fill(null);
  // Standard start: player 1 on d4/e5, player 0 on e4/d5 (player 0 moves first).
  cells[3 * N + 3] = 1;
  cells[4 * N + 4] = 1;
  cells[3 * N + 4] = 0;
  cells[4 * N + 3] = 0;
  return { cells, turn: 0, last: null, flipped: [], skipped: null, over: false };
}

export function legalMoves(s: ReversiState): number[] {
  return s.over ? [] : movesFor(s.cells, s.turn);
}

export function applyMove(s: ReversiState, m: number): ReversiState {
  const flipped = flipsFor(s.cells, m, s.turn);
  const cells = s.cells.slice();
  cells[m] = s.turn;
  for (const f of flipped) cells[f] = s.turn;

  const other = (1 - s.turn) as Side;
  let turn: Side = other;
  let skipped: Side | null = null;
  let over = false;
  if (!movesFor(cells, other).length) {
    // Opponent can't move: mover goes again, or the game ends if neither can.
    if (movesFor(cells, s.turn).length) {
      turn = s.turn;
      skipped = other;
    } else {
      over = true;
    }
  }
  return { cells, turn, last: m, flipped, skipped, over };
}

export function scores(s: ReversiState): number[] {
  const out = [0, 0];
  for (const v of s.cells) if (v !== null) out[v]++;
  return out;
}
