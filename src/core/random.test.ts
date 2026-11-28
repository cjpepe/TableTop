import { expect, test } from 'vitest';
import * as farkle from '../games/farkle/rules';
import * as dicepoker from '../games/dicepoker/rules';
import * as backgammon from '../games/backgammon/rules';
import * as ur from '../games/ur/rules';

// Saved games replay their moves, so the dice for a given seed must never change.
// If one of these fails, every in-progress save of that game would get different dice:
// bump that game's `version` (see GameModule) instead of updating the numbers.
test('dice for a given seed are stable', () => {
  const seed = 12345;

  const f = farkle.applyMove(farkle.init(2, { target: 5000, seed }), { t: 'roll', keep: [] });
  expect(f.dice).toEqual([1, 1, 2, 4, 5, 5]);

  let d = dicepoker.applyMove(dicepoker.init(2, { seed }), { t: 'roll', hold: [false, false, false, false, false] });
  expect(d.dice).toEqual([1, 4, 6, 3, 4]);
  d = dicepoker.applyMove(d, { t: 'roll', hold: [true, false, true, false, false] });
  expect(d.dice).toEqual([1, 5, 6, 3, 4]);

  const b = backgammon.applyMove(backgammon.init({ seed }), { t: 'roll' });
  expect(b.rolled).toEqual([3, 4]);
  expect(b.rolls).toBe(4);

  const u = ur.applyMove(ur.init({ seed }), { t: 'roll' });
  expect(u.dice).toEqual([1, 1, 1, 0]);
});
