import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as M from './rules';

test('memory rules', () => {

for (const grid of ['small', 'medium', 'large'] as const) {
  const s = M.init(2, { grid, seed: 42 });
  const { cols, rows } = M.GRIDS[grid];
  assert.equal(s.cards.length, cols * rows);
  // Every symbol appears exactly twice
  const counts = new Map<number, number>();
  for (const c of s.cards) counts.set(c, (counts.get(c) ?? 0) + 1);
  assert.ok([...counts.values()].every((v) => v === 2));
  assert.equal(counts.size, (cols * rows) / 2);
  // Deterministic
  assert.deepEqual(s.cards, M.init(2, { grid, seed: 42 }).cards);
}
assert.notDeepEqual(M.init(2, { grid: 'large', seed: 1 }).cards, M.init(2, { grid: 'large', seed: 2 }).cards);

let s = M.init(2, { grid: 'small', seed: 7 });
const a = 0;
const pair = s.cards.findIndex((c, i) => i !== a && c === s.cards[a]);
const other = s.cards.findIndex((c, i) => i !== a && c !== s.cards[a]);

// Miss -> both up, only CONTINUE legal, then turn passes
s = M.applyMove(s, a);
s = M.applyMove(s, other);
assert.deepEqual(M.legalMoves(s), [M.CONTINUE]);
assert.equal(s.turn, 0);
s = M.applyMove(s, M.CONTINUE);
assert.equal(s.turn, 1); assert.deepEqual(s.up, []);

// Match -> owned, same player goes again
s = M.applyMove(s, a);
assert.ok(!M.legalMoves(s).includes(a));
s = M.applyMove(s, pair);
assert.equal(s.owner[a], 1); assert.equal(s.owner[pair], 1);
assert.equal(s.turn, 1);
assert.deepEqual(M.scores(s), [0, 1]);

// Play out the whole game by always matching
while (!M.isOver(s)) {
  const i = s.owner.findIndex((o) => o === null);
  const j = s.cards.findIndex((c, k) => k !== i && c === s.cards[i]);
  s = M.applyMove(M.applyMove(s, i), j);
}
assert.deepEqual(M.scores(s), [0, 8]);
assert.deepEqual(M.legalMoves(s), []);
});
