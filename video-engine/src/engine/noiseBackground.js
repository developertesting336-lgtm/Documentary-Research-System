// Deterministic simplex-noise procedural atmosphere for Canvas 2D.
// Produces unique flowing aurora/contour fields per seed and mood.
const { createNoise2D } = require("simplex-noise");

function mulberry32(seedNum) {
  let a = seedNum >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (const ch of String(str || "framewrite")) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const noiseCache = new Map();

function getNoise(seedKey) {
  if (!noiseCache.has(seedKey)) {
    if (noiseCache.size > 24) noiseCache.clear();
    noiseCache.set(seedKey, createNoise2D(mulberry32(hashSeed(seedKey))));
  }
  return noiseCache.get(seedKey);
}

function hexAlpha(hex, aHex) {
  return typeof hex === "string" && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex + aHex : hex;
}

function drawNoiseBackdrop(ctx, { time = 0, palette, seed = "fw", step = 80, mood = "cinematic" }) {
  const noise2D = getNoise(`${seed}:${mood}`);
  const speed = mood === "urgent" || mood === "energetic" ? 0.24 : mood === "calm" ? 0.08 : 0.14;
  const freq = mood === "technical" ? 0.0022 : 0.0014;
  const t = time * speed;

  ctx.save();
  ctx.lineWidth = 1.6;
  // Soft organic ribbon contours driven by simplex noise
  for (let row = 0; row < 10; row += 1) {
    const baseY = 90 + row * 98;
    const isAccent = row % 2 === 0;
    ctx.strokeStyle = hexAlpha(isAccent ? palette.accent : palette.secondary, row % 3 === 0 ? "30" : "1a");
    ctx.beginPath();
    for (let x = 0; x <= 1920; x += step) {
      const n = noise2D(x * freq + t, row * 0.42 + t * 0.6);
      const y = baseY + n * 76;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle flowing flow-field ticks near screen edges (leaves center clean for text)
  const cols = Math.floor(1920 / (step * 1.8));
  const rows = Math.floor(1080 / (step * 1.8));
  ctx.lineWidth = 1.2;
  for (let c = 0; c <= cols; c += 1) {
    for (let r = 0; r <= rows; r += 1) {
      const x = c * step * 1.8;
      const y = r * step * 1.8;
      // Keep center quiet for crisp typography
      const dx = (x - 960) / 760;
      const dy = (y - 540) / 420;
      const edgeWeight = Math.min(1, Math.max(0, dx * dx + dy * dy - 0.35));
      if (edgeWeight < 0.15) continue;

      const angle = noise2D(x * 0.0018 + t * 0.9, y * 0.0018 - t * 0.5) * Math.PI * 2;
      const len = 18 + edgeWeight * 24;
      ctx.strokeStyle = hexAlpha((c + r) % 2 === 0 ? palette.highlight : palette.accent, edgeWeight > 0.6 ? "34" : "1c");
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

module.exports = {
  drawNoiseBackdrop,
};
