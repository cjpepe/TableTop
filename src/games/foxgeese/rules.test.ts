import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as F from './rules';

test('fox and geese rules', () => {

const at = (r: number, c: number) => r * 7 + c;
assert.equal(F.POINTS.length, 33);
assert.equal(F.init({ geese: 13 }).geese.length, 13);
assert.equal(F.init({ geese: 17 }).geese.length, 17);

let s = F.init({ geese: 13 });
assert.equal(s.turn, F.GEESE);
// Geese never move backward (down)
for (const m of F.legalMoves(s)) assert.ok(Math.floor(m.to / 7) <= Math.floor(m.from / 7));

// Fox single + multi jump
{
  const t: F.FoxState = { geese: [at(3, 2), at(5, 2), at(6, 3), at(6, 4), at(5, 4)], fox: at(3, 3), turn: F.FOX, chain: false, captured: 0, last: null, quiet: 0 };
  const jumps = F.legalMoves(t).filter((m) => Math.abs(m.to - m.from) === 2 || Math.abs(m.to - m.from) === 14);
  assert.deepEqual(jumps, [{ from: at(3, 3), to: at(3, 1) }]);
  let u = F.applyMove(t, { from: at(3, 3), to: at(3, 1) });
  assert.equal(u.geese.length, 4); assert.equal(u.captured, 1);
  assert.equal(u.chain, false); assert.equal(u.turn, F.GEESE); // (3,1): neighbours have no geese to jump
}
{
  // Chain: jump (2,3)->... fox at (2,2), geese at (3,2) and (5,2): jump to (4,2), then over (5,2) to (6,2)
  const t: F.FoxState = { geese: [at(3, 2), at(5, 2), at(6, 4), at(5, 4), at(4, 6), at(4, 5)], fox: at(2, 2), turn: F.FOX, chain: false, captured: 0, last: null, quiet: 0 };
  let u = F.applyMove(t, { from: at(2, 2), to: at(4, 2) });
  assert.equal(u.chain, true); assert.equal(u.turn, F.FOX);
  assert.deepEqual(F.legalMoves(u), [{ from: at(4, 2), to: at(6, 2) }]);
  u = F.applyMove(u, { from: at(4, 2), to: at(6, 2) });
  assert.equal(u.captured, 2); assert.equal(u.turn, F.GEESE);
}
// Trapped fox -> geese win
{
  // Fox at arm tip (0,2): neighbours (0,3) and (1,2); blocked with backing geese so no jumps
  const t: F.FoxState = { geese: [at(0, 3), at(0, 4), at(1, 2), at(2, 2)], fox: at(0, 2), turn: F.FOX, chain: false, captured: 0, last: null, quiet: 0 };
  assert.equal(F.outcome(t), F.GEESE);
}
// Too few geese -> fox wins
{
  const t: F.FoxState = { geese: [at(6, 2), at(6, 3), at(6, 4)], fox: at(3, 3), turn: F.GEESE, chain: false, captured: 10, last: null, quiet: 0 };
  assert.equal(F.outcome(t), F.FOX);
}
});
