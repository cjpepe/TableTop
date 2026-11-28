import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as R from './rules';

test('nine men’s morris rules', () => {

// Geometry
assert.equal(R.POINTS.length, 24);
assert.equal(new Set(R.POINTS.map((p) => p.join())).size, 24);
assert.equal(R.MILLS.length, 16);
const edges = R.NEIGHBORS.reduce((a, n) => a + n.length, 0) / 2;
assert.equal(edges, 32);
for (const [i, ns] of R.NEIGHBORS.entries()) for (const n of ns) assert.ok(R.NEIGHBORS[n].includes(i));

let s = R.init({ flying: true });
assert.equal(R.legalMoves(s).length, 24);

// P0 places 0,1,2 (top outer row) forming a mill; P1 places elsewhere
const seq: R.MorrisMove[] = [
  { t: 'place', to: 0 }, { t: 'place', to: 8 },
  { t: 'place', to: 1 }, { t: 'place', to: 9 },
  { t: 'place', to: 2 },
];
for (const m of seq) s = R.applyMove(s, m);
assert.equal(s.removing, true); assert.equal(s.turn, 0);
assert.deepEqual(R.legalMoves(s).map((m) => (m as any).at).sort(), [8, 9]);
s = R.applyMove(s, { t: 'remove', at: 9 });
assert.equal(s.turn, 1); assert.equal(R.onBoard(s, 1), 1);

// Protected mill pieces
{
  const board: (0 | 1 | null)[] = Array(24).fill(null);
  board[0] = board[1] = board[2] = 1; board[10] = 1; // 1 has a mill and one free piece
  board[12] = board[14] = board[20] = 0;
  let t: R.MorrisState = { board, inHand: [0, 0], turn: 0, removing: true, flying: true, last: null, quiet: 0 };
  assert.deepEqual(R.legalMoves(t).map((m) => (m as any).at), [10]);
  board[10] = null; // all of 1's pieces in mills -> may take any
  t = { ...t, board };
  assert.equal(R.legalMoves(t).length, 3);
}
// Flying with 3, and loss below 3
{
  const board: (0 | 1 | null)[] = Array(24).fill(null);
  board[0] = board[12] = board[20] = 0;
  board[3] = board[5] = board[7] = board[15] = 1;
  const t: R.MorrisState = { board, inHand: [0, 0], turn: 0, removing: false, flying: true, last: null, quiet: 0 };
  assert.equal(R.legalMoves(t).length, 3 * 17);
  const nofly = { ...t, flying: false };
  assert.ok(R.legalMoves(nofly).length < 10);
  const lost = { ...t, board: board.map((v, i) => (i === 20 ? null : v)) };
  assert.equal(R.outcome(lost), 1);
}
// Blocked -> loses
{
  const board: (0 | 1 | null)[] = Array(24).fill(null);
  board[0] = 0; board[1] = 1; board[7] = 1; board[2] = 0; board[3] = 1; board[9] = 1; board[23] = 0; board[15] = 1; board[22] = 1; board[16] = 1;
  // 0 at 0: neighbours 1,7 blocked. 0 at 2: neighbours 1,3 blocked. 0 at 23: neighbours 16, 22, 15 blocked
  const t: R.MorrisState = { board, inHand: [0, 0], turn: 0, removing: false, flying: false, last: null, quiet: 0 };
  assert.equal(R.outcome(t), 1);
}
});
