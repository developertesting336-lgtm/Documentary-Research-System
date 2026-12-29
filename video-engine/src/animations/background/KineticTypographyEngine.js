const { gsap } = require("gsap");

/**
 * 35 distinct GSAP-driven kinetic typography presets.
 * Preserves Hindi/Devanagari word boundaries (never breaks conjuncts/matras).
 */
const TEXT_ANIMATION_PRESETS = [
  { id: "word-rise", name: "Word-by-word animated entrance" },
  { id: "letter-reveal", name: "Cinematic letter-by-letter reveal" },
  { id: "char-stagger", name: "Character stagger animation" },
  { id: "masked-reveal", name: "Masked text reveal" },
  { id: "blur-sharp", name: "Blur-to-sharp text reveal" },
  { id: "extrude-depth", name: "3D depth extrusion entrance" },
  { id: "particle-form", name: "Particle-to-text formation" },
  { id: "particle-dissolve", name: "Text-to-particle dissolution" },
  { id: "glow-reveal", name: "Glowing text reveal" },
  { id: "metallic-sweep", name: "Metallic text reflection" },
  { id: "light-sweep", name: "Light sweep across typography" },
  { id: "perspective-in", name: "Perspective text entrance" },
  { id: "floating-3d", name: "Floating 3D typography" },
  { id: "scale-settle", name: "Text scale and settle" },
  { id: "elastic-pop", name: "Elastic keyword entrance" },
  { id: "fragment-in", name: "Text fragmentation entrance" },
  { id: "reconstruct", name: "Text reconstruction" },
  { id: "decode-settle", name: "Decode and settle reveal" },
  { id: "gradient-shift", name: "Gradient text animation" },
  { id: "stroke-draw", name: "Stroke drawing accent" },
  { id: "vertical-drop", name: "Vertical text reveal" },
  { id: "horizontal-slide", name: "Horizontal text reveal" },
  { id: "tracking-expand", name: "Cinematic tracking expansion" },
  { id: "underline-sweep", name: "Dynamic underline animation" },
  { id: "highlight-flash", name: "Highlight band animation" },
  { id: "color-transform", name: "Keyword colour transformation" },
  { id: "depth-parallax", name: "Text depth parallax" },
  { id: "wave-text", name: "Wave typography" },
  { id: "morph-scale", name: "Text morphing scale" },
  { id: "cinema-exit", name: "Cinematic text exit" },
  { id: "typewriter", name: "Typewriter cadence" },
  { id: "tunnel-zoom", name: "Perspective tunnel typography" },
  { id: "split-slide", name: "Sliding split-text reveal" },
  { id: "holo-project", name: "Holographic text projection" },
  { id: "numeric-slam", name: "Animated numerical typography" },
];

function containsDevanagari(text) {
  return /[\u0900-\u097F]/.test(String(text || ""));
}

function chooseTextPreset(sceneIndex = 0, seed = "framewrite", text = "") {
  const isHindi = containsDevanagari(text);
  const safePresets = isHindi
    ? TEXT_ANIMATION_PRESETS.filter(
        (p) => p.id !== "letter-reveal" && p.id !== "char-stagger"
      )
    : TEXT_ANIMATION_PRESETS;

  let h = 0;
  const s = `${seed}:txt:${sceneIndex}`;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 37 + s.charCodeAt(i)) >>> 0;
  }
  return safePresets[(h + sceneIndex * 5) % safePresets.length];
}

function sampleWordMotion(presetId, timeSec, wordIndex = 0, baseDelaySec = 0) {
  const delay = baseDelaySec + wordIndex * 0.055;
  const dur = 0.58;
  const state = {
    opacity: 0,
    x: 0,
    y: 34,
    scale: 1,
    rotateDeg: 0,
    blurPx: 0,
  };

  if (presetId === "horizontal-slide" || presetId === "split-slide") {
    state.y = 0;
    state.x = wordIndex % 2 === 0 ? -46 : 46;
  } else if (presetId === "vertical-drop") {
    state.y = -48;
  } else if (presetId === "scale-settle" || presetId === "tunnel-zoom") {
    state.y = 0;
    state.scale = presetId === "tunnel-zoom" ? 1.45 : 0.78;
  } else if (presetId === "elastic-pop" || presetId === "numeric-slam") {
    state.y = 20;
    state.scale = 0.72;
  } else if (presetId === "perspective-in" || presetId === "extrude-depth") {
    state.y = 28;
    state.rotateDeg = wordIndex % 2 === 0 ? -6 : 6;
  } else if (presetId === "blur-sharp" || presetId === "holo-project") {
    state.y = 14;
    state.blurPx = 10;
  } else if (presetId === "fragment-in" || presetId === "reconstruct") {
    state.x = (wordIndex % 3 - 1) * 38;
    state.y = (wordIndex % 2 === 0 ? 1 : -1) * 32;
  } else if (presetId === "wave-text") {
    state.y = 28 + Math.sin(wordIndex * 0.9) * 14;
  }

  const ease =
    presetId === "elastic-pop"
      ? "back.out(1.6)"
      : presetId === "numeric-slam"
        ? "expo.out"
        : presetId === "blur-sharp"
          ? "power2.out"
          : "power3.out";

  const tl = gsap.timeline({ paused: true });
  tl.to(
    state,
    {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      rotateDeg: 0,
      blurPx: 0,
      duration: dur,
      ease,
    },
    Math.max(0, delay)
  );
  tl.time(Math.max(0, timeSec));
  tl.kill();

  return state;
}

module.exports = {
  TEXT_ANIMATION_PRESETS,
  containsDevanagari,
  chooseTextPreset,
  sampleWordMotion,
};
