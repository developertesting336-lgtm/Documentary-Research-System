const fs = require("node:fs");
const path = require("node:path");
const { SeededRandom } = require("./SeededRandom");

/**
 * 20 professionally curated dark editorial/cinematic palettes.
 * Deliberately diverse across hues (slate, emerald, burgundy, terracotta,
 * teal, graphite, plum, copper, moss, sapphire, ochre, coral, cobalt, etc.)
 * so consecutive documentaries never fall back to the same blue-and-gold look.
 */
const CURATED_PALETTES = [
  { id: "obsidian-emerald", name: "Obsidian Emerald", bgA: "#050d0b", bgB: "#0c241d", accent: "#34d399", secondary: "#6ee7b7", highlight: "#ecfdf5", shadow: "#020605", topics: ["nature", "finance", "business", "science", "general"] },
  { id: "crimson-graphite", name: "Crimson Graphite", bgA: "#100608", bgB: "#261015", accent: "#f43f5e", secondary: "#fb7185", highlight: "#ffe4e6", shadow: "#060203", topics: ["sports", "history", "general"] },
  { id: "terracotta-bronze", name: "Terracotta Bronze", bgA: "#120a07", bgB: "#2b1710", accent: "#f97316", secondary: "#fdba74", highlight: "#fff7ed", shadow: "#080403", topics: ["history", "nature", "sports", "general"] },
  { id: "violet-dusk", name: "Violet Dusk", bgA: "#0a0614", bgB: "#1c1233", accent: "#a78bfa", secondary: "#e879f9", highlight: "#f5f3ff", shadow: "#040208", topics: ["space", "technology", "science", "general"] },
  { id: "teal-noir", name: "Teal Noir", bgA: "#040d10", bgB: "#0a222a", accent: "#2dd4bf", secondary: "#38bdf8", highlight: "#f0fdfa", shadow: "#020608", topics: ["technology", "science", "space", "general"] },
  { id: "charcoal-coral", name: "Charcoal Coral", bgA: "#0e090a", bgB: "#221618", accent: "#fb7185", secondary: "#fda4af", highlight: "#fff1f2", shadow: "#060304", topics: ["sports", "business", "general"] },
  { id: "moss-amber", name: "Moss Amber", bgA: "#080d06", bgB: "#162411", accent: "#a3e635", secondary: "#fbbf24", highlight: "#f7fee7", shadow: "#030602", topics: ["nature", "sports", "history", "general"] },
  { id: "copper-slate", name: "Copper Slate", bgA: "#0b0908", bgB: "#1e1815", accent: "#e09f6f", secondary: "#f5cba7", highlight: "#fdf2e9", shadow: "#050403", topics: ["history", "business", "finance", "general"] },
  { id: "arctic-steel", name: "Arctic Steel", bgA: "#070b10", bgB: "#13202d", accent: "#7dd3fc", secondary: "#cbd5e1", highlight: "#f8fafc", shadow: "#030508", topics: ["space", "technology", "science", "business"] },
  { id: "plum-rose", name: "Plum Rose", bgA: "#0e0610", bgB: "#241129", accent: "#e879f9", secondary: "#f9a8d4", highlight: "#fdf4ff", shadow: "#060207", topics: ["history", "general", "space"] },
  { id: "jade-mist", name: "Jade Mist", bgA: "#040e0d", bgB: "#0e2926", accent: "#22d3ee", secondary: "#5eead4", highlight: "#ecfeff", shadow: "#020606", topics: ["science", "technology", "nature"] },
  { id: "ochre-umber", name: "Ochre Umber", bgA: "#0e0b06", bgB: "#261e10", accent: "#eab308", secondary: "#fde047", highlight: "#fefce8", shadow: "#060402", topics: ["history", "business", "sports"] },
  { id: "indigo-ice", name: "Indigo Ice", bgA: "#060814", bgB: "#111834", accent: "#818cf8", secondary: "#67e8f9", highlight: "#eef2ff", shadow: "#030308", topics: ["technology", "space", "science"] },
  { id: "burgundy-ivory", name: "Burgundy Ivory", bgA: "#11060a", bgB: "#280f18", accent: "#fda4af", secondary: "#e7d3b4", highlight: "#fff7f2", shadow: "#070204", topics: ["history", "business", "general"] },
  { id: "pine-silver", name: "Pine Silver", bgA: "#050b09", bgB: "#0f211c", accent: "#6ee7b7", secondary: "#cbd5e1", highlight: "#f0fdf4", shadow: "#020504", topics: ["nature", "finance", "business"] },
  { id: "slate-magenta", name: "Slate Magenta", bgA: "#09080f", bgB: "#1b1629", accent: "#f472b6", secondary: "#a78bfa", highlight: "#fdf2f8", shadow: "#040307", topics: ["technology", "sports", "general"] },
  { id: "sandstone-teal", name: "Sandstone Teal", bgA: "#0d0b08", bgB: "#211c14", accent: "#5eead4", secondary: "#e6c88a", highlight: "#faf8f2", shadow: "#060503", topics: ["history", "nature", "general"] },
  { id: "cobalt-mint", name: "Cobalt Mint", bgA: "#040914", bgB: "#0b1e38", accent: "#34d399", secondary: "#60a5fa", highlight: "#f0f9ff", shadow: "#020408", topics: ["business", "technology", "finance", "sports"] },
  { id: "espresso-gold", name: "Espresso Gold", bgA: "#0c0805", bgB: "#21170e", accent: "#f5b971", secondary: "#d4a373", highlight: "#fef6e7", shadow: "#050302", topics: ["history", "business", "sports"] },
  { id: "deep-cosmos", name: "Deep Cosmos", bgA: "#04050f", bgB: "#10132e", accent: "#38bdf8", secondary: "#c084fc", highlight: "#f1f5f9", shadow: "#020206", topics: ["space", "science", "technology"] },
];

const HISTORY_FILE = path.resolve(__dirname, "..", "..", "..", ".tmp", "theme-history.json");

function loadRecentThemeIds() {
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const data = JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8"));
      if (Array.isArray(data)) return data.slice(-3);
    }
  } catch {
    // ignore read errors
  }
  return [];
}

function saveRecentThemeId(themeId) {
  try {
    const dir = path.dirname(HISTORY_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const prev = loadRecentThemeIds();
    const updated = [...prev.filter((id) => id !== themeId), themeId].slice(-3);
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(updated, null, 2), "utf8");
  } catch {
    // ignore write errors
  }
}

function toFullPalette(raw) {
  return {
    id: raw.id,
    name: raw.name,
    primary: raw.accent,
    secondary: raw.secondary,
    accent: raw.accent,
    accentSoft: `${raw.accent}24`,
    glow: `${raw.accent}33`,
    bgA: raw.bgA,
    bgB: raw.bgB,
    text: raw.highlight,
    highlight: raw.highlight,
    shadow: raw.shadow,
    topics: raw.topics,
  };
}

/**
 * Selects a topic-compatible palette deterministically via seed while
 * avoiding the last 3 used themes across different generation jobs.
 */
function selectCuratedPalette({ topic = "general", seed = "framewrite", recordHistory = false } = {}) {
  const rng = new SeededRandom(`theme:${seed}`);
  const recent = recordHistory ? loadRecentThemeIds() : [];
  const topicMatches = CURATED_PALETTES.filter((p) => p.topics.includes(topic));
  const basePool = topicMatches.length >= 4 ? topicMatches : CURATED_PALETTES;
  const freshPool = basePool.filter((p) => !recent.includes(p.id));
  const pool = freshPool.length > 0 ? freshPool : basePool;

  const picked = rng.pick(pool) || CURATED_PALETTES[0];
  if (recordHistory) {
    saveRecentThemeId(picked.id);
  }
  return toFullPalette(picked);
}

module.exports = {
  CURATED_PALETTES,
  selectCuratedPalette,
  toFullPalette,
};
