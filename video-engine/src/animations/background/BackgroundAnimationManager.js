const { SeededRandom, generateVideoSeed } = require("./SeededRandom");
const { getPerformanceProfile } = require("./GPUPerformanceManager");
const { AnimationHistoryManager } = require("./AnimationHistoryManager");
const { mapNarrationToEffects } = require("./NarrationEffectMapper");
const { selectBehaviour } = require("./WeightedAnimationSelector");
const { chooseCameraPath } = require("./CameraPathGenerator");
const { planVisualBeats } = require("./VisualBeatPlanner");
const { buildLayerPlan } = require("./BackgroundLayerManager");
const { generateProceduralEnvironment } = require("./ProceduralEnvironmentGenerator");
const { validateBackgroundPlan } = require("./BackgroundQualityValidator");

const EASING_OPTIONS = [
  "power2.inOut",
  "sine.inOut",
  "power3.out",
  "power1.inOut",
];

/**
 * Orchestrates all background animation modules to produce a complete,
 * validated, reproducible per-scene background plan for a documentary.
 */
class BackgroundAnimationManager {
  constructor(options = {}) {
    this.seed = options.seed !== undefined && options.seed !== null
      ? options.seed
      : generateVideoSeed();
    this.qualityTier = options.qualityTier || "balanced";
    this.excludeIds = options.excludeIds || new Set();
    this.profile = getPerformanceProfile(this.qualityTier);
  }

  planDocumentary(script = {}, attemptSeedOffset = 0) {
    const rng = new SeededRandom(`${this.seed}:${attemptSeedOffset}`);
    const history = new AnimationHistoryManager();
    const scenes = Array.isArray(script?.scenes) ? script.scenes : [];
    const documentaryTopic = String(
      script?.title || script?.topic || script?.environment_type || ""
    );

    const plannedScenes = scenes.map((scene, index) => {
      const durationSeconds = Math.max(2, Number(scene.duration_seconds) || 10);
      const sceneRng = rng.child(`scene-${index}`);
      const effectContext = mapNarrationToEffects(scene, documentaryTopic);

      const behaviour = selectBehaviour({
        rng: sceneRng,
        excludeIds: this.excludeIds,
        history,
        effectContext,
        durationSeconds,
      });

      const cameraPath = chooseCameraPath(sceneRng, history);
      const beats = planVisualBeats(durationSeconds, scene.word_timings || []);
      const layers = buildLayerPlan(sceneRng, this.profile, effectContext.emotion);
      const environment = generateProceduralEnvironment(
        effectContext.topic,
        sceneRng,
        scene?.ai_elements?.environment_type || script?.environment_type
      );

      const easing = sceneRng.pick(EASING_OPTIONS);
      const speed = Number(sceneRng.range(0.75, 1.3).toFixed(2));
      const scale = Number(sceneRng.range(0.85, 1.2).toFixed(2));
      const intensity = Number(sceneRng.range(0.72, 1.15).toFixed(2));
      const mirrorX = sceneRng.next() > 0.5 ? 1 : -1;

      history.record({
        sceneIndex: index,
        behaviourId: behaviour.id,
        family: behaviour.family,
        cameraPathId: cameraPath.id,
        rotationDominant: behaviour.rotationDominant,
        durationSeconds,
      });

      return {
        sceneIndex: index,
        sceneNumber: scene.scene_number || index + 1,
        durationSeconds,
        topic: effectContext.topic,
        primaryIntent: effectContext.primaryIntent,
        emotion: effectContext.emotion,
        behaviour,
        cameraPath,
        easing,
        speed,
        scale,
        intensity,
        mirrorX,
        beats,
        layers,
        environment,
      };
    });

    const plan = {
      seed: this.seed,
      qualityTier: this.profile.tier,
      scenes: plannedScenes,
    };

    const validation = validateBackgroundPlan(plan);
    if (!validation.valid && attemptSeedOffset < 3) {
      return this.planDocumentary(script, attemptSeedOffset + 1);
    }

    return {
      ...plan,
      validation,
    };
  }

  buildReport(plan) {
    return (plan?.scenes || []).map((s) => ({
      scene: s.sceneNumber,
      duration: `${s.durationSeconds}s`,
      topic: s.topic,
      intent: s.primaryIntent,
      behaviour: `${s.behaviour.id} (${s.behaviour.family})`,
      camera: s.cameraPath.id,
      beats: s.beats.length,
      easing: s.easing,
    }));
  }
}

module.exports = {
  BackgroundAnimationManager,
};
