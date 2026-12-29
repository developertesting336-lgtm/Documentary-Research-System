/**
 * Validates a generated documentary background plan against all quality criteria:
 * - Zero consecutive repeated animation behaviours
 * - Rotation-dominant duration strictly < 10%
 * - Minimal repeated camera paths
 * - No static/frozen scenes
 * - Safe background lighting brightness (keeps foreground text readable)
 */
function validateBackgroundPlan(plan) {
  const scenes = Array.isArray(plan?.scenes) ? plan.scenes : [];
  const issues = [];

  if (scenes.length === 0) {
    return { valid: false, issues: ["Empty scene plan."], metrics: {} };
  }

  let consecutiveBehaviourRepeats = 0;
  let consecutiveFamilyRepeats = 0;
  let consecutiveCameraRepeats = 0;
  let totalDuration = 0;
  let rotationDuration = 0;
  const uniqueBehaviours = new Set();

  for (let i = 0; i < scenes.length; i += 1) {
    const cur = scenes[i];
    const prev = i > 0 ? scenes[i - 1] : null;
    totalDuration += Number(cur.durationSeconds) || 0;
    uniqueBehaviours.add(cur.behaviour.id);

    if (cur.behaviour.rotationDominant) {
      rotationDuration += Number(cur.durationSeconds) || 0;
    }

    if (prev) {
      if (cur.behaviour.id === prev.behaviour.id) {
        consecutiveBehaviourRepeats += 1;
        issues.push(`Scene ${i + 1} repeats previous behaviour "${cur.behaviour.id}".`);
      }
      if (cur.behaviour.family === prev.behaviour.family) {
        consecutiveFamilyRepeats += 1;
      }
      if (cur.cameraPath.id === prev.cameraPath.id) {
        consecutiveCameraRepeats += 1;
      }
    }

    if (cur.layers?.lighting?.maxIntensity > 0.62) {
      issues.push(`Scene ${i + 1} background lighting too bright for readable foreground text.`);
    }

    if (!Array.isArray(cur.beats) || cur.beats.length === 0) {
      issues.push(`Scene ${i + 1} has no visual beats planned.`);
    }
  }

  const rotationShare = totalDuration > 0 ? rotationDuration / totalDuration : 0;
  if (rotationShare >= 0.1) {
    issues.push(`Rotation-dominant share ${(rotationShare * 100).toFixed(1)}% exceeds 10% limit.`);
  }

  if (consecutiveCameraRepeats > 0) {
    issues.push(`${consecutiveCameraRepeats} consecutive camera path repeat(s) detected.`);
  }

  return {
    valid: issues.length === 0,
    issues,
    metrics: {
      totalScenes: scenes.length,
      uniqueBehaviours: uniqueBehaviours.size,
      consecutiveBehaviourRepeats,
      consecutiveFamilyRepeats,
      consecutiveCameraRepeats,
      rotationSharePct: Number((rotationShare * 100).toFixed(2)),
      totalDurationSeconds: Number(totalDuration.toFixed(2)),
    },
  };
}

module.exports = {
  validateBackgroundPlan,
};
