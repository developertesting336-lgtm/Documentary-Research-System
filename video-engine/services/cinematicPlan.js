const { directionFor } = require("../src/engine/direction");
const { topicShots } = require("../src/animations/topicShots");
const { getQualityMode } = require("../src/engine/qualityModes");

// Bake a short settling movement once per production, not once per frame.
// Separate browser workers can render in any order without sharing a simulation.
async function settleTrack() {
  const R = await import("@dimforge/rapier3d-compat");
  await R.init();
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  try {
    world.timestep = 1 / 60;
    world.createCollider(
      R.ColliderDesc.cuboid(3, 0.1, 3).setRestitution(0.48).setTranslation(0, -0.1, 0),
    );
    const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, 0.98, 0));
    world.createCollider(R.ColliderDesc.ball(0.1).setRestitution(0.48), body);
    return Array.from({ length: 121 }, () => {
      const h = Math.max(0, body.translation().y - 0.1);
      world.step();
      return +h.toFixed(5);
    });
  } finally {
    world.free();
  }
}

async function planCinema(script, recent, seed, visuals) {
  const mode = getQualityMode(script.render_mode);
  let physics = null;
  if (mode.usePhysics) {
    try {
      physics = await settleTrack();
    } catch (err) {
      console.warn("Rapier unavailable, using eased animation", err.message);
    }
  }
  const seen = recent;
  const blocked = new Set(recent.at(-1)?.fingerprint?.objectIds || []);
  for (const [i, s] of script.scenes.entries()) {
    const d = directionFor(s, i, seed, seen);
    const shots = s.topicShots?.length ? s.topicShots : topicShots(s, script.title, blocked);
    s.topicShots = shots;
    if (blocked.has("model:" + d.model)) d.model = null;
    if (d.parts.length) {
      const { hashSeed } = require("../src/animations/background/SeededRandom");
      const id = "assembly:" + hashSeed(JSON.stringify(d.parts));
      if (blocked.has(id)) d.parts = [];
      else visuals.objectIds.push(id);
    }
    s.direction = d;
    s.gpu_tier = process.env.GPU_QUALITY_TIER || "auto";
    const actor = process.env.FRAMEWRITE_VRM;
    if (
      mode.useVrm &&
      s.presenter_mode === "enabled" &&
      /^[a-z0-9_-]+\.vrm$/i.test(actor || "") &&
      require("node:fs").existsSync(require("node:path").join(__dirname, "../public/models", actor))
    )
      s.vrm_file = actor;
    if (physics) s.settle = physics;
    const ids = [
      d.identity,
      "scene-palette:" + i + ":" + d.palette.accent,
      "light:" + i + ":" + d.lighting,
    ];
    if (mode.useThreeLayer) {
      for (const model of new Set([...shots.map((x) => x.model), d.model].filter(Boolean)))
        ids.push("model:" + model);
    }
    visuals.objectIds.push(...ids);
  }
  visuals.objectIds = [...new Set(visuals.objectIds)];
}
module.exports = { planCinema, settleTrack };
