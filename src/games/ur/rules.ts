import { rng } from '../../core/random';

/**
 * Royal Game of Ur (Finkel rules). Each player's pieces follow a 14-square path:
 *   1-4   own private lane, 5-12 shared middle lane, 13-14 own private lane, 15 = borne off.
 * Position 0 = waiting to enter. Rosettes at 4, 8 (shared, safe) and 14.
 */
export type Side = 0 | 1;

export const PIECES = 7;
export const HOME = 15;
export const ROSETTES = new Set([4, 8, 14]);
export const SAFE = 8;
export const isShared = (p: number) => p >= 5 && p <= 12;

export interface UrOptions {
  seed: number;
}

export type UrMove = { t: 'roll' } | { t: 'move'; from: number };

export interface UrState {
  seed: number;
  rolls: number;
  pos: [number[], number[]];
  turn: Side;
  /** Dice from the current roll (four 0/1 values), or null before rolling. */
  dice: number[] | null;
  /** Why the turn ended without moving, for the strip ("Rolled 0" / "No moves"). */
  skipped: { player: Side; reason: string; dice: number[] } | null;
  last: { player: Side; from: number; to: number; captured: boolean; again: boolean } | null;
}

export function init(o: UrOptions): UrState {
  return {
    seed: o.seed,
    rolls: 0,
    pos: [Array(PIECES).fill(0), Array(PIECES).fill(0)],
    turn: 0,
    dice: null,
    skipped: null,
    last: null,
  };
}

export const rollValue = (s: UrState) => (s.dice ? s.dice.reduce((a, b) => a + b, 0) : 0);

/** Distinct starting positions the current player can move from with the current roll. */
function movesFrom(s: UrState): number[] {
  const roll = rollValue(s);
  if (!s.dice || roll === 0) return [];
  const mine = s.pos[s.turn], theirs = s.pos[1 - s.turn];
  const froms = [...new Set(mine.filter((p) => p < HOME))];
  return froms.filter((from) => {
    const to = from + roll;
    if (to > HOME) return false;
    if (to === HOME) return true;
    if (mine.includes(to)) return false;
    if (to === SAFE && theirs.includes(SAFE)) return false;
    return true;
  });
}

export function legalMoves(s: UrState): UrMove[] {
  if (winner(s) !== null) return [];
  if (!s.dice) return [{ t: 'roll' }];
  return movesFrom(s).map((from) => ({ t: 'move', from }));
}

export function applyMove(s: UrState, m: UrMove): UrState {
  const other = (1 - s.turn) as Side;
  if (m.t === 'roll') {
    const rand = rng(s.seed ^ Math.imul(s.rolls + 1, 0x9e3779b1));
    const dice = Array.from({ length: 4 }, () => (rand() < 0.5 ? 1 : 0));
    const rolled: UrState = { ...s, rolls: s.rolls + 1, dice, skipped: null };
    if (movesFrom(rolled).length) return rolled;
    // Nothing to do: the turn passes immediately (dice stay visible).
    const reason = rollValue(rolled) === 0 ? 'Rolled 0' : 'No moves';
    return { ...rolled, turn: other, dice: null, skipped: { player: s.turn, reason, dice }, last: s.last };
  }

  const to = m.from + rollValue(s);
  const pos: [number[], number[]] = [s.pos[0].slice(), s.pos[1].slice()];
  pos[s.turn][pos[s.turn].indexOf(m.from)] = to;
  let captured = false;
  if (isShared(to)) {
    const hit = pos[other].indexOf(to);
    if (hit >= 0) {
      pos[other][hit] = 0;
      captured = true;
    }
  }
  const again = ROSETTES.has(to);
  return {
    ...s,
    pos,
    dice: null,
    turn: again ? s.turn : other,
    skipped: null,
    last: { player: s.turn, from: m.from, to, captured, again },
  };
}

export function winner(s: UrState): Side | null {
  if (s.pos[0].every((p) => p === HOME)) return 0;
  if (s.pos[1].every((p) => p === HOME)) return 1;
  return null;
}

export const borneOff = (s: UrState, p: Side) => s.pos[p].filter((x) => x === HOME).length;
