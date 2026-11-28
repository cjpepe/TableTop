import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as K from './rules';

test('mancala rules', () => {

const total = (s: K.MancalaState) => s.pits.reduce((a, b) => a + b, 0);

let s = K.init({ seeds: 4 });
assert.equal(total(s), 48);
assert.deepEqual(K.legalMoves(s), [0, 1, 2, 3, 4, 5]);

// Pit 2 has 4 seeds -> sows 3,4,5,6(store) -> go again
s = K.applyMove(s, 2);
assert.deepEqual(s.sown, [3, 4, 5, 6]);
assert.equal(s.again, true); assert.equal(s.turn, 0); assert.equal(s.pits[6], 1);

// Skips opponent store: player 0 pit 5 with 13 seeds goes all the way round
{
  const pits = Array(14).fill(0); pits[5] = 13; pits[10] = 1;
  let t: K.MancalaState = { pits, turn: 0, sown: [], last: null, captured: 0, again: false, over: false };
  t = K.applyMove(t, 5);
  assert.ok(!t.sown.includes(13));
  assert.equal(t.sown.length, 13);
  // 13 seeds from pit 5: 6,7..12 (7), skip 13, 0..5 (6) -> last lands in pit 5 (was emptied -> now 1): capture opposite 7
  assert.equal(t.captured, 2); // opposite(5)=7 received 1 seed during the lap -> 1 + capturing seed
}
// Capture: last seed in own empty pit with seeds opposite
{
  const pits = Array(14).fill(0); pits[0] = 2; pits[2] = 0; pits[10] = 5; pits[8] = 1;
  let t: K.MancalaState = { pits, turn: 0, sown: [], last: null, captured: 0, again: false, over: false };
  t = K.applyMove(t, 0); // sows 1, 2 -> pit 2 empty before, opposite(2)=10 has 5
  assert.equal(t.captured, 6);
  assert.equal(t.pits[6], 6); assert.equal(t.pits[2], 0); assert.equal(t.pits[10], 0);
  assert.equal(t.turn, 1);
}
// Game end sweeps remaining seeds to owners
{
  const pits = Array(14).fill(0); pits[5] = 1; pits[6] = 10; pits[8] = 3; pits[13] = 7;
  let t: K.MancalaState = { pits, turn: 0, sown: [], last: null, captured: 0, again: false, over: false };
  t = K.applyMove(t, 5); // into store, player 0 row empty -> over
  assert.equal(t.over, true);
  assert.deepEqual(K.scores(t), [11, 10]);
  assert.equal(K.legalMoves(t).length, 0);
}
});
