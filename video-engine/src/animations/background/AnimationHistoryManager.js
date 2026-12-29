/**
 * Tracks recently used animation behaviours, motion families, and camera paths
 * across a documentary so scenes stay fresh and never feel repetitive.
 */
class AnimationHistoryManager {
  constructor() {
    this.history = [];
  }

  record(entry) {
    this.history.push({
      sceneIndex: entry.sceneIndex,
      behaviourId: entry.behaviourId,
      family: entry.family,
      cameraPathId: entry.cameraPathId,
      rotationDominant: Boolean(entry.rotationDominant),
      durationSeconds: Number(entry.durationSeconds) || 0,
    });
  }

  getLast() {
    return this.history.length > 0 ? this.history[this.history.length - 1] : null;
  }

  getRecentBehaviourIds(windowSize = 5) {
    return new Set(this.history.slice(-windowSize).map((h) => h.behaviourId));
  }

  getRecentCameraPathIds(windowSize = 3) {
    return new Set(this.history.slice(-windowSize).map((h) => h.cameraPathId));
  }

  getLastFamily() {
    const last = this.getLast();
    return last ? last.family : null;
  }

  getRotationShare() {
    const totalDur = this.history.reduce((s, h) => s + h.durationSeconds, 0);
    if (totalDur <= 0) return 0;
    const rotDur = this.history
      .filter((h) => h.rotationDominant)
      .reduce((s, h) => s + h.durationSeconds, 0);
    return rotDur / totalDur;
  }

  getAll() {
    return this.history.slice();
  }

  reset() {
    this.history = [];
  }
}

module.exports = {
  AnimationHistoryManager,
};
