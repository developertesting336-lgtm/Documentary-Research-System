const { getAllBehaviours } = require("./AnimationRegistry");

/**
 * Intelligent seeded weighted selector enforcing:
 * - Never repeat the same animation in consecutive scenes.
 * - Avoid repeating animations used in the previous 5 scenes.
 * - Avoid consecutive scenes from the same motion family.
 * - Keep rotation-dominant animations strictly below 10% of total duration.
 * - Never default to continuous rotation.
 */
function selectBehaviour({
  rng,
  history,
  effectContext,
  durationSeconds = 10,
  excludeIds = new Set(),
}) {
  const all = getAllBehaviours();
  const last = history.getLast();
  const lastFamily = history.getLastFamily();
  const recent5 = history.getRecentBehaviourIds(5);
  const currentRotationShare = history.getRotationShare();

  const weighted = all
    .filter((b) => !excludeIds.has(b.id))
    .map((b) => {
      // Hard rule: never repeat immediately previous animation
      if (last && b.id === last.behaviourId) return { b, weight: 0 };

      let weight = 1.0;

      // Strongly avoid last 5 scenes
      if (recent5.has(b.id)) weight *= 0.08;

      // Strongly avoid consecutive same motion family
      if (lastFamily && b.family === lastFamily) weight *= 0.1;

      // Topic match boost
      if (b.topics.includes(effectContext.topic)) weight *= 2.4;

      // Narration intent / renderer match boost
      if (effectContext.preferredRenderers.includes(b.renderer)) weight *= 3.2;

      // Preferred family match boost
      if (effectContext.preferredFamilies.includes(b.family)) weight *= 1.5;

      // Emotion match boost
      if (b.emotions.includes(effectContext.emotion)) weight *= 1.4;

      // Strict cap on rotation-dominant scenes (< 10%)
      if (b.rotationDominant && currentRotationShare >= 0.09) weight = 0;

      // Small seeded jitter for organic variation across seeds
      weight *= rng.range(0.75, 1.35);

      return { b, weight };
    })
    .filter((entry) => entry.weight > 0);

  if (weighted.length === 0) {
    // Safe non-rotational fallback
    const nonRotational = all.filter(
      (b) => !excludeIds.has(b.id) && !b.rotationDominant && (!last || b.id !== last.behaviourId)
    );
    if (!nonRotational.length) throw new Error("No distinct renderer available");
    return rng.pick(nonRotational);
  }

  // Prefer strictly non-repeating + different-family pool first when available
  const strictPool = weighted.filter(
    (entry) =>
      !recent5.has(entry.b.id) &&
      (!lastFamily || entry.b.family !== lastFamily)
  );
  const pool = strictPool.length > 0 ? strictPool : weighted;

  const totalWeight = pool.reduce((sum, entry) => sum + entry.weight, 0);
  let ticket = rng.next() * totalWeight;
  for (const entry of pool) {
    ticket -= entry.weight;
    if (ticket <= 0) return entry.b;
  }

  return pool[pool.length - 1].b;
}

module.exports = {
  selectBehaviour,
};
