/**
 * Nine Men's Morris. 24 points on three concentric squares.
 * Point index = ring * 8 + k (ring 0 = outer), k = 0..7 clockwise from the top-left corner;
 * odd k are side midpoints, which connect to the neighbouring rings.
 */
export type Side = 0 | 1;

export interface MorrisOptions {
  flying: boolean;
}

export type MorrisMove =
  | { t: 'place'; to: number }
  | { t: 'move'; from: number; to: number }
  | { t: 'remove'; at: number };

export interface MorrisState {
  board: (Side | null)[];
  inHand: [number, number];
  turn: Side;
  /** The current player just formed a mill and must remove an opposing piece. */
  removing: boolean;
  flying: boolean;
  last: MorrisMove | null;
  /** Plies in the moving phase since the last capture (draw at 100). */
  quiet: number;
}

const PIECES = 9;
const DRAW_PLIES = 100;

/** Grid position (0..6) of each point, for drawing. */
export const POINTS: [number, number][] = [0, 1, 2].flatMap((ring) => {
  const lo = ring, mid = 3, hi = 6 - ring;
  return [[lo, lo], [mid, lo], [hi, lo], [hi, mid], [hi, hi], [mid, hi], [lo, hi], [lo, mid]] as [number, number][];
});

export const NEIGHBORS: number[][] = POINTS.map((_, i) => {
  const ring = Math.floor(i / 8), k = i % 8;
  const out = [ring * 8 + ((k + 1) % 8), ring * 8 + ((k + 7) % 8)];
  if (k % 2 === 1) {
    if (ring > 0) out.push(i - 8);
    if (ring < 2) out.push(i + 8);
  }
  return out;
});

export const MILLS: number[][] = [
  ...[0, 1, 2].flatMap((ring) => [0, 2, 4, 6].map((k) => [k, k + 1, (k + 2) % 8].map((x) => ring * 8 + x))),
  ...[1, 3, 5, 7].map((k) => [k, 8 + k, 16 + k]),
];

const inMill = (board: (Side | null)[], i: number) =>
  MILLS.some((m) => m.includes(i) && m.every((p) => board[p] === board[i]));

export const onBoard = (s: MorrisState, p: Side) => s.board.filter((v) => v === p).length;
const placing = (s: MorrisState) => s.inHand[s.turn] > 0;

export function init(o: MorrisOptions): MorrisState {
  return { board: Array(24).fill(null), inHand: [PIECES, PIECES], turn: 0, removing: false, flying: o.flying, last: null, quiet: 0 };
}

export function legalMoves(s: MorrisState): MorrisMove[] {
  if (isOver(s)) return [];
  const me = s.turn, them = (1 - me) as Side;
  if (s.removing) {
    const theirs = s.board.flatMap((v, i) => (v === them ? [i] : []));
    // Pieces in a mill are protected unless every opposing piece is in one.
    const free = theirs.filter((i) => !inMill(s.board, i));
    return (free.length ? free : theirs).map((at) => ({ t: 'remove', at }));
  }
  const empty = s.board.flatMap((v, i) => (v === null ? [i] : []));
  if (placing(s)) return empty.map((to) => ({ t: 'place', to }));
  const fly = s.flying && onBoard(s, me) === 3;
  const moves: MorrisMove[] = [];
  s.board.forEach((v, from) => {
    if (v !== me) return;
    const targets = fly ? empty : NEIGHBORS[from].filter((n) => s.board[n] === null);
    for (const to of targets) moves.push({ t: 'move', from, to });
  });
  return moves;
}

export function applyMove(s: MorrisState, m: MorrisMove): MorrisState {
  const board = s.board.slice();
  const me = s.turn;
  const next = (1 - me) as Side;

  if (m.t === 'remove') {
    board[m.at] = null;
    return { ...s, board, removing: false, turn: next, last: m, quiet: 0 };
  }

  const inHand: [number, number] = [...s.inHand];
  let to: number;
  if (m.t === 'place') {
    board[m.to] = me;
    inHand[me]--;
    to = m.to;
  } else {
    board[m.from] = null;
    board[m.to] = me;
    to = m.to;
  }
  const mill = inMill(board, to);
  const quiet = m.t === 'move' ? s.quiet + 1 : 0;
  return { ...s, board, inHand, removing: mill, turn: mill ? me : next, last: m, quiet };
}

/** Winner, 'draw', or null while the game continues. */
export function outcome(s: MorrisState): Side | 'draw' | null {
  for (const p of [0, 1] as Side[]) {
    if (s.inHand[p] === 0 && onBoard(s, p) < 3) return (1 - p) as Side;
  }
  if (s.quiet >= DRAW_PLIES) return 'draw';
  if (!s.removing && !placing(s)) {
    // No legal move in the moving phase loses.
    const fly = s.flying && onBoard(s, s.turn) === 3;
    const canMove = s.board.some((v, i) => v === s.turn && (fly || NEIGHBORS[i].some((n) => s.board[n] === null)));
    if (!canMove) return (1 - s.turn) as Side;
  }
  return null;
}

export const isOver = (s: MorrisState) => outcome(s) !== null;
