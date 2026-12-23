import { Easing, interpolate, spring } from "remotion";

export const SCENE_PALETTES = [
  {
    name: "Midnight Horizon",
    bgA: "#070b1a",
    bgB: "#101b3d",
    accent: "#38bdf8",
    accentSoft: "rgba(56, 189, 248, 0.16)",
    glow: "rgba(79, 70, 229, 0.32)",
    secondary: "#818cf8",
  },
  {
    name: "Warm Archive",
    bgA: "#120c0a",
    bgB: "#261812",
    accent: "#fb923c",
    accentSoft: "rgba(251, 146, 60, 0.16)",
    glow: "rgba(234, 88, 12, 0.28)",
    secondary: "#fcd34d",
  },
  {
    name: "Emerald Atlas",
    bgA: "#061414",
    bgB: "#0f2d2c",
    accent: "#2dd4bf",
    accentSoft: "rgba(45, 212, 191, 0.16)",
    glow: "rgba(16, 185, 129, 0.28)",
    secondary: "#67e8f9",
  },
  {
    name: "Crimson Cinema",
    bgA: "#140914",
    bgB: "#2c122e",
    accent: "#f472b6",
    accentSoft: "rgba(244, 114, 182, 0.16)",
    glow: "rgba(192, 38, 211, 0.26)",
    secondary: "#c084fc",
  },
];

export function getScenePalette(sceneIndex = 0) {
  return SCENE_PALETTES[sceneIndex % SCENE_PALETTES.length];
}

export function computeSpringProgress(frame, fps, delay = 0, damping = 18) {
  return spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: {
      damping,
      stiffness: 95,
      mass: 0.9,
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
    // Default smooth documentary push-in (Ken Burns)
    scale = interpolate(progress, [0, 1], [1.02, 1.15]);
    translateX = interpolate(progress, [0, 1], [-12, 14]);
    translateY = interpolate(progress, [0, 1], [8, -10]);
  }

  return `scale(${scale.toFixed(4)}) translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, 0)`;
}
