/**
 * Sprouts. Spots live in the 100x100 board space. A move is a freehand line from a
 * spot to a spot (possibly the same one) that crosses no line, including itself, and
 * touches no other spot. A new spot is placed at the line's midpoint. Each spot can
 * have at most 3 line ends. Normal play: the player who can't move loses.
 */
export type Pt = [number, number];

export interface SproutsOptions {
  spots: number;
}

export type SproutsMove =
  | { t: 'draw'; from: number; to: number; path: Pt[] }
  | { t: 'stuck' };

export interface SproutsState {
  spots: Pt[];
  /** Line ends at each spot (max 3). */
  degree: number[];
  /** Each line as a polyline, stored with its end spots. */
  lines: { a: number; b: number; path: Pt[] }[];
  turn: number;
  playerCount: number;
  /** Player who declared they were stuck (they lose). */
  stuck: number | null;
}

export const MAX_DEGREE = 3;
/** Lines must keep at least this far from spots they don't end at. */
const SPOT_CLEARANCE = 1.4;
/** Intersections this close to the shared end spot are allowed (lines meet there). */
const JOIN_RADIUS = 0.6;

export function init(playerCount: number, o: SproutsOptions): SproutsState {
  const n = o.spots;
  const spots: Pt[] = Array.from({ length: n }, (_, i) => {
    if (n === 1) return [50, 50];
    const a = (i / n) * Math.PI * 2 - Math.PI / 2 + Math.PI / n;
    const r = n === 2 ? 18 : 24;
    return [round(50 + Math.cos(a) * r), round(50 + Math.sin(a) * r)];
  });
  return { spots, degree: Array(n).fill(0), lines: [], turn: 0, playerCount, stuck: null };
}

const round = (v: number) => Math.round(v * 10) / 10;
export const free = (s: SproutsState, i: number) => MAX_DEGREE - s.degree[i];

// ---------- geometry ----------

function segIntersection(p1: Pt, p2: Pt, p3: Pt, p4: Pt): Pt | null {
  const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
  if (Math.abs(d) < 1e-9) return null; // parallel: treat as non-crossing (finger paths rarely overlap exactly)
  const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
  const u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
}

function distToSeg(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy || 1e-9;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

const near = (p: Pt, q: Pt, r: number) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= r;

function pathLength(path: Pt[]): number {
  let len = 0;
  for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return len;
}

/** Splits a polyline at half its length; returns both halves and the midpoint. */
function splitAtMiddle(path: Pt[]): { first: Pt[]; second: Pt[]; mid: Pt } {
  const half = pathLength(path) / 2;
  let acc = 0;
  for (let i = 1; i < path.length; i++) {
    const seg = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (acc + seg >= half) {
      const t = seg ? (half - acc) / seg : 0;
      const mid: Pt = [round(path[i - 1][0] + t * (path[i][0] - path[i - 1][0])), round(path[i - 1][1] + t * (path[i][1] - path[i - 1][1]))];
      return { first: [...path.slice(0, i), mid], second: [mid, ...path.slice(i)], mid };
    }
    acc += seg;
  }
  const mid = path[path.length - 1];
  return { first: path, second: [mid], mid };
}

/** Why a drawn line is illegal, or null if it's fine. `path` must already start/end at the spot centres. */
export function lineProblem(s: SproutsState, from: number, to: number, path: Pt[]): string | null {
  if (from === to ? free(s, from) < 2 : free(s, from) < 1 || free(s, to) < 1) return 'That spot already has 3 lines.';
  if (path.length < 2 || pathLength(path) < (from === to ? 8 : 3)) return 'Draw a longer line.';
  const ends = [s.spots[from], s.spots[to]];
  const atEnd = (p: Pt) => ends.some((e) => near(p, e, JOIN_RADIUS));
  const last = path.length - 2;

  // Must not touch any other spot (or pass back through its own end spots mid-way).
  for (let i = 0; i <= last; i++) {
    for (let k = 0; k < s.spots.length; k++) {
      const allowed = (k === from && i === 0) || (k === to && i === last);
      if (!allowed && distToSeg(s.spots[k], path[i], path[i + 1]) < SPOT_CLEARANCE) return 'Lines can’t go through a spot.';
    }
  }
  // Must not cross existing lines, except where they meet at the shared end spot.
  for (const line of s.lines) {
    for (let i = 0; i <= last; i++) {
      for (let j = 0; j < line.path.length - 1; j++) {
        const x = segIntersection(path[i], path[i + 1], line.path[j], line.path[j + 1]);
        if (x && !atEnd(x)) return 'Lines can’t cross.';
      }
    }
  }
  // Must not cross itself.
  for (let i = 0; i <= last; i++) {
    for (let j = i + 2; j <= last; j++) {
      const x = segIntersection(path[i], path[i + 1], path[j], path[j + 1]);
      if (x && !(from === to && i === 0 && j === last && atEnd(x))) return 'Your line can’t cross itself.';
    }
  }
  return null;
}

/** True if spot counts alone show no move is possible (no topology needed). */
export function obviouslyOver(s: SproutsState): boolean {
  const lives = s.degree.map((_, i) => free(s, i));
  return !lives.some((l) => l >= 2) && lives.filter((l) => l >= 1).length < 2;
}

export function isValid(s: SproutsState, m: SproutsMove): boolean {
  if (s.stuck !== null || obviouslyOver(s)) return false;
  if (m.t === 'stuck') return true;
  const n = s.spots.length;
  if (!Number.isInteger(m.from) || !Number.isInteger(m.to) || m.from < 0 || m.to < 0 || m.from >= n || m.to >= n) return false;
  return lineProblem(s, m.from, m.to, m.path) === null;
}

export function applyMove(s: SproutsState, m: SproutsMove): SproutsState {
  if (m.t === 'stuck') return { ...s, stuck: s.turn };
  const { first, second, mid } = splitAtMiddle(m.path);
  const id = s.spots.length;
  const degree = s.degree.slice();
  degree[m.from]++;
  degree[m.to]++;
  degree.push(2);
  return {
    ...s,
    spots: [...s.spots, mid],
    degree,
    lines: [...s.lines, { a: m.from, b: id, path: first }, { a: id, b: m.to, path: second }],
    turn: (s.turn + 1) % s.playerCount,
  };
}

/** Normal play: whoever can't move (or says they're stuck) loses. */
export function loser(s: SproutsState): number | null {
  if (s.stuck !== null) return s.stuck;
  if (obviouslyOver(s)) return s.turn;
  return null;
}
