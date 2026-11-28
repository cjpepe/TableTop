import assert from 'node:assert/strict';
import { test } from 'vitest';
import { init, applyMove, legalMoves, scores, isOver, lineDots, hCount } from './rules';

test('dots and boxes rules', () => {

// Geometry: n=2 -> H=6 horizontal, 6 vertical
assert.equal(hCount(2), 6);
assert.deepEqual(lineDots(2, 0), [0, 0, 0, 1]);
assert.deepEqual(lineDots(2, 5), [2, 1, 2, 2]);
assert.deepEqual(lineDots(2, 6), [0, 0, 1, 0]);
assert.deepEqual(lineDots(2, 11), [1, 2, 2, 2]);

// n=1, 2 players: 4 lines; player who draws the 4th gets the box
let s = init(2, { size: 1 });
assert.equal(legalMoves(s).length, 4);
s = applyMove(s, 0); assert.equal(s.turn, 1);
s = applyMove(s, 1); assert.equal(s.turn, 0);
s = applyMove(s, 2); assert.equal(s.turn, 1);
s = applyMove(s, 3); // P1 closes it
assert.deepEqual(s.boxes, [1]); assert.equal(s.turn, 1); assert.ok(isOver(s));
assert.deepEqual(scores(s), [0, 1]);

// n=2: a middle line closing two boxes at once
s = init(3, { size: 2 });
// Box (0,0) lines: top 0, bottom 2, left 6, right 7.  Box (0,1): top 1, bottom 3, left 7, right 8.
for (const m of [0, 2, 6, 1, 3, 8]) s = applyMove(s, m);
// 6 moves, no boxes, 3 players -> back to player 0
assert.equal(s.turn, 0);
s = applyMove(s, 7); // shared vertical closes both
assert.deepEqual(s.boxes.slice(0, 2), [0, 0]);
assert.equal(s.turn, 0);
assert.deepEqual(scores(s), [2, 0, 0]);

// 4 players wrap around
s = init(4, { size: 3 });
for (let i = 0; i < 4; i++) s = applyMove(s, legalMoves(s)[i * 5]);
assert.equal(s.turn, 0);
});
