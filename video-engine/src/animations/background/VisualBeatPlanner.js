/**
 * Divides longer scenes into dynamic visual beats (~4–7 seconds each)
 * so the background continuously evolves instead of staying frozen on one look.
 */
const BEAT_TEMPLATES = [
  { role: "reveal", label: "Environment reveal with directional camera travel" },
  { role: "assemble", label: "Midground elements assemble and sharpen" },
  { role: "parallax", label: "Lateral camera shift with multi-layer depth parallax" },
  { role: "focus", label: "Focal emphasis with atmospheric glow & key cues" },
  { role: "dissolve", label: "Elements disperse smoothly into next transition" },
];

function planVisualBeats(durationSeconds = 10, wordTimings = []) {
  const dur = Math.max(2, Number(durationSeconds) || 10);

  if (dur <= 6.5) {
    return [
      { index: 0, startSec: 0, endSec: dur, role: "reveal", label: BEAT_TEMPLATES[0].label },
    ];
  }

  // Target ~4.5–6s per visual beat
  const targetBeatCount = Math.max(2, Math.min(5, Math.round(dur / 4.8)));
  const beatDur = dur / targetBeatCount;

  const beats = [];
  for (let i = 0; i < targetBeatCount; i += 1) {
    const startSec = Number((i * beatDur).toFixed(2));
    let endSec = Number(((i + 1) * beatDur).toFixed(2));

    // Gently snap intermediate beat boundaries near a nearby spoken word boundary
    if (i < targetBeatCount - 1 && Array.isArray(wordTimings) && wordTimings.length > 0) {
      const targetMs = endSec * 1000;
      const nearby = wordTimings.find((w) => Math.abs(Number(w.offset_ms) - targetMs) < 420);
      if (nearby) {
        const snapped = Number((Number(nearby.offset_ms) / 1000).toFixed(2));
        if (snapped > startSec + 1.5 && snapped < dur - 1.2) {
          endSec = snapped;
        }
      }
    }

    const template =
      i === targetBeatCount - 1 && targetBeatCount >= 3
        ? BEAT_TEMPLATES[4]
        : BEAT_TEMPLATES[i % 4];

    beats.push({
      index: i,
      startSec: beats.length > 0 ? beats[beats.length - 1].endSec : startSec,
      endSec: i === targetBeatCount - 1 ? Number(dur.toFixed(2)) : endSec,
      role: template.role,
      label: template.label,
    });
  }

  return beats;
}

function getActiveBeat(beats, timeSec) {
  if (!Array.isArray(beats) || beats.length === 0) {
    return { index: 0, role: "reveal", localProgress: 0 };
  }
  const found =
    beats.find((b) => timeSec >= b.startSec && timeSec < b.endSec) ||
    beats[beats.length - 1];
  const span = Math.max(0.1, found.endSec - found.startSec);
  return {
    ...found,
    localProgress: Math.max(0, Math.min(1, (timeSec - found.startSec) / span)),
  };
}

module.exports = {
  BEAT_TEMPLATES,
  planVisualBeats,
  getActiveBeat,
};
