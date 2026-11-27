/**
 * Maze is a timed, take-turns game: every player runs the same maze once and the
 * fastest time wins. A "move" is a finished run, reported by the board.
 *
 * Maze cells store open passages as a bitmask. Canonical layout: start is the
 * bottom-left cell, exit is the top-right cell. The board rotates/mirrors the view
 * per runner, which doesn't change the maze itself.
 */
export const OPEN_N = 1, OPEN_E = 2, OPEN_S = 4, OPEN_W = 8;

export const DIRS = [
  { bit: OPEN_N, dr: -1, dc: 0, opp: OPEN_S },
  { bit: OPEN_E, dr: 0, dc: 1, opp: OPEN_W },
  { bit: OPEN_S, dr: 1, dc: 0, opp: OPEN_N },
  { bit: OPEN_W, dr: 0, dc: -1, opp: OPEN_E },
];

export interface MazeOptions {
  size: number;
  fog: boolean;
  /** Set by prepareOptions so everyone in a round gets the same maze. */
  seed: number;
}

export interface RunResult {
  /** Milliseconds, or null if the runner gave up. */
  ms: number | null;
  /** All-time leaderboard position earned by this run (1-based), if any. */
  rank: number | null;
}

export interface MazeState {
  size: number;
  fog: boolean;
  cells: number[];
  runs: (RunResult | null)[];
  /** Index of the player currently running; equals runs.length when the round is over. */
  current: number;
}

export const startCell = (n: number) => (n - 1) * n;
export const exitCell = (n: number) => n - 1;

/** Small seeded PRNG (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Recursive-backtracker maze: long winding corridors, exactly one path between any two cells. */
export function generate(n: number, seed: number): number[] {
  const rand = rng(seed);
  const cells = Array(n * n).fill(0);
  const seen = new Uint8Array(n * n);
  const stack = [startCell(n)];
  seen[startCell(n)] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const r = Math.floor(cur / n), c = cur % n;
    const options = DIRS.filter(({ dr, dc }) => {
      const nr = r + dr, nc = c + dc;
      return nr >= 0 && nr < n && nc >= 0 && nc < n && !seen[nr * n + nc];
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const d = options[Math.floor(rand() * options.length)];
    const next = (r + d.dr) * n + (c + d.dc);
    cells[cur] |= d.bit;
    cells[next] |= d.opp;
    seen[next] = 1;
    stack.push(next);
  }
  return cells;
}

/**
 * Shortest path from `from` to `to` through open passages, if it is at most
 * `maxSteps` long. Lets a fast drag move several cells (and around corners) at once.
 */
export function pathWithin(cells: number[], n: number, from: number, to: number, maxSteps: number): number[] | null {
  if (from === to) return [];
  const prev = new Map<number, number>([[from, -1]]);
  let frontier = [from];
  for (let step = 0; step < maxSteps && frontier.length; step++) {
    const next: number[] = [];
    for (const cur of frontier) {
      const r = Math.floor(cur / n), c = cur % n;
      for (const d of DIRS) {
        if (!(cells[cur] & d.bit)) continue;
        const nb = (r + d.dr) * n + (c + d.dc);
        if (prev.has(nb)) continue;
        prev.set(nb, cur);
        if (nb === to) {
          const path = [nb];
          let p = cur;
          while (p !== from) {
            path.unshift(p);
            p = prev.get(p)!;
          }
          return path;
        }
        next.push(nb);
      }
    }
    frontier = next;
  }
  return null;
}

export function init(playerCount: number, o: MazeOptions): MazeState {
  return { size: o.size, fog: o.fog, cells: generate(o.size, o.seed), runs: Array(playerCount).fill(null), current: 0 };
}

export const isOver = (s: MazeState) => s.current >= s.runs.length;

export function applyMove(s: MazeState, m: RunResult): MazeState {
  const runs = s.runs.slice();
  runs[s.current] = m;
  return { ...s, runs, current: s.current + 1 };
}

export function formatTime(ms: number): string {
  const tenths = Math.floor(ms / 100);
  const m = Math.floor(tenths / 600);
  const s = Math.floor((tenths % 600) / 10);
  return `${m}:${String(s).padStart(2, '0')}.${tenths % 10}`;
}
