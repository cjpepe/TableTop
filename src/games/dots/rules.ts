export interface DotsOptions {
  /** Boxes per side. */
  size: number;
}

/**
 * Lines are one flat array: horizontal lines first, then vertical.
 *  - Horizontal: (n+1) rows x n cols, index r*n + c          (dot (r,c) -> (r,c+1))
 *  - Vertical:   n rows x (n+1) cols, index H + r*(n+1) + c  (dot (r,c) -> (r+1,c))
 * A move is a line index.
 */
export interface DotsState {
  n: number;
  playerCount: number;
  /** Who drew each line, or null if undrawn. */
  lines: (number | null)[];
  /** Who completed each box (row-major n x n), or null. */
  boxes: (number | null)[];
  turn: number;
  last: number | null;
}

export const hCount = (n: number) => (n + 1) * n;

/** Endpoints of line m as [r1, c1, r2, c2] in dot coordinates. */
export function lineDots(n: number, m: number): [number, number, number, number] {
  const H = hCount(n);
  if (m < H) {
    const r = Math.floor(m / n), c = m % n;
    return [r, c, r, c + 1];
  }
  const k = m - H;
  const r = Math.floor(k / (n + 1)), c = k % (n + 1);
  return [r, c, r + 1, c];
}

/** Indexes of the four lines around box (r, c): top, bottom, left, right. */
function boxLines(n: number, r: number, c: number): number[] {
  const H = hCount(n);
  return [r * n + c, (r + 1) * n + c, H + r * (n + 1) + c, H + r * (n + 1) + c + 1];
}

/** Boxes (row-major indexes) bordered by line m. */
function adjacentBoxes(n: number, m: number): number[] {
  const [r, c, r2] = lineDots(n, m);
  const out: number[] = [];
  if (r === r2) {
    // Horizontal: box above and below.
    if (r > 0) out.push((r - 1) * n + c);
    if (r < n) out.push(r * n + c);
  } else {
    // Vertical: box left and right.
    if (c > 0) out.push(r * n + c - 1);
    if (c < n) out.push(r * n + c);
  }
  return out;
}

export function init(playerCount: number, options: DotsOptions): DotsState {
  const n = options.size;
  return {
    n,
    playerCount,
    lines: Array(hCount(n) * 2).fill(null),
    boxes: Array(n * n).fill(null),
    turn: 0,
    last: null,
  };
}

export function legalMoves(s: DotsState): number[] {
  const out: number[] = [];
  s.lines.forEach((v, i) => v === null && out.push(i));
  return out;
}

export function applyMove(s: DotsState, m: number): DotsState {
  const lines = s.lines.slice();
  lines[m] = s.turn;
  const boxes = s.boxes.slice();
  let completed = 0;
  for (const b of adjacentBoxes(s.n, m)) {
    const r = Math.floor(b / s.n), c = b % s.n;
    if (boxes[b] === null && boxLines(s.n, r, c).every((l) => lines[l] !== null)) {
      boxes[b] = s.turn;
      completed++;
    }
  }
  // Completing a box earns another turn.
  const turn = completed > 0 ? s.turn : (s.turn + 1) % s.playerCount;
  return { ...s, lines, boxes, turn, last: m };
}

export function scores(s: DotsState): number[] {
  const out = Array(s.playerCount).fill(0);
  for (const b of s.boxes) if (b !== null) out[b]++;
  return out;
}

export function isOver(s: DotsState): boolean {
  return s.boxes.every((b) => b !== null);
}
