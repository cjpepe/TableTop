import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as S from './rules';

test('sprouts rules', () => {

// Two spots side by side
let s: S.SproutsState = { spots: [[30, 50], [70, 50]], degree: [0, 0], lines: [], turn: 0, playerCount: 2, stuck: null };

// Straight line A-B is fine; new spot at the middle
const straight: S.Pt[] = [[30, 50], [40, 50], [50, 50], [60, 50], [70, 50]];
assert.equal(S.lineProblem(s, 0, 1, straight), null);
s = S.applyMove(s, { t: 'draw', from: 0, to: 1, path: straight });
assert.equal(s.spots.length, 3);
assert.deepEqual(s.spots[2], [50, 50]);
assert.deepEqual(s.degree, [1, 1, 2]);
assert.equal(s.turn, 1);

// A line crossing it is rejected
const crossing: S.Pt[] = [[30, 50], [30, 30], [55, 30], [55, 70], [70, 70], [70, 50]];
assert.equal(S.lineProblem(s, 0, 1, crossing), 'Lines can’t cross.');

// Going around the outside is fine
const around: S.Pt[] = [[30, 50], [30, 30], [70, 30], [70, 50]];
assert.equal(S.lineProblem(s, 0, 1, around), null);

// Through a spot is rejected
const through: S.Pt[] = [[30, 50], [50, 50.5], [50, 30], [70, 30], [70, 50]];
assert.notEqual(S.lineProblem(s, 0, 1, through), null);

// Self crossing rejected (figure-8 from A to B)
const eight: S.Pt[] = [[30, 50], [30, 20], [45, 35], [45, 20], [30, 35], [25, 45], [20, 60], [40, 80], [70, 80], [70, 50]];
assert.equal(S.lineProblem(s, 0, 1, eight), 'Your line can’t cross itself.');

// Loop from a spot back to itself
const loop: S.Pt[] = [[30, 50], [20, 40], [15, 50], [20, 60], [30, 50]];
assert.equal(S.lineProblem(s, 0, 0, loop), null);
s = S.applyMove(s, { t: 'draw', from: 0, to: 0, path: loop });
assert.equal(s.degree[0], 3);
assert.equal(S.lineProblem(s, 0, 1, around), 'That spot already has 3 lines.');

// Obvious end: one spot with one life left
const end: S.SproutsState = { spots: [[10, 10], [20, 20]], degree: [3, 2], lines: [], turn: 1, playerCount: 2, stuck: null };
assert.equal(S.obviouslyOver(end), true);
assert.equal(S.loser(end), 1);
// Stuck declaration
const st = S.applyMove({ ...end, degree: [2, 2] }, { t: 'stuck' });
assert.equal(S.loser(st), 1);
// Initial layout
const i3 = S.init(2, { spots: 3 });
assert.equal(i3.spots.length, 3);
assert.ok(i3.spots.every(([x, y]) => x > 10 && x < 90 && y > 10 && y < 90));
});
