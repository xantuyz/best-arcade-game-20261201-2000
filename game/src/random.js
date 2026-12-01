// Seeded RNG (mulberry32): every run and every staged screenshot scene is repeatable
// from its seed, so the same seed always deals the same waves.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a value in [min, max) from a seeded stream.
export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one entry of an array from a seeded stream.
export function randomChoice(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
