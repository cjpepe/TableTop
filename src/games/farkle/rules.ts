/**
 * Farkle with common modern scoring. Dice come from a seeded RNG keyed by
 * (seed, roll number) so replaying history reproduces every roll exactly.
 */
import { d6, rollStream } from '../../core/random';

export interface FarkleOptions {
  target: number;
  seed: number;
}

export type FarkleMove =
  | { t: 'roll'; keep: number[] }   // keep = indexes into `dice` to set aside before rolling the rest
  | { t: 'bank'; keep: number[] }
  | { t: 'end' };                   // acknowledge a farkle, pass the dice

export type Phase = 'start' | 'rolled' | 'farkled';

export interface FarkleState {
  target: number;
  seed: number;
  scores: number[];
  turn: number;
  rolls: number;
  phase: Phase;
  /** Dice currently in play (last roll). */
  dice: number[];
  /** Dice set aside this turn, in groups as kept. */
  kept: number[][];
  turnPoints: number;
  /** Set when someone reaches the target: who did it, and how many other turns remain. */
  finalRound: { by: number; turnsLeft: number } | null;
  over: boolean;
  /** Last turn outcome for strip messages. */
  lastEvent: { player: number; kind: 'bank' | 'farkle'; points: number } | null;
  /** True right after keeping all six dice (hot dice) and before rolling them. */
  hotDice: boolean;
}

// ---------- scoring ----------

function nOfKind(n: number, face: number): number {
  if (n === 3) return face === 1 ? 1000 : face * 100;
  return n === 4 ? 1000 : n === 5 ? 2000 : 3000;
}

/** Best score that uses *every* die in `faces`, or 0 if some die doesn't score. */
export function scoreDice(faces: number[]): number {
  if (!faces.length) return 0;
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const f of faces) counts[f]++;
  const best = bestAll(counts, faces.length);
  return best > 0 ? best : 0;
}

function bestAll(counts: number[], total: number): number {
  if (total === 0) return 0;
  let best = -Infinity;

  if (total === 6) {
    const groups = counts.slice(1).filter((c) => c > 0).sort((a, b) => a - b);
    if (groups.length === 6) best = Math.max(best, 1500);                         // straight
    if (groups.length === 3 && groups.every((c) => c === 2)) best = Math.max(best, 1500); // three pairs
    if (groups.length === 2 && groups[0] === 3 && groups[1] === 3) best = Math.max(best, 2500); // two triplets
    if (groups.length === 2 && groups[0] === 2 && groups[1] === 4) best = Math.max(best, 1500); // four + pair
  }

  for (let f = 1; f <= 6; f++) {
    const c = counts[f];
    if (!c) continue;
    for (let n = 3; n <= c; n++) {
      counts[f] -= n;
      best = Math.max(best, nOfKind(n, f) + bestAll(counts, total - n));
      counts[f] += n;
    }
    if (f === 1 || f === 5) {
      counts[f]--;
      best = Math.max(best, (f === 1 ? 100 : 50) + bestAll(counts, total - 1));
      counts[f]++;
    }
  }
  return best;
}

/**
 * A combo that needs all six dice (straight, three pairs, etc.), if the roll is one.
 * These are easy to miss since no single die scores on its own.
 */
export function sixDiceCombo(dice: number[]): { name: string; points: number } | null {
  if (dice.length !== 6) return null;
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const f of dice) counts[f]++;
  const groups = counts.slice(1).filter((c) => c > 0).sort((a, b) => a - b).join(',');
  const name =
    groups === '1,1,1,1,1,1' ? 'Straight'
    : groups === '2,2,2' ? 'Three pairs'
    : groups === '3,3' ? 'Two triplets'
    : groups === '2,4' ? 'Four of a kind + a pair'
    : null;
  return name ? { name, points: scoreDice(dice) } : null;
}

/** Whether any subset of the roll scores (otherwise it's a farkle). */
export function hasScore(dice: number[]): boolean {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const f of dice) counts[f]++;
  if (counts[1] || counts[5] || counts.some((c) => c >= 3)) return true;
  // Six-dice combos without 1s, 5s or triples: three pairs.
  return dice.length === 6 && counts.filter((c) => c === 2).length === 3;
}

// ---------- dice ----------

function roll(seed: number, rollNo: number, count: number): number[] {
  const rand = rollStream(seed, rollNo);
  return Array.from({ length: count }, () => d6(rand));
}

// ---------- game ----------

export function init(playerCount: number, o: FarkleOptions): FarkleState {
  return {
    target: o.target,
    seed: o.seed,
    scores: Array(playerCount).fill(0),
    turn: 0,
    rolls: 0,
    phase: 'start',
    dice: [],
    kept: [],
    turnPoints: 0,
    finalRound: null,
    over: false,
    lastEvent: null,
    hotDice: false,
  };
}

/** Score of the selected dice, or 0 if the selection is empty/invalid. */
export function selectionScore(s: FarkleState, keep: number[]): number {
  if (!keep.length || new Set(keep).size !== keep.length) return 0;
  if (keep.some((i) => i < 0 || i >= s.dice.length)) return 0;
  return scoreDice(keep.map((i) => s.dice[i]));
}

export function isValid(s: FarkleState, m: FarkleMove): boolean {
  if (s.over) return false;
  if (m.t === 'end') return s.phase === 'farkled';
  if (s.phase === 'farkled') return false;
  if (s.phase === 'start') return m.t === 'roll' && m.keep.length === 0;
  return selectionScore(s, m.keep) > 0;
}

/** Ends the current player's turn and advances, handling the final round. */
function endTurn(s: FarkleState, scores: number[], event: FarkleState['lastEvent']): FarkleState {
  const n = scores.length;
  let finalRound = s.finalRound;
  let over = false;
  if (finalRound) {
    finalRound = { ...finalRound, turnsLeft: finalRound.turnsLeft - 1 };
    over = finalRound.turnsLeft <= 0;
  } else if (scores[s.turn] >= s.target) {
    finalRound = { by: s.turn, turnsLeft: n - 1 };
    over = n === 1;
  }
  return {
    ...s,
    scores,
    turn: (s.turn + 1) % n,
    phase: 'start',
    dice: [],
    kept: [],
    turnPoints: 0,
    finalRound,
    over,
    lastEvent: event,
    hotDice: false,
  };
}

export function applyMove(s: FarkleState, m: FarkleMove): FarkleState {
  if (m.t === 'end') return endTurn(s, s.scores, { player: s.turn, kind: 'farkle', points: s.turnPoints });

  const gained = s.phase === 'rolled' ? selectionScore(s, m.keep) : 0;
  const turnPoints = s.turnPoints + gained;
  const keptFaces = m.keep.map((i) => s.dice[i]);
  const kept = keptFaces.length ? [...s.kept, keptFaces] : s.kept;

  if (m.t === 'bank') {
    const scores = s.scores.slice();
    scores[s.turn] += turnPoints;
    return endTurn(s, scores, { player: s.turn, kind: 'bank', points: turnPoints });
  }

  // Roll: remaining dice, or all six again after hot dice.
  const remaining = s.phase === 'start' ? 6 : s.dice.length - m.keep.length;
  const hot = remaining === 0;
  const dice = roll(s.seed, s.rolls, hot ? 6 : remaining);
  return {
    ...s,
    rolls: s.rolls + 1,
    dice,
    kept: hot ? [] : kept,
    turnPoints,
    phase: hasScore(dice) ? 'rolled' : 'farkled',
    hotDice: hot,
    lastEvent: s.phase === 'start' ? null : s.lastEvent,
  };
}

export function winners(s: FarkleState): number[] {
  const best = Math.max(...s.scores);
  return s.scores.flatMap((v, i) => (v === best ? [i] : []));
}
