const { hashSeed } = require("../background/SeededRandom");

function hexLuminance(hex) {
  const clean = String(hex || "#05070e").replace("#", "");
  if (clean.length !== 6) return 0.05;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function buildVisualFingerprint(identity) {
  const core = {
    objectIds: [...new Set(identity.visuals?.objectIds || [])],
    assetIds: [...new Set(identity.visuals?.assetIds || [])],
    layoutIds: identity.visuals?.layoutIds || [],
    styleId: identity.visualStyle?.id || "default",
    paletteId: identity.palette?.id || "default",
    introStyle: identity.introStyle || "horizontal-panels",
    fontFamily: identity.fontFamily || "Georgia",
    alignment: identity.visualStyle?.alignment || "center",
    bgFamily: identity.bgFamily || "linear",
    cameraBias: identity.cameraBias || "dolly-in",
    accentHue: Number(identity.palette?.hue ?? 0),
    bgLuminance: Number(hexLuminance(identity.palette?.bgA).toFixed(3)),
    motionIntensity: Number(identity.motionIntensity ?? 1),
  };

  const hash = hashSeed(
    JSON.stringify(core)
  ).toString(16);

  return {
    hash,
    ...core,
  };
}

module.exports = {
  buildVisualFingerprint,
  hexLuminance,
};
