import assert from 'node:assert/strict';
import { test } from 'vitest';
import { resolveColors, PALETTE } from './profiles';

test('resolveColors never repeats a color', () => {

const [blue, red, green, yellow, purple] = PALETTE;
// No clashes: unchanged
assert.deepEqual(resolveColors([blue, red, green]), [blue, red, green]);
// Guest seat 1 default blue vs profile in seat 2 favoring blue: profile keeps blue
assert.deepEqual(resolveColors([blue, blue], [false, true]), [red, blue]);
// Two profiles with the same favorite: earlier seat wins
assert.deepEqual(resolveColors([purple, purple, green], [true, true, false]), [purple, blue, green]);
// Result is always unique
const r = resolveColors([yellow, yellow, yellow, yellow], [true, false, true, false]);
assert.equal(new Set(r).size, 4);
});
