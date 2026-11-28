import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as C from './rules';

const empty = () => Array(64).fill(null) as (C.Piece | null)[];
const at = (r: number, col: number) => r * 8 + col;

test('checkers opening', () => {
  const c = C.init({ forcedCapture: true });
  assert.deepEqual(C.counts(c), [12, 12]);
  // Player 0 opening moves: from row 5, 4 pieces x up to 2 directions = 7 moves
  assert.equal(C.legalMoves(c).length, 7);
  assert.ok(C.legalMoves(c).every((m) => Math.floor(m.from / 8) === 5 && Math.floor(m.to / 8) === 4));
});

test('checkers forced capture and multi-jump', () => {
  const cells = empty();
  cells[at(6, 1)] = { p: 0, k: false };
  cells[at(5, 2)] = { p: 1, k: false };
  cells[at(3, 4)] = { p: 1, k: false };
  cells[at(7, 6)] = { p: 0, k: false }; // a piece that could step but must not (forced)
  cells[at(0, 7)] = { p: 1, k: false };
  let s: C.CheckersState = { cells, turn: 0, forced: true, chain: null, last: null, quiet: 0 };
  assert.deepEqual(C.legalMoves(s), [{ from: at(6, 1), to: at(4, 3) }]);
  s = C.applyMove(s, { from: at(6, 1), to: at(4, 3) });
  assert.equal(s.chain, at(4, 3)); assert.equal(s.turn, 0);
  assert.deepEqual(C.legalMoves(s), [{ from: at(4, 3), to: at(2, 5) }]);
  s = C.applyMove(s, { from: at(4, 3), to: at(2, 5) });
  assert.equal(s.chain, null); assert.equal(s.turn, 1);
  assert.deepEqual(C.counts(s), [2, 1]);
});

test('checkers crowning ends the turn', () => {
  const cells = empty();
  cells[at(2, 1)] = { p: 0, k: false };
  cells[at(1, 2)] = { p: 1, k: false };
  cells[at(1, 4)] = { p: 1, k: false }; // a king at (0,3) could jump this back down
  let s: C.CheckersState = { cells, turn: 0, forced: true, chain: null, last: null, quiet: 0 };
  s = C.applyMove(s, { from: at(2, 1), to: at(0, 3) });
  assert.deepEqual(s.cells[at(0, 3)], { p: 0, k: true });
  assert.equal(s.chain, null); assert.equal(s.turn, 1);
});

test('checkers optional capture allows steps', () => {
  const cells = empty();
  cells[at(6, 1)] = { p: 0, k: false };
  cells[at(5, 2)] = { p: 1, k: false };
  const s: C.CheckersState = { cells, turn: 0, forced: false, chain: null, last: null, quiet: 0 };
  assert.equal(C.legalMoves(s).length, 2); // jump to (4,3) + step to (5,0)
});

test('checkers player with no pieces has no moves', () => {
  const cells = empty();
  cells[at(4, 3)] = { p: 0, k: true };
  const s: C.CheckersState = { cells, turn: 1, forced: true, chain: null, last: null, quiet: 0 };
  assert.equal(C.legalMoves(s).length, 0);
});
