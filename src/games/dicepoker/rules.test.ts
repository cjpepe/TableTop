import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as D from './rules';

test('dice poker rules', () => {

const empty = Array(13).fill(null);
const sc = (d: number[], box: number, card = empty) => D.boxScore(d, box, card);
assert.equal(sc([3, 3, 3, 2, 1], 2), 9);
assert.equal(sc([3, 3, 3, 2, 1], 6), 12);
assert.equal(sc([3, 3, 2, 2, 1], 6), 0);
assert.equal(sc([4, 4, 4, 4, 1], 7), 17);
assert.equal(sc([2, 2, 3, 3, 3], 8), 25);
assert.equal(sc([2, 2, 2, 2, 2], 8), 0); // not a full house without the joker
assert.equal(sc([1, 2, 3, 4, 6], 9), 30);
assert.equal(sc([3, 4, 5, 6, 6], 9), 30);
assert.equal(sc([1, 2, 3, 5, 6], 9), 0);
assert.equal(sc([2, 3, 4, 5, 6], 10), 40);
assert.equal(sc([1, 2, 3, 4, 6], 10), 0);
assert.equal(sc([6, 6, 6, 6, 6], 11), 50);
assert.equal(sc([6, 5, 4, 3, 1], 12), 19);
// Joker: extra five of a kind with five box = 50
const jcard = empty.slice(); jcard[11] = 50;
assert.equal(sc([2, 2, 2, 2, 2], 8, jcard), 25);
assert.equal(sc([2, 2, 2, 2, 2], 10, jcard), 40);

// Turn flow + holds + determinism
let s = D.init(2, { seed: 11 });
assert.equal(D.isValid(s, { t: 'score', box: 0 }), false); // must roll first
s = D.applyMove(s, { t: 'roll', hold: [false, false, false, false, false] });
const first = s.dice!.slice();
s = D.applyMove(s, { t: 'roll', hold: [true, true, false, false, false] });
assert.equal(s.dice![0], first[0]); assert.equal(s.dice![1], first[1]);
assert.equal(s.rollsLeft, 1);
s = D.applyMove(s, { t: 'roll', hold: [true, true, true, true, true] });
assert.equal(D.isValid(s, { t: 'roll', hold: [false, false, false, false, false] }), false); // no rolls left
s = D.applyMove(s, { t: 'score', box: 12 });
assert.equal(s.turn, 1); assert.equal(s.dice, null); assert.equal(s.rollsLeft, 3);
assert.equal(D.isValid(s, { t: 'score', box: 12 }), false);

// Upper bonus and extra five bonus in totals
const t: D.DicePokerState = { ...D.init(1, { seed: 1 }), cards: [[3, 6, 9, 12, 15, 18, null, null, null, null, null, 50, null]] };
assert.equal(D.upperBonus(t.cards[0]), 35); // exactly 63 earns the bonus
assert.equal(D.total(t, 0), 63 + 50 + 35);
assert.equal(D.upperTotal(t.cards[0]), 63);
});
