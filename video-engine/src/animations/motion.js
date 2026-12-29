import { Easing, interpolate, spring } from "remotion";

/**
 * Curated film-grade cinematic color palettes (inspired by Netflix, Apple,
 * and prestige documentary color grading — deep shadows, muted highlights,
 * zero harsh neon).
 * Each VIDEO picks ONE theme randomly (via render.js) and keeps all scenes
 * inside that video 100% consistent.
 */
export const VIDEO_THEMES = [
  {
    id: "midnight-sapphire",
    name: "Midnight Sapphire",
    bgA: "#040712",
    bgB: "#0c1730",
    accent: "#7dd3fc",
    accentSoft: "rgba(125, 211, 252, 0.13)",
    glow: "rgba(56, 189, 248, 0.2)",
    secondary: "#a5b4fc",
    highlight: "#e0f2fe",
  },
  {
    id: "nocturne-teal",
    name: "Nocturne Teal & Amber",
    bgA: "#05090f",
    bgB: "#0d1d29",
    accent: "#5eead4",
    accentSoft: "rgba(94, 234, 212, 0.13)",
    glow: "rgba(45, 212, 191, 0.18)",
    secondary: "#f5b971",
    highlight: "#e6fffb",
  },
  {
    id: "obsidian-champagne",
    name: "Obsidian Champagne",
    bgA: "#080706",
    bgB: "#1a1612",
    accent: "#e6c88a",
    accentSoft: "rgba(230, 200, 138, 0.13)",
    glow: "rgba(217, 179, 108, 0.2)",
    secondary: "#c9a87c",
    highlight: "#faf3e3",
  },
  {
    id: "dusk-violet",
    name: "Dusk Violet",
    bgA: "#080612",
    bgB: "#17102c",
    accent: "#c4b5fd",
    accentSoft: "rgba(196, 181, 253, 0.13)",
    glow: "rgba(139, 92, 246, 0.2)",
    secondary: "#e9a8f2",
    highlight: "#f3e8ff",
  },
  {
    id: "nordic-slate",
    name: "Nordic Slate",
    bgA: "#06090e",
    bgB: "#131d2b",
    accent: "#93c5fd",
    accentSoft: "rgba(147, 197, 253, 0.12)",
    glow: "rgba(100, 149, 237, 0.18)",
    secondary: "#cbd5e1",
    highlight: "#f1f5f9",
  },
  {
    id: "bordeaux-velvet",
    name: "Bordeaux Velvet",
    bgA: "#0e0508",
    bgB: "#240d16",
    accent: "#f2a2ae",
    accentSoft: "rgba(242, 162, 174, 0.13)",
    glow: "rgba(190, 75, 95, 0.2)",
    secondary: "#e8a87c",
    highlight: "#fff1f2",
  },
  {
    id: "forest-mist",
    name: "Deep Forest Mist",
    bgA: "#050b09",
    bgB: "#0f221d",
    accent: "#6ee7b7",
    accentSoft: "rgba(110, 231, 183, 0.12)",
    glow: "rgba(16, 185, 129, 0.18)",
    secondary: "#99f6e4",
    highlight: "#ecfdf5",
  },
  {
    id: "copper-dusk",
    name: "Copper Dusk",
    bgA: "#0c0705",
    bgB: "#22140e",
    accent: "#f0a36f",
    accentSoft: "rgba(240, 163, 111, 0.13)",
    glow: "rgba(217, 119, 68, 0.2)",
    secondary: "#f7d0a3",
    highlight: "#fff7ed",
  },
];

export const UNIFIED_PALETTE = VIDEO_THEMES[0];
export const SCENE_PALETTES = VIDEO_THEMES;

function hashString(str) {
  let h = 0;
  const s = String(str || "framewrite");
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function resolveVideoTheme(script) {
  const custom = script?.custom_palette;
  if (
    custom &&
    typeof custom === "object" &&
    /^#[0-9a-fA-F]{6}$/.test(custom.bgA || "") &&
    /^#[0-9a-fA-F]{6}$/.test(custom.bgB || "") &&
    /^#[0-9a-fA-F]{6}$/.test(custom.accent || "") &&
    /^#[0-9a-fA-F]{6}$/.test(custom.secondary || "")
  ) {
    return {
      id: custom.id || "ai-biography",
      name: custom.name || "AI Biography Theme",
      bgA: custom.bgA,
      bgB: custom.bgB,
      accent: custom.accent,
      accentSoft: custom.accentSoft || `${custom.accent}24`,
      glow: custom.glow || `${custom.accent}36`,
      secondary: custom.secondary,
      highlight: /^#[0-9a-fA-F]{6}$/.test(custom.highlight || "")
        ? custom.highlight
        : "#f8fafc",
    };
  }

  const requested = String(script?.theme_id || script?.theme || "").trim().toLowerCase();
  if (requested) {
    const match = VIDEO_THEMES.find(
      (t) => t.id === requested || t.name.toLowerCase() === requested
    );
    if (match) return match;
  }
  const idx = hashString(script?.title || script?.website_url || "framewrite") % VIDEO_THEMES.length;
  return VIDEO_THEMES[idx];
}

export function getScenePalette(_sceneIndex = 0, theme = null) {
  return theme || UNIFIED_PALETTE;
}

export function computeSpringProgress(frame, fps, delay = 0, damping = 16) {
  return spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: {
      damping,
      stiffness: 110,
      mass: 0.85,
    },
  });
}

/**
 * Converts descriptive camera_movement strings from the documentary JSON
 * into continuous scale/translate transforms for the scene backdrop.
 */
export function getCameraTransform(frame, durationInFrames, cameraMovement = "") {
  const progress = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });

  const movement = String(cameraMovement || "").toLowerCase();

  let scale = 1.06;
  let translateX = 0;
  let translateY = 0;

  if (movement.includes("zoom out") || movement.includes("pull back")) {
    scale = interpolate(progress, [0, 1], [1.18, 1.02]);
    translateY = interpolate(progress, [0, 1], [-14, 8]);
  } else if (movement.includes("pan left")) {
    scale = 1.14;
    translateX = interpolate(progress, [0, 1], [42, -42]);
  } else if (movement.includes("pan right")) {
    scale = 1.14;
    translateX = interpolate(progress, [0, 1], [-42, 42]);
  } else if (movement.includes("tilt up") || movement.includes("rise")) {
    scale = 1.14;
    translateY = interpolate(progress, [0, 1], [34, -34]);
  } else if (movement.includes("tilt down")) {
    scale = 1.14;
    translateY = interpolate(progress, [0, 1], [-34, 34]);
  } else {
    scale = interpolate(progress, [0, 1], [1.02, 1.14]);
    translateX = interpolate(progress, [0, 1], [-10, 12]);
    translateY = interpolate(progress, [0, 1], [6, -8]);
  }

  return `scale(${scale.toFixed(4)}) translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, 0)`;
}
