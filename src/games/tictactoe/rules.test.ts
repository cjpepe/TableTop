import assert from 'node:assert/strict';
import { test } from 'vitest';
import { init, applyMove, legalMoves } from './rules';

test('tic-tac-toe rules', () => {

const play = (variant: any, moves: number[]) => moves.reduce((s, m) => applyMove(s, m), init({ variant }));

// Classic: X wins top row
let s = play('classic', [0, 3, 1, 4, 2]);
assert.equal(s.winner, 0); assert.deepEqual(s.winLine, [0, 1, 2]); assert.equal(legalMoves(s).length, 0);

// Classic: draw
s = play('classic', [0, 1, 2, 4, 3, 5, 7, 6, 8]);
assert.equal(s.winner, null); assert.equal(s.full, true);

// Classic: anti-diagonal for O
s = play('classic', [0, 2, 1, 4, 8, 6]);
assert.equal(s.winner, 1); assert.deepEqual(s.winLine, [2, 4, 6]);

// Big: 4 in a column
s = play('big', [0, 1, 4, 2, 8, 3, 12]);
assert.equal(s.winner, 0); assert.deepEqual(s.winLine, [0, 4, 8, 12]);

// Ultimate: first move free (81), then forced to board = local cell
s = play('ultimate', []);
assert.equal(legalMoves(s).length, 81);
s = play('ultimate', [4]); // board 0, cell 4 -> opponent forced to board 4
assert.equal(s.forced, 4);
assert.ok(legalMoves(s).every((m) => Math.floor(m / 9) === 4));
assert.equal(legalMoves(s).length, 9);

// Ultimate: O wins board 0 (middle row), then X sends O to board 0 -> O plays anywhere open
const seq = [0, 3, 27, 4, 36, 5];
s = init({ variant: 'ultimate' });
for (const m of seq) { assert.ok(legalMoves(s).includes(m), `illegal ${m}`); s = applyMove(s, m); }
assert.equal(s.subResults[0], 1);
assert.equal(s.forced, 5);
s = applyMove(s, 45); // X b5c0 -> would send O to board 0, which is decided
assert.equal(s.forced, null);
const moves = legalMoves(s);
assert.ok(moves.every((m) => Math.floor(m / 9) !== 0));
assert.equal(new Set(moves.map((m) => Math.floor(m / 9))).size, 8);
});
