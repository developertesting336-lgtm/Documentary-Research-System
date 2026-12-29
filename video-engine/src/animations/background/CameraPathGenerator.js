const { gsap } = require("gsap");

/**
 * 14 distinct cinematic camera paths sampled along smooth Catmull-Rom splines
 * and driven deterministically via paused GSAP timelines.
 * Pure math implementation avoids Three.js CJS `process.emitWarning` crash
 * inside headless Chromium/Webpack bundles while staying identical in Node.js.
 */
const CAMERA_PATH_DEFS = [
  { id: "straight-travel", label: "Straight camera travel", points: [[0, 0, 920], [0, 0, 740], [0, 0, 580]] },
  { id: "s-curve", label: "S-shaped camera movement", points: [[-130, -30, 880], [95, 25, 740], [-70, 35, 620], [60, -10, 560]] },
  { id: "curved-cinematic", label: "Curved cinematic path", points: [[-150, 40, 880], [-40, -15, 700], [110, -25, 610]] },
  { id: "vertical-ascent", label: "Vertical camera ascent", points: [[0, 120, 820], [15, 10, 720], [0, -110, 620]] },
  { id: "horizontal-tracking", label: "Horizontal tracking", points: [[-180, 10, 700], [0, 0, 660], [180, -10, 700]] },
  { id: "ground-level", label: "Ground-level movement", points: [[-60, 115, 860], [0, 95, 700], [60, 80, 560]] },
  { id: "top-down-reveal", label: "Top-down environment reveal", points: [[0, -150, 820], [20, -60, 720], [0, 10, 640]] },
  { id: "object-follow", label: "Object-following camera", points: [[-90, 45, 780], [45, -35, 670], [120, 15, 600]] },
  { id: "progressive-closeup", label: "Progressive close-up", points: [[40, -20, 950], [15, -8, 720], [0, 0, 510]] },
  { id: "reverse-reveal", label: "Reverse environment reveal", points: [[0, 0, 520], [-25, -18, 720], [15, 20, 920]] },
  { id: "fly-through", label: "Fly-through movement", points: [[0, -20, 960], [-30, 12, 680], [28, -10, 490]] },
  { id: "multi-layer-parallax", label: "Multi-layer parallax", points: [[-140, -25, 760], [0, 18, 710], [140, -12, 740]] },
  { id: "over-the-shoulder", label: "Over-the-shoulder camera", points: [[110, 65, 840], [48, 22, 690], [-12, -8, 590]] },
  { id: "dynamic-focus-switch", label: "Dynamic focus switching", points: [[-105, -40, 820], [0, 28, 620], [95, -24, 680]] },
  { id: "dolly-in", label: "Dolly in", points: [[0, 6, 980], [0, 2, 760], [0, 0, 560]] },
  { id: "dolly-out", label: "Dolly out", points: [[0, 0, 540], [0, 4, 760], [0, 10, 980]] },
  { id: "crane-shot", label: "Crane shot", points: [[-45, 130, 860], [0, 20, 740], [45, -120, 680]] },
  { id: "wide-establishing", label: "Wide establishing shot", points: [[-160, -30, 990], [0, -10, 910], [160, 0, 860]] },
  { id: "cinematic-pullback", label: "Cinematic pullback", points: [[20, -10, 500], [-30, 15, 760], [0, 0, 990]] },
  { id: "controlled-handheld", label: "Controlled handheld movement", points: [[-28, 12, 760], [22, -16, 700], [-18, 10, 660], [14, -8, 690]] },
];

function catmullRom1D(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function chooseCameraPath(rng, history) {
  const recent = history.getRecentCameraPathIds(3);
  const candidates = CAMERA_PATH_DEFS.filter((p) => !recent.has(p.id));
  const pool = candidates.length > 0 ? candidates : CAMERA_PATH_DEFS;
  return rng.pick(pool);
}

function buildCurveFromPath(pathDef, intensity = 1, mirrorX = 1) {
  const pts = (pathDef?.points || [[0, 0, 820], [0, 0, 640]]).map(([x, y, z]) => ({
    x: x * intensity * mirrorX,
    y: y * intensity,
    z,
  }));

  const getPoint = (uRaw) => {
    const u = Math.max(0, Math.min(1, uRaw));
    const n = pts.length - 1;
    if (n <= 0) return { ...pts[0] };
    const scaled = u * n;
    const seg = Math.min(n - 1, Math.floor(scaled));
    const t = scaled - seg;
    const p0 = pts[Math.max(0, seg - 1)];
    const p1 = pts[seg];
    const p2 = pts[Math.min(n, seg + 1)];
    const p3 = pts[Math.min(n, seg + 2)];
    return {
      x: catmullRom1D(p0.x, p1.x, p2.x, p3.x, t),
      y: catmullRom1D(p0.y, p1.y, p2.y, p3.y, t),
      z: catmullRom1D(p0.z, p1.z, p2.z, p3.z, t),
    };
  };

  const getTangent = (uRaw) => {
    const eps = 0.005;
    const a = getPoint(Math.max(0, uRaw - eps));
    const b = getPoint(Math.min(1, uRaw + eps));
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    return { x: dx / len, y: dy / len, z: dz / len };
  };

  return { points: pts, getPoint, getTangent };
}

function sampleCameraPath(curve, timeSec, durationSec, ease = "power2.inOut") {
  const dur = Math.max(0.5, durationSec);
  const state = { u: 0 };
  const tl = gsap.timeline({ paused: true });
  tl.to(state, { u: 1, duration: dur, ease }, 0);
  tl.time(Math.max(0, Math.min(dur, timeSec)));
  tl.kill();

  const u = Math.max(0, Math.min(1, state.u));
  const pos = curve.getPoint(u);
  const tangent = curve.getTangent(u);
  const roll = Math.max(-0.06, Math.min(0.06, tangent.x * 0.08));

  return {
    camX: pos.x,
    camY: pos.y,
    camZ: Math.max(460, Math.min(1020, pos.z)),
    roll,
    progress: u,
  };
}

module.exports = {
  CAMERA_PATH_DEFS,
  chooseCameraPath,
  buildCurveFromPath,
  sampleCameraPath,
};
