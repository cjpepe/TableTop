import { rng } from '../../core/random';

/**
 * Backgammon, single game (no cube). Board: points 1..24 as signed counts,
 * positive = player 0, negative = player 1. Player 0 moves 24 -> 1 and bears off
 * below 1; player 1 moves 1 -> 24 and bears off above 24.
 *
 * Move logic works in each player's *relative* coordinates: 1..24 toward home,
 * 25 = bar, 0 = borne off. For player 0 rel = abs; for player 1 rel = 25 - abs.
 */
export type Side = 0 | 1;
export const BAR = 25;
export const OFF = 0;
const CHECKERS = 15;

export interface BgOptions {
  seed: number;
}

/** A single checker move in the mover's relative coordinates. */
export type BgMove = { t: 'roll' } | { t: 'step'; from: number; to: number; die: number };

export interface BgState {
  seed: number;
  rolls: number;
  points: number[]; // index 1..24 used
  bar: [number, number];
  off: [number, number];
  turn: Side;
  /** Dice still to play this turn (null = must roll). */
  dice: number[] | null;
  /** The dice as rolled this turn, for display. */
  rolled: number[] | null;
  started: boolean;
  skipped: { player: Side; dice: number[] } | null;
  lastHit: Side | null;
}

const abs = (p: Side, rel: number) => (p === 0 ? rel : 25 - rel);
/** Own checkers at a relative point (1..24). */
const own = (s: BgState, p: Side, rel: number) => {
  const v = s.points[abs(p, rel)];
  return p === 0 ? Math.max(v, 0) : Math.max(-v, 0);
};
const opp = (s: BgState, p: Side, rel: number) => {
  const v = s.points[abs(p, rel)];
  return p === 0 ? Math.max(-v, 0) : Math.max(v, 0);
};

export function init(o: BgOptions): BgState {
  const points = Array(25).fill(0);
  // Player 0 (positive): 24:2, 13:5, 8:3, 6:5. Player 1 mirrored.
  for (const [pt, n] of [[24, 2], [13, 5], [8, 3], [6, 5]]) {
    points[pt] = n;
    points[25 - pt] = -n;
  }
  return {
    seed: o.seed, rolls: 0, points, bar: [0, 0], off: [0, 0], turn: 0,
    dice: null, rolled: null, started: false, skipped: null, lastHit: null,
  };
}

function rollDice(s: BgState): { dice: number[]; rolls: number } {
  const rand = rng(s.seed ^ Math.imul(s.rolls + 1, 0x9e3779b1));
  return { dice: [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)], rolls: s.rolls + 1 };
}

const allHome = (s: BgState, p: Side) => {
  if (s.bar[p]) return false;
  for (let r = 7; r <= 24; r++) if (own(s, p, r)) return false;
  return true;
};

/** Legal single steps for one die value, ignoring the "use max dice" rule. */
function stepsForDie(s: BgState, die: number): BgMove[] {
  const p = s.turn;
  const froms = s.bar[p] ? [BAR] : Array.from({ length: 24 }, (_, i) => i + 1).filter((r) => own(s, p, r));
  const out: BgMove[] = [];
  for (const from of froms) {
    const to = from - die;
    if (to >= 1) {
      if (opp(s, p, to) <= 1) out.push({ t: 'step', from, to, die });
    } else if (allHome(s, p)) {
      // Exact bear-off, or a higher die from the highest occupied point.
      const highest = Math.max(...Array.from({ length: 6 }, (_, i) => i + 1).filter((r) => own(s, p, r)));
      if (to === 0 || from === highest) out.push({ t: 'step', from, to: OFF, die });
    }
  }
  return out;
}

function applyStep(s: BgState, m: Extract<BgMove, { t: 'step' }>): BgState {
  const p = s.turn;
  const sign = p === 0 ? 1 : -1;
  const points = s.points.slice();
  const bar: [number, number] = [...s.bar];
  const off: [number, number] = [...s.off];
  let lastHit: Side | null = null;
  if (m.from === BAR) bar[p]--;
  else points[abs(p, m.from)] -= sign;
  if (m.to === OFF) off[p]++;
  else {
    const a = abs(p, m.to);
    if (points[a] === -sign) {
      // Hit a lone opposing checker.
      points[a] = 0;
      bar[1 - p]++;
      lastHit = (1 - p) as Side;
    }
    points[a] += sign;
  }
  const dice = s.dice!.slice();
  dice.splice(dice.indexOf(m.die), 1);
  return { ...s, points, bar, off, dice, lastHit: lastHit ?? s.lastHit };
}

/** Longest number of dice playable from here, and the largest single die usable. */
function maxPlay(s: BgState): number {
  if (!s.dice?.length || s.off[s.turn] === CHECKERS) return 0;
  let best = 0;
  for (const die of new Set(s.dice)) {
    for (const m of stepsForDie(s, die)) {
      const next = applyStep(s, m as Extract<BgMove, { t: 'step' }>);
      // Bearing off the last checker wins, which counts as using every die.
      const used = next.off[s.turn] === CHECKERS ? s.dice.length : 1 + maxPlay(next);
      best = Math.max(best, used);
      if (best === s.dice.length) return best;
    }
  }
  return best;
}

/** Steps that keep the maximum number of dice playable (and the larger die when only one can be played). */
function legalSteps(s: BgState): BgMove[] {
  if (!s.dice?.length) return [];
  const target = maxPlay(s);
  if (target === 0) return [];
  let steps: BgMove[] = [];
  for (const die of new Set(s.dice)) {
    for (const m of stepsForDie(s, die)) {
      const next = applyStep(s, m as Extract<BgMove, { t: 'step' }>);
      const used = next.off[s.turn] === CHECKERS ? s.dice.length : 1 + maxPlay(next);
      if (used === target) steps.push(m);
    }
  }
  if (target === 1 && s.dice.length === 2 && s.dice[0] !== s.dice[1]) {
    const big = Math.max(...s.dice);
    if (steps.some((m) => m.t === 'step' && m.die === big)) steps = steps.filter((m) => m.t === 'step' && m.die === big);
  }
  return steps;
}

export function legalMoves(s: BgState): BgMove[] {
  if (winner(s) !== null) return [];
  if (!s.dice) return [{ t: 'roll' }];
  return legalSteps(s);
}

/** Ends the turn if no dice remain or none can be played. */
function maybeEndTurn(s: BgState): BgState {
  if (winner(s) !== null) return { ...s, dice: [] };
  if (s.dice && s.dice.length && legalSteps(s).length) return s;
  return { ...s, turn: (1 - s.turn) as Side, dice: null };
}

export function applyMove(s: BgState, m: BgMove): BgState {
  if (m.t === 'roll') {
    let { dice, rolls } = rollDice(s);
    let turn = s.turn;
    if (!s.started) {
      // Opening roll: one die each, re-roll ties; the higher die moves first using both dice.
      while (dice[0] === dice[1]) ({ dice, rolls } = rollDice({ ...s, rolls }));
      turn = dice[0] > dice[1] ? 0 : 1;
    }
    const playable = dice[0] === dice[1] ? [dice[0], dice[0], dice[0], dice[0]] : dice;
    const next: BgState = { ...s, rolls, turn, dice: playable, rolled: dice, started: true, skipped: null, lastHit: null };
    if (legalSteps(next).length) return next;
    return { ...next, turn: (1 - turn) as Side, dice: null, skipped: { player: turn, dice } };
  }
  return maybeEndTurn(applyStep(s, m));
}

export function winner(s: BgState): Side | null {
  if (s.off[0] === CHECKERS) return 0;
  if (s.off[1] === CHECKERS) return 1;
  return null;
}

/** Total pips each player needs to bear off. */
export function pips(s: BgState, p: Side): number {
  let total = s.bar[p] * 25;
  for (let r = 1; r <= 24; r++) total += own(s, p, r) * r;
  return total;
}

export const toAbs = abs;
