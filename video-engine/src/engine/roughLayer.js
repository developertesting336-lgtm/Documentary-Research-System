// Editorial hand-drawn documentary accent strokes powered by roughjs.
const rough = require("roughjs");

function drawRoughAccents(ctx, { canvas, palette, time = 0, sceneIndex = 0, seed = 1 }) {
  if (!canvas) return;
  try {
    const rc = rough.canvas(canvas);
    const seedNum = Math.abs(Math.floor(seed) + sceneIndex * 97) || 1;
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.4 + sceneIndex);

    ctx.save();
    // Subtle corner editorial framing brackets (far outside text center)
    ctx.globalAlpha = 0.24 + pulse * 0.1;
    rc.line(72, 68, 220, 68, { stroke: palette.accent, strokeWidth: 2, roughness: 1.4, seed: seedNum });
    rc.line(72, 68, 72, 168, { stroke: palette.accent, strokeWidth: 2, roughness: 1.4, seed: seedNum + 1 });

    rc.line(1848, 1012, 1700, 1012, { stroke: palette.secondary, strokeWidth: 2, roughness: 1.4, seed: seedNum + 2 });
    rc.line(1848, 1012, 1848, 912, { stroke: palette.secondary, strokeWidth: 2, roughness: 1.4, seed: seedNum + 3 });

    // Subtle hand-drawn accent ellipse tucked in opposite outer corner
    const ox = sceneIndex % 2 === 0 ? 1740 : 185;
    const oy = sceneIndex % 2 === 0 ? 185 : 900;
    const drift = Math.sin(time * 0.8 + sceneIndex) * 14;
    ctx.globalAlpha = 0.18;
    rc.circle(ox, oy + drift, 108, {
      stroke: palette.highlight,
      strokeWidth: 1.5,
      roughness: 2.1,
      bowing: 1.8,
      seed: seedNum + 5,
    });
    ctx.restore();
  } catch {
    // Never break a frame render if roughjs fails on an edge case
  }
}

module.exports = {
  drawRoughAccents,
};
