import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as U from './rules';

test('royal game of ur rules', () => {

const withDice = (s: U.UrState, roll: number): U.UrState => ({ ...s, dice: [1, 1, 1, 1].map((_, i) => (i < roll ? 1 : 0)) });

let s = U.init({ seed: 5 });
assert.deepEqual(U.legalMoves(s), [{ t: 'roll' }]);

// Roll distribution ~ binomial(4, .5): P(0)=1/16, P(2)=6/16
const counts = [0, 0, 0, 0, 0];
for (let i = 0; i < 16000; i++) {
  const r = U.applyMove({ ...s, rolls: i }, { t: 'roll' });
  counts[r.dice ? U.rollValue(r) : r.skipped!.dice.reduce((a, b) => a + b, 0)]++;
}
assert.ok(counts[0] > 800 && counts[0] < 1200, `0s: ${counts[0]}`);
assert.ok(counts[2] > 5600 && counts[2] < 6400, `2s: ${counts[2]}`);

// Enter with 4 -> lands on rosette 4 -> roll again
s = withDice(U.init({ seed: 1 }), 4);
assert.deepEqual(U.legalMoves(s), [{ t: 'move', from: 0 }]);
s = U.applyMove(s, { t: 'move', from: 0 });
assert.equal(s.turn, 0); assert.ok(s.last!.again);

// Can't land on own piece; capture in shared lane; central rosette is safe
{
  let t: U.UrState = { ...U.init({ seed: 1 }), pos: [[0, 5, 7, 0, 0, 0, 0], [6, 8, 0, 0, 0, 0, 0]] };
  t = withDice(t, 2);
  const froms = U.legalMoves(t).map((m) => (m as any).from).sort();
  // from 0 -> 2 ok; from 5 -> 7 own piece blocked; from 7 -> 9 ok
  assert.deepEqual(froms, [0, 7]);
  t = withDice(t, 1);
  // from 7 -> 8 blocked (opponent on safe rosette); from 5 -> 6 captures; from 0 -> 1 ok
  assert.deepEqual(U.legalMoves(t).map((m) => (m as any).from).sort(), [0, 5]);
  t = U.applyMove(t, { t: 'move', from: 5 });
  assert.deepEqual(t.pos[1], [0, 8, 0, 0, 0, 0, 0]);
  assert.ok(t.last!.captured); assert.equal(t.turn, 1);
}
// Private lanes don't collide: both players can sit on their own position 2
{
  let t: U.UrState = { ...U.init({ seed: 1 }), pos: [[0, 0, 0, 0, 0, 0, 0], [2, 0, 0, 0, 0, 0, 0]] };
  t = U.applyMove(withDice(t, 2), { t: 'move', from: 0 });
  assert.deepEqual(t.pos[1], [2, 0, 0, 0, 0, 0, 0]);
}
// Exact bear-off; win
{
  let t: U.UrState = { ...U.init({ seed: 1 }), pos: [[13, 15, 15, 15, 15, 15, 15], [0, 0, 0, 0, 0, 0, 0]] };
  assert.equal(U.legalMoves(withDice(t, 3)).length, 0);
  t = U.applyMove(withDice(t, 2), { t: 'move', from: 13 });
  assert.equal(U.winner(t), 0);
  assert.equal(U.legalMoves(t).length, 0);
}
// Roll with no legal moves passes the turn
{
  const t: U.UrState = { ...U.init({ seed: 3 }), pos: [[13, 15, 15, 15, 15, 15, 15], [0, 0, 0, 0, 0, 0, 0]] };
  for (let i = 0; i < 30; i++) {
    const r = U.applyMove({ ...t, rolls: i }, { t: 'roll' });
    if (r.dice) assert.ok([1, 2].includes(U.rollValue(r)));
    else { assert.equal(r.turn, 1); assert.ok(r.skipped); }
  }
}
});
