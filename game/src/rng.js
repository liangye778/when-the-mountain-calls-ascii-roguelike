// Seeded randomness: one seed string decides the whole pass, the quest and
// every placement, so a run can be shared and replayed from its seed alone.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text || 'MOUNTAIN');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seedText) {
  let a = hashSeed(seedText) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle: (arr) => {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

export function randomSeedText() {
  const words = ['PINE', 'WOLF', 'TARN', 'GALE', 'BELL', 'SNOW', 'RIDGE', 'EMBER', 'FROST', 'GOAT'];
  const n = Math.floor(Math.random() * 900 + 100);
  return `${words[Math.floor(Math.random() * words.length)]}-${n}`;
}
