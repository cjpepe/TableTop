/**
 * American checkers on an 8x8 board, in canonical coordinates:
 * player 0 starts on rows 5-7 (bottom) and moves toward row 0; player 1 the reverse.
 * The board component rotates this so each player's home row faces their seat.
 */
export type Side = 0 | 1;

export interface Piece {
  p: Side;
  k: boolean;
}

export interface CheckersOptions {
  forcedCapture: boolean;
}

export interface CheckersMove {
  from: number;
  to: number;
}

export interface CheckersState {
  cells: (Piece | null)[];
  turn: Side;
  forced: boolean;
  /** Square of the piece that must keep jumping this turn, if mid multi-jump. */
  chain: number | null;
  last: CheckersMove | null;
  /** Plies since the last capture or man move (40-move rule = 80 plies -> draw). */
  quiet: number;
}

export const N = 8;
const DRAW_PLIES = 80;

export const isDark = (i: number) => (Math.floor(i / N) + (i % N)) % 2 === 1;

function dirsFor(piece: Piece): number[] {
  const forward = piece.p === 0 ? -1 : 1;
  return piece.k ? [-1, 1] : [forward];
}

function jumpsFrom(cells: (Piece | null)[], i: number): CheckersMove[] {
  const piece = cells[i];
  if (!piece) return [];
  const r = Math.floor(i / N), c = i % N;
  const out: CheckersMove[] = [];
  for (const dr of dirsFor(piece)) {
    for (const dc of [-1, 1]) {
      const mr = r + dr, mc = c + dc, tr = r + 2 * dr, tc = c + 2 * dc;
      if (tr < 0 || tr >= N || tc < 0 || tc >= N) continue;
      const mid = cells[mr * N + mc];
      if (mid && mid.p !== piece.p && !cells[tr * N + tc]) out.push({ from: i, to: tr * N + tc });
    }
  }
  return out;
}

function stepsFrom(cells: (Piece | null)[], i: number): CheckersMove[] {
  const piece = cells[i];
  if (!piece) return [];
  const r = Math.floor(i / N), c = i % N;
  const out: CheckersMove[] = [];
  for (const dr of dirsFor(piece)) {
    for (const dc of [-1, 1]) {
      const tr = r + dr, tc = c + dc;
      if (tr < 0 || tr >= N || tc < 0 || tc >= N) continue;
      if (!cells[tr * N + tc]) out.push({ from: i, to: tr * N + tc });
    }
  }
  return out;
}

export function init(options: CheckersOptions): CheckersState {
  const cells: (Piece | null)[] = Array(N * N).fill(null);
  for (let i = 0; i < N * N; i++) {
    if (!isDark(i)) continue;
    const r = Math.floor(i / N);
    if (r <= 2) cells[i] = { p: 1, k: false };
    if (r >= 5) cells[i] = { p: 0, k: false };
  }
  return { cells, turn: 0, forced: options.forcedCapture, chain: null, last: null, quiet: 0 };
}

export function legalMoves(s: CheckersState): CheckersMove[] {
  if (s.quiet >= DRAW_PLIES) return [];
  if (s.chain !== null) return jumpsFrom(s.cells, s.chain);
  const jumps: CheckersMove[] = [];
  const steps: CheckersMove[] = [];
  s.cells.forEach((piece, i) => {
    if (piece?.p !== s.turn) return;
    jumps.push(...jumpsFrom(s.cells, i));
    steps.push(...stepsFrom(s.cells, i));
  });
  return s.forced && jumps.length ? jumps : [...jumps, ...steps];
}

export function applyMove(s: CheckersState, m: CheckersMove): CheckersState {
  const cells = s.cells.slice();
  const piece = cells[m.from]!;
  cells[m.from] = null;

  const isJump = Math.abs(Math.floor(m.to / N) - Math.floor(m.from / N)) === 2;
  if (isJump) cells[(m.from + m.to) / 2] = null;

  const toRow = Math.floor(m.to / N);
  const crowned = !piece.k && toRow === (piece.p === 0 ? 0 : N - 1);
  cells[m.to] = crowned ? { p: piece.p, k: true } : piece;

  // Keep jumping with the same piece if possible; crowning ends the turn.
  const chain = isJump && !crowned && jumpsFrom(cells, m.to).length ? m.to : null;
  const quiet = isJump || !piece.k ? 0 : s.quiet + 1;

  return {
    ...s,
    cells,
    turn: chain !== null ? s.turn : ((1 - s.turn) as Side),
    chain,
    last: m,
    quiet,
  };
}

/** Pieces left for each side. */
export function counts(s: CheckersState): number[] {
  const out = [0, 0];
  for (const piece of s.cells) if (piece) out[piece.p]++;
  return out;
}

export function isDraw(s: CheckersState): boolean {
  return s.quiet >= DRAW_PLIES;
}
