/**
 * Deterministic seeded PRNG (Mulberry32) so preview and final MP4 export
 * produce identical animations for the same seed, and different combinations
 * for different seeds.
 */
function hashSeed(input) {
  const str = String(input ?? "framewrite-seed");
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

class SeededRandom {
  constructor(seed) {
    this.seed = typeof seed === "number" && Number.isFinite(seed)
      ? seed >>> 0
      : hashSeed(seed);
    this.state = this.seed || 0x9e3779b9;
  }

  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  pick(array) {
    if (!Array.isArray(array) || array.length === 0) return undefined;
    return array[Math.floor(this.next() * array.length)];
  }

  shuffle(array) {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  child(salt) {
    return new SeededRandom(`${this.seed}:${salt}`);
  }
}

function generateVideoSeed() {
  return Math.floor(Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
}

module.exports = {
  SeededRandom,
  hashSeed,
  generateVideoSeed,
};
