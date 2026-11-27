export type Variant = 'classic' | 'big' | 'ultimate';
export type Mark = 0 | 1;

export interface TttOptions {
  variant: Variant;
}

export interface TttState {
  variant: Variant;
  /** Cells per side: 3 (classic), 4 (big), 9 (ultimate). */
  size: number;
  /**
   * Classic/big: row-major cells.
   * Ultimate: index = board * 9 + cell, both row-major within their 3x3.
   */
  cells: (Mark | null)[];
  turn: Mark;
  last: number | null;
  /** Ultimate: sub-board the current player must play in (null = any open board). */
  forced: number | null;
  /** Ultimate: outcome of each sub-board. */
  subResults: (Mark | 'draw' | null)[];
  winner: Mark | null;
  /** Classic/big: winning cell indexes. Ultimate: winning sub-board indexes. */
  winLine: number[] | null;
  full: boolean;
}

/** All rows, columns and both diagonals of an n x n grid, each n long. */
function linesFor(n: number): number[][] {
  const lines: number[][] = [];
  for (let r = 0; r < n; r++) lines.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) lines.push(Array.from({ length: n }, (_, r) => r * n + c));
  lines.push(Array.from({ length: n }, (_, i) => i * n + i));
  lines.push(Array.from({ length: n }, (_, i) => i * n + (n - 1 - i)));
  return lines;
}

const LINES = { 3: linesFor(3), 4: linesFor(4) } as Record<number, number[][]>;

function findWin(get: (i: number) => unknown, lines: number[][]): { winner: Mark; line: number[] } | null {
  for (const line of lines) {
    const v = get(line[0]);
    if ((v === 0 || v === 1) && line.every((i) => get(i) === v)) return { winner: v, line };
  }
  return null;
}

export function init(options: TttOptions): TttState {
  const size = options.variant === 'classic' ? 3 : options.variant === 'big' ? 4 : 9;
  return {
    variant: options.variant,
    size,
    cells: Array(size * size).fill(null),
    turn: 0,
    last: null,
    forced: null,
    subResults: Array(9).fill(null),
    winner: null,
    winLine: null,
    full: false,
  };
}

export function legalMoves(s: TttState): number[] {
  if (s.winner !== null || s.full) return [];
  const moves: number[] = [];
  if (s.variant !== 'ultimate') {
    s.cells.forEach((v, i) => v === null && moves.push(i));
    return moves;
  }
  for (let b = 0; b < 9; b++) {
    if (s.subResults[b] !== null) continue;
    if (s.forced !== null && s.forced !== b) continue;
    for (let l = 0; l < 9; l++) if (s.cells[b * 9 + l] === null) moves.push(b * 9 + l);
  }
  return moves;
}

export function applyMove(s: TttState, m: number): TttState {
  const cells = s.cells.slice();
  cells[m] = s.turn;
  const next: TttState = { ...s, cells, last: m, turn: (1 - s.turn) as Mark };

  if (s.variant !== 'ultimate') {
    const win = findWin((i) => cells[i], LINES[s.size]);
    next.winner = win?.winner ?? null;
    next.winLine = win?.line ?? null;
    next.full = !win && cells.every((v) => v !== null);
    return next;
  }

  const b = Math.floor(m / 9);
  const l = m % 9;
  const subResults = s.subResults.slice();
  const subWin = findWin((i) => cells[b * 9 + i], LINES[3]);
  if (subWin) subResults[b] = subWin.winner;
  else if (Array.from({ length: 9 }, (_, i) => cells[b * 9 + i]).every((v) => v !== null)) subResults[b] = 'draw';
  next.subResults = subResults;

  const win = findWin((i) => subResults[i], LINES[3]);
  next.winner = win?.winner ?? null;
  next.winLine = win?.line ?? null;
  next.full = !win && subResults.every((v) => v !== null);
  // Sending the opponent to a finished board frees them to play anywhere.
  next.forced = subResults[l] === null ? l : null;
  return next;
}
