const { topicShots } = require("../src/animations/topicShots");
const { planStory } = require("../src/animations/storyPlanner");
const { getAllBehaviours } = require("../src/animations/background/AnimationRegistry");
const { SeededRandom } = require("../src/animations/background/SeededRandom");

function planSceneVisuals(script, recent, seed) {
  const rng = new SeededRandom("visuals:" + seed);
  const paletteOffset = rng.int(0, 7);
  const previous = recent.at(-1)?.fingerprint || {};
  const blocked = new Set(previous.objectIds || []);
  for (const group of equivalent) {
    if (group.some(id => blocked.has(id))) group.forEach(id => blocked.add(id));
  }
  const assets = new Set(recent.flatMap(row => row.fingerprint?.assetIds || []));
  const layouts = ["center-hero", "split-left", "split-right"];
  const variants = new Map(Object.entries({
    space: 4, cricket: 4, technology: 2, history: 2, business: 1, nature: 1,
  }));
  const assetIds = [], layoutIds = [], objectIds = [];
  const recentModels = [];
  for (const [index, scene] of script.scenes.entries()) {
    const ai = scene.ai_elements ||= {};
    const choices = layouts.filter(id => id !== previous.layoutIds?.[index] && id !== layoutIds.at(-1));
    ai.layout_mode = choices.includes(ai.layout_mode) ? ai.layout_mode : rng.pick(choices);
    layoutIds.push(ai.layout_mode);
    scene.storyShots = planStory(script,scene,index,blocked,rng);
    if (scene.storyShots.length) {
      for (const shot of scene.storyShots) shot.paletteIndex = (shot.chapter + paletteOffset) % 8;
      objectIds.push(...scene.storyShots.map(s => "story:" + s.art));
      continue;
    }
    scene.topicShots = topicShots(scene, script.title || script.environment_type, blocked, recentModels);
    if (scene.topicShots.length) {
      for (const shot of scene.topicShots) {
        const id = "model:" + shot.model;
        if (shot.model) recentModels.push(shot.model);
        if (shot.model && !objectIds.includes(id)) objectIds.push(id);
      }
      // Leave the opposite side clear for the 3D subject.
      if (ai.layout_mode === "center-hero") {
        const split = layouts.slice(1).filter(id => id !== previous.layoutIds?.[index]);
        ai.layout_mode = split.find(id => id !== layoutIds[index - 1]) || split[0];
        layoutIds[index] = ai.layout_mode;
      }
    }
    const env = String(ai.environment_type || script.environment_type || "general").toLowerCase();
    const available = Array.from({ length: variants.get(env) || 0 }, (_, i) => i)
      .filter(i => !blocked.has(env + ":" + i));
    const unused = available.filter(i => !objectIds.includes(env + ":" + i));
    if (scene.topicShots.length) {
      ai.environment_type = "general";
    } else if (available.length) {
      scene.environment_variant = rng.pick(unused.length ? unused : available);
      objectIds.push(env + ":" + scene.environment_variant);
    } else {
      // No unused illustration for this topic. Keep the procedural layers.
      ai.environment_type = "general";
    }
    for (const asset of [scene.image_file, scene.video_file, scene.asset_id].filter(Boolean)) {
      if (assets.has(asset)) throw new Error("Repeated visual asset: " + asset);
      assetIds.push(asset);
    }
  }
  const excludeIds = new Set(getAllBehaviours()
    .filter(b => blocked.has(b.renderer) || b.renderer === "ripple-rings").map(b => b.id));
  return { excludeIds, assetIds, layoutIds, objectIds };
}

module.exports = { planSceneVisuals };

// These registry aliases reach the same drawing code in ThreeScene3D.
const equivalent = [
  ["depth-forward", "depth-backward"],
  ["levitate-field", "spring-grid"],
  ["beam-construct", "tessellation-wave", "wire-panels"],
  ["shape-shatter", "particle-dissolve"],
  ["breathing-lattice", "cube-unfold", "particle-assemble", "shape-morph"],
  ["city-corridor", "progressive-city"],
  ["cloud-strata", "fog-layers", "horizon-rise", "ocean-mesh", "parallax-planes", "ridge-flyover"],
  ["caustic-mesh", "contour-deform", "energy-field", "flow-field", "holo-sweep", "liquid-contours", "silk-waves", "tile-rebuild"],
];
