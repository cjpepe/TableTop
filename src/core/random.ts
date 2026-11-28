/** Small seeded PRNG (mulberry32). Returns floats in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Random numbers for the game's nth dice roll. Keyed by (seed, n) so replaying a saved
 * game's history reproduces every roll exactly. Changing this changes the dice in every
 * saved game (random.test.ts pins the current output).
 */
export function rollStream(seed: number, n: number): () => number {
  return rng(seed ^ Math.imul(n + 1, 0x9e3779b1));
}

/** One six-sided die from a random stream. */
export const d6 = (rand: () => number) => 1 + Math.floor(rand() * 6);

/** A fresh random seed, for GameModule.prepareOptions. */
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/** Fisher-Yates shuffle (returns a new array). */
export function shuffle<T>(items: T[], rand: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
