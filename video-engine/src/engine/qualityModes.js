// Three selectable rendering quality modes with adaptive GPU settings.
// Advanced features are never removed; they adapt and fall back safely.

const QUALITY_MODES = {
  standard: {
    id: "standard",
    label: "Standard",
    description: "Optimized lightweight 2D + procedural motifs (fast on integrated GPUs).",
    useNoiseBackdrop: true,
    useMorphLayer: false,
    useRoughLayer: false,
    useThreeLayer: false,
    usePostprocessing: false,
    usePhysics: false,
    useVrm: false,
    useQuarks: false,
    particleBudget: 24,
    noiseGridStep: 96,
  },
  advanced: {
    id: "advanced",
    label: "Advanced",
    description: "Hybrid 2D/3D + morphing paths + roughjs illustrations + dynamic gradients.",
    useNoiseBackdrop: true,
    useMorphLayer: true,
    useRoughLayer: true,
    useThreeLayer: true,
    usePostprocessing: false,
    usePhysics: false,
    useVrm: false,
    useQuarks: false,
    particleBudget: 48,
    noiseGridStep: 72,
  },
  ultra: {
    id: "ultra",
    label: "Ultra Cinematic",
    description: "Hybrid 3D with GLSL, postprocessing, particles, physics and optional VRM presenters.",
    useNoiseBackdrop: true,
    useMorphLayer: true,
    useRoughLayer: true,
    useThreeLayer: true,
    usePostprocessing: true,
    usePhysics: true,
    useVrm: true,
    useQuarks: true,
    particleBudget: 96,
    noiseGridStep: 56,
  },
};

function normalizeRenderMode(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (value === "ultra cinematic" || value === "ultra" || value === "ultra-cinematic" || value === "cinematic") return "ultra";
  if (value === "advanced" || value === "hybrid") return "advanced";
  return "standard";
}

function getQualityMode(raw) {
  const key = normalizeRenderMode(raw);
  return QUALITY_MODES[key];
}

module.exports = {
  QUALITY_MODES,
  normalizeRenderMode,
  getQualityMode,
};
