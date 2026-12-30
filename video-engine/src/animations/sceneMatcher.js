/**
 * Analyzes each documentary scene's script fields (title, narration,
 * on_screen_text, visual_suggestion) to pick the best-matching 3D scene
 * variant AND extract real script-driven floating elements (stats, years,
 * and key concept labels).
 */

const VARIANT_RULES = [
  {
    variant: 3, // 4-Arm Spiral Galaxy Nebula
    name: "galaxy",
    keywords: [
      "space", "nasa", "moon", "apollo", "mars", "rocket", "orbit", "planet",
      "galaxy", "star", "universe", "cosmos", "satellite", "launch", "astronaut",
      "solar", "mission", "telescope", "gravity", "horizon",
    ],
  },
  {
    variant: 5, // Diagonal 3D Double Helix
    name: "helix",
    keywords: [
      "dna", "gene", "bio", "health", "medical", "medicine", "cell", "life",
      "human", "body", "science", "lab", "research", "molecule", "protein",
      "evolution", "organic", "nature", "climate", "energy", "water",
    ],
  },
  {
    variant: 0, // Quantum Neural Globe (synapse network)
    name: "neural-globe",
    keywords: [
      "ai", "artificial", "intelligence", "neural", "brain", "chatgpt", "llm",
      "model", "prompt", "conversation", "machine", "learning", "deep", "smart",
      "global", "world", "earth", "internet", "web", "search", "google", "network",
      "connect", "connected", "online", "cloud", "people", "million", "billion",
    ],
  },
  {
    variant: 4, // 3D Topographic Wave Ocean
    name: "wave-terrain",
    keywords: [
      "data", "analytics", "chart", "graph", "growth", "grow", "revenue",
      "market", "finance", "business", "economy", "metric", "trend", "wave",
      "signal", "sound", "audio", "frequency", "flow", "scale", "surge", "impact",
    ],
  },
  {
    variant: 2, // Geodesic Hypercube Cathedral
    name: "hypercube",
    keywords: [
      "security", "secure", "privacy", "trust", "encrypt", "block", "shield",
      "protect", "safe", "architecture", "structure", "foundation", "system",
      "framework", "verified", "fact", "truth", "core", "layer", "protocol",
    ],
  },
  {
    variant: 1, // Cyber Torus Knot Matrix
    name: "torus-knot",
    keywords: [
      "code", "coding", "api", "software", "app", "server", "database", "tech",
      "technology", "engineer", "algorithm", "compute", "chip", "processor",
      "digital", "build", "create", "product", "feature", "workflow", "automate",
    ],
  },
  {
    variant: 6, // Gyroscopic Astrolabe Rings
    name: "astrolabe",
    keywords: [
      "history", "time", "year", "century", "era", "origin", "story", "journey",
      "begin", "past", "future", "legacy", "timeline", "chapter", "first",
      "transform", "shift", "change", "decade", "milestone", "clock",
    ],
  },
  {
    variant: 7, // Hyperspace Wormhole Warp Tunnel
    name: "wormhole",
    keywords: [
      "fast", "speed", "instant", "warp", "portal", "breakthrough", "next",
      "beyond", "leap", "revolution", "tomorrow", "ahead", "discover", "explore",
      "vision", "end", "conclusion", "final", "summary", "imagine",
    ],
  },
];

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "over", "under",
  "about", "your", "their", "there", "these", "those", "when", "where", "which",
  "while", "what", "will", "would", "could", "should", "have", "has", "had",
  "been", "being", "were", "was", "are", "not", "but", "you", "they", "them",
  "its", "our", "out", "all", "can", "how", "more", "most", "some", "such",
  "than", "then", "very", "just", "like", "also", "even", "only", "much",
  "many", "each", "every", "across", "through", "between", "within", "without",
  "using", "used", "make", "makes", "made", "scene", "shot", "wide", "close",
  "visual", "camera", "zoom", "slow", "fade", "shows", "show", "text", "screen",
]);

function getSceneCombinedText(scene) {
  return [
    scene?.section_title || "",
    scene?.on_screen_text || "",
    scene?.narration || "",
    scene?.visual_suggestion || "",
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * Picks the best-matching 3D scene variant (0..7) for a scene based on its script text.
 * Falls back to sceneIndex % 8 when there are no strong keyword matches.
 */
export function matchSceneVariant(scene, sceneIndex = 0) {
  const text = getSceneCombinedText(scene);
  if (!text.trim()) {
    return { variant: sceneIndex % 8, themeKey: "default", score: 0 };
  }

  let best = null;
  for (const rule of VARIANT_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      const regex = new RegExp(`\\b${kw}`, "i");
      if (regex.test(text)) {
        // Weight title/on-screen matches slightly higher
        const inTitle = new RegExp(`\\b${kw}`, "i").test(
          `${scene?.section_title || ""} ${scene?.on_screen_text || ""}`
        );
        score += inTitle ? 2.5 : 1;
      }
    }
    if (!best || score > best.score) {
      best = { variant: rule.variant, themeKey: rule.name, score };
    }
  }

  if (!best || best.score === 0) {
    return { variant: sceneIndex % 8, themeKey: "default", score: 0 };
  }
  return best;
}

/**
 * Extracts real numbers/years/percentages and short key concept labels
 * from the scene's script so the video displays script-specific elements.
 */
export function extractScriptElements(scene) {
  const narration = String(scene?.narration || "");
  const title = String(scene?.section_title || "");
  const onScreen = String(scene?.on_screen_text || "");

  // 1. Extract a standout stat/number/year if mentioned in narration or on-screen text
  const statRegex =
    /(?:\$|€|£|₹)?\b(?:\d{3}0s\b|\d{1,4})(?:[.,]\d+)?(?:\s?(?:%|percent|billion|million|thousand|x|k|m|b|km|ms|hrs?|years?|days?))?\b/gi;
  const rawStats = `${onScreen} ${narration}`.match(statRegex) || [];
  const filteredStats = rawStats
    .map((s) => s.trim())
    .filter((s) => {
      // Ignore tiny single digits unless they carry a unit/symbol
      if (/^\d$/.test(s)) return false;
      return true;
    });

  // Deduplicate keeping order
  const primaryStat = filteredStats[0] || null;

  // 2. Extract 3 clean meaningful keywords from title/on-screen/narration
  const sourceWords = `${title} ${onScreen} ${narration}`
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()) && !/^\d+$/.test(w));

  const seen = new Set();
  const keywords = [];
  for (const w of sourceWords) {
    const key = w.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    keywords.push(w.toUpperCase());
    if (keywords.length >= 3) break;
  }

  return {
    primaryStat,
    keywords,
  };
}
