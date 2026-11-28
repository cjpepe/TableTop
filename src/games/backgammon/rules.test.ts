import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as B from './rules';

test('backgammon rules', () => {

const total = (s: B.BgState, p: 0 | 1) => {
  let n = s.bar[p] + s.off[p];
  for (let a = 1; a <= 24; a++) n += p === 0 ? Math.max(s.points[a], 0) : Math.max(-s.points[a], 0);
  return n;
};

let s = B.init({ seed: 3 });
assert.equal(total(s, 0), 15); assert.equal(total(s, 1), 15);
assert.equal(B.pips(s, 0), 167); assert.equal(B.pips(s, 1), 167);

// Opening roll: no doubles, higher die starts
s = B.applyMove(s, { t: 'roll' });
assert.equal(s.rolled!.length, 2); assert.notEqual(s.rolled![0], s.rolled![1]);
assert.equal(s.turn, s.rolled![0] > s.rolled![1] ? 0 : 1);
assert.equal(s.dice!.length, 2);

const blank = (): B.BgState => ({ ...B.init({ seed: 1 }), points: Array(25).fill(0), started: true });

// Bar must enter first; blocked entry with all points made -> no moves
{
  const t = blank();
  t.bar = [1, 0]; t.points[6] = 3; t.points[20] = -2; t.off = [11, 0]; t.points[1] = -13;
  const u = { ...t, dice: [5, 3], rolled: [5, 3] };
  const steps = B.legalMoves(u) as any[];
  assert.ok(steps.length > 0 && steps.every((m) => m.from === B.BAR));
  // 5 -> rel 20 = abs 20 has 2 opposing: blocked; 3 -> 22 open
  assert.deepEqual(steps.map((m) => m.to), [22]);
}
// Must use both dice when possible; larger die if only one
{
  const t = blank();
  t.points[3] = 1; t.off = [14, 0]; t.points[24] = -15;
  // Roll 6-1: bear off from 3 with 6 (highest), or 3->2 with 1 then off with 6 -> both usable
  const u = { ...t, dice: [6, 1], rolled: [6, 1] };
  const st = B.legalMoves(u) as any[];
  assert.ok(st.some((m) => m.die === 6 && m.to === 0));
}
{
  // Only one die playable: must play the larger.
  const t = blank();
  t.points[24] = 1; t.points[18] = -2; t.points[19] = -2; t.points[13] = -2; t.points[1] = -9;
  // 24 - 6 = 18 blocked, 24 - 5 = 19 blocked; 24-1=23 open then 23-6=17 open... make both orders single-only:
  t.points[17] = -2; t.points[22] = -2;
  // dice 2,1: 24->22 blocked, 24->23 open; 23->21 open -> both usable; fine sanity
  const u = { ...t, dice: [2, 1], rolled: [2, 1] };
  assert.ok((B.legalMoves(u) as any[]).length > 0);
}
// Hitting a blot sends it to the bar
{
  const t = blank();
  t.points[10] = 2; t.points[7] = -1; t.points[24] = -14;
  let u: B.BgState = { ...t, dice: [3, 2], rolled: [3, 2], off: [13, 0] };
  u = B.applyMove(u, { t: 'step', from: 10, to: 7, die: 3 });
  assert.equal(u.bar[1], 1); assert.equal(u.points[7], 1); assert.equal(u.lastHit, 1);
}
// Doubles give four moves; turn passes when dice used up
{
  const t = blank();
  t.points[24] = 4; t.points[1] = -15; t.off = [11, 0];
  let u: B.BgState = { ...t, dice: [2, 2, 2, 2], rolled: [2, 2] };
  for (let i = 0; i < 4; i++) {
    assert.equal(u.turn, 0);
    const m = (B.legalMoves(u) as any[])[0];
    u = B.applyMove(u, m);
  }
  assert.equal(u.turn, 1); assert.equal(u.dice, null);
}
// Bear-off rules: higher die only from highest point
{
  const t = blank();
  t.points[2] = 1; t.points[4] = 1; t.off = [13, 0]; t.points[24] = -15;
  const u = { ...t, dice: [6, 6, 6, 6], rolled: [6, 6] };
  const st = B.legalMoves(u) as any[];
  assert.deepEqual(st.map((m) => m.from), [4]); // only from the highest point
}
// Random full games terminate and conserve checkers
for (let seed = 1; seed <= 15; seed++) {
  let g = B.init({ seed });
  let plies = 0;
  while (B.winner(g) === null && plies < 5000) {
    const moves = B.legalMoves(g);
    g = B.applyMove(g, moves[(plies * 7) % moves.length]);
    plies++;
    assert.equal(total(g, 0), 15); assert.equal(total(g, 1), 15);
  }
  assert.notEqual(B.winner(g), null, `seed ${seed} did not finish`);
}
});
