import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as F from './rules';

test('six-dice combos', () => {
  assert.deepEqual(F.sixDiceCombo([3, 4, 2, 3, 4, 2]), { name: 'Three pairs', points: 1500 });
  assert.ok(F.hasScore([3, 4, 2, 3, 4, 2]));
  assert.deepEqual(F.sixDiceCombo([1, 2, 3, 4, 5, 6]), { name: 'Straight', points: 1500 });
  assert.deepEqual(F.sixDiceCombo([2, 2, 2, 6, 6, 6]), { name: 'Two triplets', points: 2500 });
  assert.deepEqual(F.sixDiceCombo([4, 4, 4, 4, 6, 6]), { name: 'Four of a kind + a pair', points: 1500 });
  assert.equal(F.sixDiceCombo([2, 2, 3, 4, 6, 6]), null);
  assert.equal(F.sixDiceCombo([2, 2, 3, 3, 4]), null);
});

test('farkle rules', () => {

// Scoring
const cases: [number[], number][] = [
  [[1], 100], [[5], 50], [[1, 5], 150], [[2], 0], [[1, 2], 0],
  [[1, 1, 1], 1000], [[2, 2, 2], 200], [[6, 6, 6], 600], [[5, 5, 5], 500],
  [[3, 3, 3, 3], 1000], [[4, 4, 4, 4, 4], 2000], [[2, 2, 2, 2, 2, 2], 3000],
  [[1, 2, 3, 4, 5, 6], 1500], [[2, 2, 3, 3, 4, 4], 1500], [[2, 2, 2, 3, 3, 3], 2500],
  [[2, 2, 2, 2, 3, 3], 1500], [[1, 1, 1, 1], 1100], // three 1s + single 1 beats four-of-a-kind
  [[1, 1, 1, 5], 1050], [[2, 2, 2, 5], 250], [[2, 2, 2, 3], 0],
  [[1, 1, 1, 1, 1, 1], 3000], [[1, 1, 5, 5, 6, 6], 1500],
];
for (const [dice, want] of cases) assert.equal(F.scoreDice(dice), want, `score ${dice}`);

assert.equal(F.hasScore([2, 3, 4, 6]), false);
assert.equal(F.hasScore([2, 3, 4, 6, 6, 6]), true);
assert.equal(F.hasScore([2, 2, 3, 3, 4, 4]), true);
assert.equal(F.hasScore([5]), true);

// Determinism: same seed + same moves -> same dice
const a = F.applyMove(F.init(2, { target: 1000, seed: 123 }), { t: 'roll', keep: [] });
const b = F.applyMove(F.init(2, { target: 1000, seed: 123 }), { t: 'roll', keep: [] });
assert.deepEqual(a.dice, b.dice);
assert.equal(a.dice.length, 6);
assert.ok(a.dice.every((d) => d >= 1 && d <= 6));

// Dice distribution sanity
const counts = [0, 0, 0, 0, 0, 0, 0];
let s = F.init(1, { target: 1e9, seed: 99 });
for (let i = 0; i < 2000; i++) {
  const t = F.applyMove({ ...s, rolls: i, phase: 'start' }, { t: 'roll', keep: [] });
  for (const d of t.dice) counts[d]++;
}
for (let f = 1; f <= 6; f++) assert.ok(counts[f] > 1700 && counts[f] < 2300, `face ${f}: ${counts[f]}`);

// Play a scripted turn: force dice, keep, bank
let st: F.FarkleState = { ...F.init(2, { target: 1000, seed: 1 }), phase: 'rolled', dice: [1, 1, 1, 2, 3, 5], rolls: 1 };
assert.equal(F.isValid(st, { t: 'bank', keep: [3] }), false); // a 2 alone doesn't score
assert.equal(F.isValid(st, { t: 'bank', keep: [0, 1, 2, 5] }), true);
st = F.applyMove(st, { t: 'bank', keep: [0, 1, 2, 5] });
assert.deepEqual(st.scores, [1050, 0]);
// Reached target -> final round, player 1 gets one turn
assert.deepEqual(st.finalRound, { by: 0, turnsLeft: 1 });
assert.equal(st.turn, 1); assert.equal(st.over, false);
// Player 1 farkles -> game over, player 0 wins
st = { ...st, phase: 'farkled', dice: [2, 3, 4, 6] };
st = F.applyMove(st, { t: 'end' });
assert.equal(st.over, true);
assert.deepEqual(F.winners(st), [0]);

// Hot dice: keep all remaining scoring dice -> roll 6
let h: F.FarkleState = { ...F.init(2, { target: 5000, seed: 7 }), phase: 'rolled', dice: [1, 5], rolls: 3, turnPoints: 400 };
h = F.applyMove(h, { t: 'roll', keep: [0, 1] });
assert.equal(h.dice.length, 6); assert.equal(h.hotDice, true); assert.equal(h.turnPoints, 550);
});
