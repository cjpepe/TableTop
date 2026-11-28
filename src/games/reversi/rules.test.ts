import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as R from './rules';

test('reversi opening and flips', () => {
  let r = R.init();
  // Standard opening: 4 legal moves for first player: d3(19), c4(26), f5(37), e6(44)
  assert.deepEqual(R.legalMoves(r).sort((a, b) => a - b), [19, 26, 37, 44]);
  r = R.applyMove(r, 19); // d3 flips d4 (27)
  assert.deepEqual(r.flipped, [27]);
  assert.deepEqual(R.scores(r), [4, 1]);
  assert.equal(r.turn, 1);
});

test('reversi ends when nobody can move', () => {
  const cells: (0 | 1 | null)[] = Array(64).fill(null);
  cells[0] = 0; cells[1] = 1;
  cells[10] = 1; cells[18] = 0;
  let s: R.ReversiState = { cells, turn: 0, last: null, flipped: [], skipped: null, over: false };
  assert.ok(R.legalMoves(s).includes(2));
  s = R.applyMove(s, 2); // flips b1 and c2
  assert.deepEqual(s.flipped.sort(), [1, 10]);
  assert.equal(s.over, true); // no discs left for player 1
});

test('reversi skips a player with no move', () => {
  const cells: (0 | 1 | null)[] = Array(64).fill(null);
  cells[0] = 0; cells[1] = 1; // row: 0 1 _
  cells[56] = 0; cells[57] = 1; cells[58] = 1; // row 8: 0 1 1 _
  let s: R.ReversiState = { cells, turn: 0, last: null, flipped: [], skipped: null, over: false };
  s = R.applyMove(s, 2);
  assert.equal(s.skipped, 1);
  assert.equal(s.turn, 0);
  assert.equal(s.over, false);
});
