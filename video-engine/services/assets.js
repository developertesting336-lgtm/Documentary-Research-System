const path = require("node:path");
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

// Only bind audio produced by this invocation. A scene number is not a job ID.
function attachLocalAssets(script) {
  const scenes = (script.scenes || []).map(scene => ({
    ...scene, image_file: null, video_file: null, audio_file: scene.audio_file || null,
  }));
  return {
    ...script, scenes,
    _assetsSummary: {
      imagesFound: 0, videosFound: 0, proceduralOnly: true,
      audiosFound: scenes.filter(s => s.audio_file).length,
    },
  };
}
module.exports = { attachLocalAssets, PUBLIC_DIR };
