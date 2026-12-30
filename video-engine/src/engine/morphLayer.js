// Liquid shape morphing (flubber) and curved motion paths (svg-path-properties).
const { interpolate: flubberInterpolate } = require("flubber");
const { svgPathProperties } = require("svg-path-properties");

const SHAPES = [
  // Organic diamond
  "M 0,-120 L 95,0 L 0,120 L -95,0 Z",
  // Rounded hex crest
  "M -65,-105 L 65,-105 L 125,0 L 65,105 L -65,105 L -125,0 Z",
  // Tall prism
  "M 0,-135 L 118,58 L -118,58 Z",
  // Soft shield
  "M -95,-95 L 95,-95 L 110,18 L 0,132 L -110,18 Z",
];

const MOTION_PATHS = [
  "M 110,920 C 480,140 1320,980 1810,190",
  "M 1810,880 C 1260,220 620,860 120,210",
  "M 140,540 Q 540,120 960,540 T 1780,540",
];

const morphCache = new Map();
const pathCache = new Map();

function getMorphPath(fromIdx, toIdx, t) {
  const a = fromIdx % SHAPES.length;
  const b = toIdx % SHAPES.length;
  const key = `${a}->${b}`;
  if (!morphCache.has(key)) {
    morphCache.set(key, flubberInterpolate(SHAPES[a], SHAPES[b], { maxSegmentLength: 14 }));
  }
  const fn = morphCache.get(key);
  return fn(Math.max(0, Math.min(1, t)));
}

function sampleMotionPath(pathIndex, progress) {
  const idx = Math.abs(pathIndex) % MOTION_PATHS.length;
  const d = MOTION_PATHS[idx];
  if (!pathCache.has(idx)) {
    const props = new svgPathProperties(d);
    pathCache.set(idx, { props, length: props.getTotalLength(), d });
  }
  const { props, length } = pathCache.get(idx);
  const u = ((progress % 1) + 1) % 1;
  const pt = props.getPointAtLength(u * length);
  return { x: pt.x, y: pt.y, d };
}

module.exports = {
  SHAPES,
  MOTION_PATHS,
  getMorphPath,
  sampleMotionPath,
};
