// Dynamic color palette generator powered by chroma-js.
// Ensures high contrast, smooth perceptual gradients, and unique identities.
const chroma = require("chroma-js");

function safeColor(input, fallback) {
  try {
    return chroma(input).hex();
  } catch {
    return fallback;
  }
}

function ensureDarkBg(color, targetL = 0.04) {
  try {
    const c = chroma(color);
    if (c.luminance() > targetL) {
      return c.set("hsl.l", Math.max(0.03, Math.min(0.11, targetL * 1.4))).hex();
    }
    return c.hex();
  } catch {
    return "#060914";
  }
}

function ensureReadableAccent(color, bgHex, minContrast = 4.2) {
  try {
    let c = chroma(color);
    let tries = 0;
    while (chroma.contrast(c, bgHex) < minContrast && tries < 8) {
      c = c.brighten(0.35);
      tries += 1;
    }
    return c.hex();
  } catch {
    return "#7dd3fc";
  }
}

function hashToHue(seed = "framewrite") {
  let h = 2166136261;
  for (const ch of String(seed)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 360;
}

/**
 * Build a complete perceptual palette from either explicit colors (Gemini / URL)
 * or a deterministic seed hue (no fixed palette list required).
 */
function buildDynamicPalette(raw = {}, seed = "framewrite") {
  const hue = hashToHue(seed);
  const bgA = ensureDarkBg(
    safeColor(raw.bgA, chroma.hsl(hue, 0.45, 0.05).hex()),
    0.035
  );
  const bgB = ensureDarkBg(
    safeColor(raw.bgB, chroma.hsl((hue + 24) % 360, 0.42, 0.11).hex()),
    0.09
  );
  const accent = ensureReadableAccent(
    safeColor(raw.accent, chroma.hsl((hue + 38) % 360, 0.85, 0.62).hex()),
    bgA,
    4.4
  );
  const secondary = ensureReadableAccent(
    safeColor(raw.secondary, chroma.hsl((hue + 148) % 360, 0.72, 0.6).hex()),
    bgA,
    3.6
  );
  const highlight = safeColor(
    raw.highlight,
    chroma.mix(accent, "#ffffff", 0.72, "lab").hex()
  );
  const text = chroma.contrast("#f8fafc", bgA) >= 7 ? "#f8fafc" : "#ffffff";

  // Smooth multi-stop LAB gradient for backgrounds and kinetic typography
  const gradientStops = chroma
    .scale([bgA, bgB, chroma.mix(bgB, accent, 0.25, "lab").hex()])
    .mode("lab")
    .colors(5);

  const textGradient = chroma
    .scale([accent, highlight, secondary])
    .mode("lab")
    .colors(4);

  return {
    id: raw.id || `dynamic-${hue}`,
    name: raw.name || "Dynamic Perceptual Palette",
    bgA,
    bgB,
    accent,
    secondary,
    highlight,
    text,
    accentSoft: chroma(accent).alpha(0.16).css(),
    glow: chroma(accent).alpha(0.28).css(),
    gradientStops,
    textGradient,
  };
}

module.exports = {
  buildDynamicPalette,
  ensureReadableAccent,
};
