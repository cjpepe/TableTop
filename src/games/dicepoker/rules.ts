import { rng } from '../../core/random';

/**
 * Dice Poker: the classic 13-box five-dice scorecard game.
 * Each turn: up to three rolls (holding any dice between rolls), then fill one empty box.
 */
export const BOXES = [
  'Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes',
  '3 of a kind', '4 of a kind', 'Full house', 'Small straight', 'Large straight', 'Five of a kind', 'Chance',
] as const;
export const UPPER = 6;
export const FIVE = 11;
const UPPER_BONUS_AT = 63;
const UPPER_BONUS = 35;
const EXTRA_FIVE_BONUS = 100;

export interface DicePokerOptions {
  seed: number;
}

export type DicePokerMove = { t: 'roll'; hold: boolean[] } | { t: 'score'; box: number };

export interface DicePokerState {
  seed: number;
  rolls: number;
  cards: (number | null)[][];
  /** Extra five-of-a-kind bonuses per player (100 each). */
  bonus: number[];
  turn: number;
  dice: number[] | null;
  rollsLeft: number;
  last: { player: number; box: number; points: number } | null;
}

export function init(playerCount: number, o: DicePokerOptions): DicePokerState {
  return {
    seed: o.seed,
    rolls: 0,
    cards: Array.from({ length: playerCount }, () => Array(BOXES.length).fill(null)),
    bonus: Array(playerCount).fill(0),
    turn: 0,
    dice: null,
    rollsLeft: 3,
    last: null,
  };
}

const sum = (d: number[]) => d.reduce((a, b) => a + b, 0);
const counts = (d: number[]) => {
  const c = [0, 0, 0, 0, 0, 0, 0];
  for (const f of d) c[f]++;
  return c;
};
const hasRun = (d: number[], len: number) => {
  const set = new Set(d);
  for (let start = 1; start + len - 1 <= 6; start++) {
    if (Array.from({ length: len }, (_, k) => start + k).every((f) => set.has(f))) return true;
  }
  return false;
};

export const isFiveOfAKind = (d: number[]) => counts(d).some((c) => c === 5);

/**
 * Points the dice would score in `box` for this card. An extra five-of-a-kind
 * (five box already scored 50) acts as a joker: full house and straights score in full.
 */
export function boxScore(d: number[], box: number, card: (number | null)[]): number {
  const c = counts(d);
  const joker = isFiveOfAKind(d) && card[FIVE] === 50;
  if (box < UPPER) return c[box + 1] * (box + 1);
  switch (box) {
    case 6: return c.some((n) => n >= 3) ? sum(d) : 0;
    case 7: return c.some((n) => n >= 4) ? sum(d) : 0;
    case 8: return joker || (c.includes(3) && c.includes(2)) ? 25 : 0;
    case 9: return joker || hasRun(d, 4) ? 30 : 0;
    case 10: return joker || hasRun(d, 5) ? 40 : 0;
    case 11: return isFiveOfAKind(d) ? 50 : 0;
    default: return sum(d);
  }
}

export function upperTotal(card: (number | null)[]): number {
  return card.slice(0, UPPER).reduce<number>((a, b) => a + (b ?? 0), 0);
}
export const upperBonus = (card: (number | null)[]) => (upperTotal(card) >= UPPER_BONUS_AT ? UPPER_BONUS : 0);
export const UPPER_TARGET = UPPER_BONUS_AT;

export function total(s: DicePokerState, p: number): number {
  const card = s.cards[p];
  return card.reduce<number>((a, b) => a + (b ?? 0), 0) + upperBonus(card) + s.bonus[p];
}

export const isOver = (s: DicePokerState) => s.cards.every((card) => card.every((v) => v !== null));
export const round = (s: DicePokerState) => Math.min(BOXES.length, s.cards[s.turn].filter((v) => v !== null).length + 1);

export function isValid(s: DicePokerState, m: DicePokerMove): boolean {
  if (isOver(s)) return false;
  if (m.t === 'roll') {
    return s.rollsLeft > 0 && Array.isArray(m.hold) && m.hold.length === 5 && (s.dice !== null || m.hold.every((h) => !h));
  }
  return s.dice !== null && Number.isInteger(m.box) && m.box >= 0 && m.box < BOXES.length && s.cards[s.turn][m.box] === null;
}

export function applyMove(s: DicePokerState, m: DicePokerMove): DicePokerState {
  if (m.t === 'roll') {
    // Each die slot draws from its own stream, so holding dice doesn't change the others.
    const dice = Array.from({ length: 5 }, (_, i) =>
      s.dice && m.hold[i] ? s.dice[i] : 1 + Math.floor(rng(s.seed ^ Math.imul(s.rolls * 5 + i + 1, 0x9e3779b1))() * 6));
    return { ...s, dice, rolls: s.rolls + 1, rollsLeft: s.rollsLeft - 1 };
  }
  const d = s.dice!;
  const card = s.cards[s.turn].slice();
  const points = boxScore(d, m.box, card);
  const bonus = s.bonus.slice();
  if (isFiveOfAKind(d) && s.cards[s.turn][FIVE] === 50) bonus[s.turn] += EXTRA_FIVE_BONUS;
  card[m.box] = points;
  const cards = s.cards.slice();
  cards[s.turn] = card;
  return {
    ...s,
    cards,
    bonus,
    turn: (s.turn + 1) % s.cards.length,
    dice: null,
    rollsLeft: 3,
    last: { player: s.turn, box: m.box, points },
  };
}

export function winners(s: DicePokerState): number[] {
  const totals = s.cards.map((_, p) => total(s, p));
  const best = Math.max(...totals);
  return totals.flatMap((t, i) => (t === best ? [i] : []));
}
