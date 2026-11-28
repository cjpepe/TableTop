/**
 * Fox and Geese on the 33-point cross board (7x7 grid, orthogonal lines).
 * Player 0 = geese (start at the bottom, move first), player 1 = fox.
 * Canonical "forward" for geese is up (decreasing row).
 */
export const N = 7;
export const GEESE = 0;
export const FOX = 1;

export interface FoxOptions {
  geese: 13 | 17;
}

export interface FoxMove {
  from: number;
  to: number;
}

export interface FoxState {
  geese: number[];
  fox: number;
  turn: 0 | 1;
  /** Fox mid multi-jump: it must keep jumping from here. */
  chain: boolean;
  captured: number;
  last: (FoxMove & { capture: boolean }) | null;
  quiet: number;
}

/** Below this many geese the fox can't be trapped, so the fox wins. */
const MIN_GEESE = 4;
const DRAW_PLIES = 150;

export const valid = (r: number, c: number) =>
  r >= 0 && r < N && c >= 0 && c < N && ((r >= 2 && r <= 4) || (c >= 2 && c <= 4));
export const POINTS = Array.from({ length: N * N }, (_, i) => i).filter((i) => valid(Math.floor(i / N), i % N));

const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const GOOSE_DIRS = [[-1, 0], [0, -1], [0, 1]];

export function init(o: FoxOptions): FoxState {
  const geese: number[] = [];
  for (const i of POINTS) {
    const r = Math.floor(i / N), c = i % N;
    if (r >= 5 || r === 4 || (o.geese === 17 && r === 3 && (c < 2 || c > 4))) geese.push(i);
  }
  return { geese, fox: 3 * N + 3, turn: GEESE, chain: false, captured: 0, last: null, quiet: 0 };
}

const occupied = (s: FoxState, i: number) => i === s.fox || s.geese.includes(i);

function foxJumps(s: FoxState): FoxMove[] {
  const r = Math.floor(s.fox / N), c = s.fox % N;
  const out: FoxMove[] = [];
  for (const [dr, dc] of ORTHO) {
    const mr = r + dr, mc = c + dc, tr = r + 2 * dr, tc = c + 2 * dc;
    if (!valid(tr, tc)) continue;
    if (s.geese.includes(mr * N + mc) && !occupied(s, tr * N + tc)) out.push({ from: s.fox, to: tr * N + tc });
  }
  return out;
}

export function legalMoves(s: FoxState): FoxMove[] {
  if (outcome(s) !== null) return [];
  return movesFor(s);
}

function movesFor(s: FoxState): FoxMove[] {
  if (s.turn === FOX) {
    if (s.chain) return foxJumps(s);
    const r = Math.floor(s.fox / N), c = s.fox % N;
    const steps = ORTHO.flatMap(([dr, dc]) => {
      const tr = r + dr, tc = c + dc;
      return valid(tr, tc) && !occupied(s, tr * N + tc) ? [{ from: s.fox, to: tr * N + tc }] : [];
    });
    return [...foxJumps(s), ...steps];
  }
  return s.geese.flatMap((g) => {
    const r = Math.floor(g / N), c = g % N;
    return GOOSE_DIRS.flatMap(([dr, dc]) => {
      const tr = r + dr, tc = c + dc;
      return valid(tr, tc) && !occupied(s, tr * N + tc) ? [{ from: g, to: tr * N + tc }] : [];
    });
  });
}

export function applyMove(s: FoxState, m: FoxMove): FoxState {
  if (s.turn === GEESE) {
    const geese = s.geese.map((g) => (g === m.from ? m.to : g));
    return { ...s, geese, turn: FOX, last: { ...m, capture: false }, quiet: s.quiet + 1 };
  }
  const dist = Math.abs(m.to - m.from);
  const capture = dist === 2 || dist === 2 * N;
  const geese = capture ? s.geese.filter((g) => g !== (m.from + m.to) / 2) : s.geese;
  const next: FoxState = { ...s, geese, fox: m.to, last: { ...m, capture }, captured: s.captured + (capture ? 1 : 0) };
  // After a capture the fox keeps jumping while it can.
  const more = capture && geese.length >= MIN_GEESE && foxJumps(next).length > 0;
  return { ...next, chain: more, turn: more ? FOX : GEESE, quiet: capture ? 0 : s.quiet + 1 };
}

export function outcome(s: FoxState): 0 | 1 | 'draw' | null {
  if (s.geese.length < MIN_GEESE) return FOX;
  if (s.quiet >= DRAW_PLIES) return 'draw';
  if (movesFor(s).length === 0) return s.turn === FOX ? GEESE : FOX;
  return null;
}
