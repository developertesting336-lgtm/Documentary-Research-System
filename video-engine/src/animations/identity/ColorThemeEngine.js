const { SeededRandom } = require("../background/SeededRandom");

/**
 * 50 curated professionally-balanced color palettes + programmatic HSL
 * harmonious palette generator (complementary, analogous, triadic,
 * split-complementary, monochromatic).
 * Deliberately spans ALL hue families to avoid repeating blue & gold.
 */
function hslToHex(h, s, l) {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0; let g = 0; let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function makePalette(id, name, bgA, bgB, accent, secondary, highlight, hue, topics) {
  return {
    id,
    name,
    primary: accent,
    secondary,
    accent,
    accentSoft: `${accent}24`,
    glow: `${accent}33`,
    bgA,
    bgB,
    text: highlight,
    highlight,
    shadow: "#030305",
    hue,
    topics,
  };
}

const COLOR_PALETTES = [
  makePalette("red-black-white", "Crimson Noir", "#0b0506", "#230c10", "#ef4444", "#f8fafc", "#ffffff", 0, ["sports", "history", "general"]),
  makePalette("purple-pink-charcoal", "Amethyst Neon", "#0e0a12", "#241530", "#c084fc", "#f472b6", "#fdf4ff", 280, ["technology", "space", "general"]),
  makePalette("emerald-cream-gold", "Emerald Heritage", "#05100c", "#0f2b20", "#34d399", "#e6c88a", "#fef9e7", 155, ["history", "nature", "business"]),
  makePalette("orange-coral-navy", "Sunset Ember", "#0a0e18", "#241614", "#fb923c", "#fb7185", "#fff7ed", 22, ["sports", "business", "general"]),
  makePalette("teal-aqua-white", "Glacier Aqua", "#040f12", "#0b2930", "#2dd4bf", "#67e8f9", "#f0fdfa", 174, ["science", "technology", "nature"]),
  makePalette("burgundy-ivory-brown", "Velvet Archive", "#110708", "#2a1216", "#e11d48", "#d4a373", "#fdf6ec", 346, ["history", "business", "general"]),
  makePalette("yellow-grey-black", "Volt Graphite", "#0d0d0d", "#242214", "#facc15", "#a1a1aa", "#fefce8", 48, ["sports", "business", "technology"]),
  makePalette("sandstone-copper-beige", "Desert Sandstone", "#120c08", "#2b1d14", "#e09f6f", "#f3d5b5", "#fff8ee", 28, ["history", "nature", "general"]),
  makePalette("electric-blue-silver", "Electric Silver", "#050912", "#0f1c36", "#3b82f6", "#cbd5e1", "#f8fafc", 218, ["technology", "business", "space"]),
  makePalette("forest-mint", "Deep Forest Mint", "#040d08", "#0d2417", "#4ade80", "#99f6e4", "#ecfdf5", 142, ["nature", "science", "business"]),
  makePalette("monochrome-bw", "Pure Monochrome", "#080808", "#1f1f1f", "#e5e5e5", "#a3a3a3", "#ffffff", 0, ["history", "general", "business"]),
  makePalette("lavender-pastel", "Lavender Horizon", "#0c0a16", "#1d1836", "#a78bfa", "#93c5fd", "#f5f3ff", 252, ["space", "science", "general"]),
  makePalette("scarlet-gold", "Scarlet Triumph", "#120608", "#2e0e12", "#f43f5e", "#fbbf24", "#fff1f2", 352, ["sports", "history", "general"]),
  makePalette("jade-bronze", "Jade & Bronze", "#050f0d", "#122622", "#10b981", "#c99768", "#ecfdf5", 162, ["history", "nature", "business"]),
  makePalette("plum-copper", "Plum Copper", "#100710", "#261226", "#d946ef", "#e09f6f", "#fdf4ff", 295, ["business", "history", "general"]),
  makePalette("cyan-violet", "Hyper Prism", "#060814", "#121330", "#22d3ee", "#a855f7", "#ecfeff", 190, ["technology", "space", "science"]),
  makePalette("olive-ochre", "Olive Ochre", "#0a0c06", "#1d2210", "#a3e635", "#eab308", "#f7fee7", 80, ["nature", "history", "sports"]),
  makePalette("rose-graphite", "Rose Graphite", "#10090c", "#24171c", "#fb7185", "#cbd5e1", "#fff1f2", 350, ["business", "general", "sports"]),
  makePalette("terracotta-teal", "Terracotta Teal", "#120b08", "#1c1f21", "#f97316", "#2dd4bf", "#fff7ed", 25, ["history", "nature", "general"]),
  makePalette("indigo-coral", "Indigo Coral", "#070816", "#1b1429", "#6366f1", "#fb7185", "#eef2ff", 238, ["technology", "sports", "general"]),
  makePalette("ruby-silver", "Ruby Silver", "#110508", "#280f16", "#fb7185", "#e2e8f0", "#fff1f2", 348, ["sports", "history", "business"]),
  makePalette("amber-obsidian", "Amber Obsidian", "#0e0904", "#24180a", "#f59e0b", "#fde68a", "#fffbeb", 38, ["history", "business", "sports"]),
  makePalette("mint-slate", "Mint Slate", "#060c0c", "#122121", "#5eead4", "#94a3b8", "#f0fdfa", 170, ["science", "technology", "business"]),
  makePalette("cobalt-peach", "Cobalt Peach", "#050a14", "#191824", "#60a5fa", "#fdba74", "#eff6ff", 214, ["business", "sports", "general"]),
  makePalette("magenta-noir", "Magenta Noir", "#10050e", "#280e24", "#ec4899", "#f472b6", "#fdf2f8", 326, ["technology", "sports", "general"]),
  makePalette("pine-cream", "Pine & Cream", "#050c09", "#10211a", "#34d399", "#f5ebd4", "#f0fdf4", 152, ["nature", "history", "business"]),
  makePalette("slate-cyan", "Slate Cyan", "#070b10", "#13202b", "#38bdf8", "#94a3b8", "#f0f9ff", 200, ["technology", "science", "space"]),
  makePalette("wine-champagne", "Wine Champagne", "#100508", "#261016", "#e6c88a", "#be123c", "#faf3e3", 344, ["history", "business", "general"]),
  makePalette("lime-charcoal", "Lime Charcoal", "#090c06", "#1c2410", "#84cc16", "#d4d4d8", "#f7fee7", 86, ["sports", "technology", "nature"]),
  makePalette("steel-amber", "Steel Amber", "#080a0d", "#181d24", "#fbbf24", "#93c5fd", "#fefce8", 44, ["business", "technology", "sports"]),
  makePalette("orchid-teal", "Orchid Teal", "#0d0812", "#172028", "#e879f9", "#2dd4bf", "#fdf4ff", 292, ["science", "space", "technology"]),
  makePalette("bronze-espresso", "Bronze Espresso", "#0e0906", "#241710", "#d4a373", "#f0a36f", "#fff8f0", 30, ["history", "business", "general"]),
  makePalette("sky-indigo", "Sky Indigo", "#050914", "#101b36", "#7dd3fc", "#818cf8", "#f0f9ff", 206, ["space", "technology", "science"]),
  makePalette("coral-charcoal", "Coral Charcoal", "#0f0a0a", "#261918", "#f87171", "#fca5a5", "#fef2f2", 4, ["sports", "business", "general"]),
  makePalette("sage-slate", "Sage Slate", "#080c0a", "#16211c", "#6ee7b7", "#cbd5e1", "#ecfdf5", 158, ["nature", "business", "science"]),
  makePalette("violet-gold", "Royal Violet Gold", "#090612", "#1c132e", "#a78bfa", "#facc15", "#f5f3ff", 262, ["history", "space", "sports"]),
  makePalette("rust-slate", "Rust Slate", "#0e0908", "#261814", "#ea580c", "#94a3b8", "#fff7ed", 20, ["history", "nature", "sports"]),
  makePalette("aqua-indigo", "Aqua Indigo", "#040b12", "#0e1d30", "#22d3ee", "#6366f1", "#ecfeff", 192, ["technology", "science", "space"]),
  makePalette("berry-cream", "Berry Cream", "#10060c", "#26111e", "#f43f5e", "#fde68a", "#fff1f2", 340, ["sports", "business", "general"]),
  makePalette("moss-silver", "Moss Silver", "#070b07", "#142114", "#4ade80", "#cbd5e1", "#f0fdf4", 125, ["nature", "science", "general"]),
  makePalette("charcoal-ice", "Charcoal Ice", "#090a0d", "#181d26", "#93c5fd", "#e2e8f0", "#f8fafc", 212, ["technology", "business", "space"]),
  makePalette("peach-navy", "Peach Navy", "#090c14", "#21191a", "#fdba74", "#60a5fa", "#fff7ed", 32, ["business", "sports", "general"]),
  makePalette("teal-copper", "Teal Copper", "#040d0f", "#142224", "#2dd4bf", "#e09f6f", "#f0fdfa", 176, ["history", "science", "nature"]),
  makePalette("lilac-noir", "Lilac Noir", "#0b0812", "#201730", "#c4b5fd", "#f9a8d4", "#faf5ff", 268, ["space", "general", "technology"]),
  makePalette("crimson-teal", "Crimson Teal", "#100609", "#102124", "#f43f5e", "#2dd4bf", "#fff1f2", 354, ["sports", "technology", "general"]),
  makePalette("gold-forest", "Gold & Forest", "#060c07", "#142416", "#facc15", "#34d399", "#fefce8", 132, ["history", "nature", "sports"]),
  makePalette("silver-violet", "Silver Violet", "#09080f", "#1c192b", "#cbd5e1", "#a78bfa", "#f8fafc", 258, ["technology", "business", "space"]),
  makePalette("burnt-sienna", "Burnt Sienna", "#120806", "#2c1510", "#f97316", "#e6c88a", "#fff7ed", 18, ["history", "nature", "general"]),
  makePalette("cerulean-coral", "Cerulean Coral", "#040c14", "#102130", "#38bdf8", "#fb7185", "#f0f9ff", 202, ["sports", "business", "science"]),
  makePalette("emerald-ice", "Emerald Ice", "#040e0b", "#0d261f", "#34d399", "#7dd3fc", "#ecfdf5", 160, ["science", "technology", "nature"]),
];

/**
 * Generates an unlimited number of harmonious dark cinematic palettes
 * programmatically using HSL color theory.
 */
function generateHarmonicPalette(seed = "hsl", scheme = "split-complementary") {
  const rng = new SeededRandom(`hsl:${seed}:${scheme}`);
  const baseHue = rng.int(0, 359);
  let secondaryHue = (baseHue + 150) % 360;
  if (scheme === "complementary") secondaryHue = (baseHue + 180) % 360;
  else if (scheme === "analogous") secondaryHue = (baseHue + 34) % 360;
  else if (scheme === "triadic") secondaryHue = (baseHue + 120) % 360;
  else if (scheme === "monochromatic") secondaryHue = baseHue;

  const bgA = hslToHex(baseHue, rng.int(24, 42), rng.int(4, 7));
  const bgB = hslToHex(baseHue, rng.int(28, 46), rng.int(11, 16));
  const accent = hslToHex(baseHue, rng.int(68, 86), rng.int(58, 68));
  const secondary = hslToHex(secondaryHue, rng.int(58, 80), rng.int(62, 74));
  const highlight = hslToHex(baseHue, rng.int(25, 45), 95);

  return makePalette(
    `hsl-${scheme}-${baseHue}`,
    `Harmonic ${scheme} (${baseHue}°)`,
    bgA,
    bgB,
    accent,
    secondary,
    highlight,
    baseHue,
    ["general"]
  );
}

module.exports = {
  COLOR_PALETTES,
  generateHarmonicPalette,
  hslToHex,
};
