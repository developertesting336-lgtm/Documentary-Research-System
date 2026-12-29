const fs = require("node:fs");
const path = require("node:path");

const ENGINE_ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ENGINE_ROOT, "public");

function listFiles(subdir, extensions) {
  const dir = path.join(PUBLIC_DIR, subdir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) =>
      extensions.some((ext) => file.toLowerCase().endsWith(ext))
    )
    .sort();
}

/**
 * Fully procedural asset binder: attaches ONLY generated local audio files.
 * Zero external images, photographs, or stock media are ever attached.
 */
function attachLocalAssets(script) {
  const audios = listFiles("audio", [".mp3", ".wav", ".m4a", ".ogg"]);
  const scenes = Array.isArray(script?.scenes) ? script.scenes : [];

  const enrichedScenes = scenes.map((scene, index) => {
    const num = scene.scene_number || index + 1;
    const prefix = `scene-${num}`;
    const matchedAudio =
      scene.audio_file ||
      audios.find((file) => file.toLowerCase().startsWith(prefix)) ||
      null;

    return {
      ...scene,
      image_file: null,
      video_file: null,
      audio_file: matchedAudio,
    };
  });

  return {
    ...script,
    scenes: enrichedScenes,
    _assetsSummary: {
      imagesFound: 0,
      videosFound: 0,
      audiosFound: audios.length,
      proceduralOnly: true,
    },
  };
}

module.exports = {
  attachLocalAssets,
  PUBLIC_DIR,
};
