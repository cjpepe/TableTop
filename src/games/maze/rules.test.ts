import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as M from './rules';

test('maze rules', () => {

for (const n of [8, 12, 16, 20]) {
  for (let seed = 1; seed <= 20; seed++) {
    const cells = M.generate(n, seed * 7919);
    // Deterministic
    assert.deepEqual(cells, M.generate(n, seed * 7919));
    // Passages are symmetric and never leave the grid
    let edges = 0;
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n), c = i % n;
      for (const d of M.DIRS) {
        if (!(cells[i] & d.bit)) continue;
        const nr = r + d.dr, nc = c + d.dc;
        assert.ok(nr >= 0 && nr < n && nc >= 0 && nc < n, 'passage off grid');
        assert.ok(cells[nr * n + nc] & d.opp, 'asymmetric passage');
        edges++;
      }
    }
    // Perfect maze: spanning tree -> exactly n*n-1 passages
    assert.equal(edges / 2, n * n - 1);
    // Exit reachable from start
    assert.ok(M.pathWithin(cells, n, M.startCell(n), M.exitCell(n), n * n));
  }
}
// Different seeds -> different mazes
assert.notDeepEqual(M.generate(12, 1), M.generate(12, 2));

// pathWithin respects the step limit and walls
const cells = M.generate(8, 42);
const s = M.startCell(8);
const full = M.pathWithin(cells, 8, s, M.exitCell(8), 64)!;
assert.ok(full.length >= 14); // at least Manhattan distance
assert.equal(M.pathWithin(cells, 8, s, full[5], 4), null);
assert.deepEqual(M.pathWithin(cells, 8, s, full[3], 4), full.slice(0, 4));

// State flow
let st = M.init(3, { size: 8, fog: false, seed: 5 });
st = M.applyMove(st, { ms: 30000, rank: 1 });
st = M.applyMove(st, { ms: null, rank: null });
assert.equal(M.isOver(st), false);
st = M.applyMove(st, { ms: 25000, rank: 1 });
assert.equal(M.isOver(st), true);
assert.equal(M.formatTime(83456), '1:23.4');
});
