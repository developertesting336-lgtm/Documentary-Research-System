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
 * Discovers local assets inside video-engine/public/{images,videos,audio}
 * and optionally attaches matching scene files (e.g. scene-1.jpg, scene-1.wav).
 */
function attachLocalAssets(script) {
  const images = listFiles("images", [".png", ".jpg", ".jpeg", ".webp"]);
  const videos = listFiles("videos", [".mp4", ".webm", ".mov"]);
  const audios = listFiles("audio", [".mp3", ".wav", ".m4a", ".ogg"]);

  const scenes = Array.isArray(script?.scenes) ? script.scenes : [];

  const enrichedScenes = scenes.map((scene, index) => {
    const num = scene.scene_number || index + 1;
    const prefix = `scene-${num}`;

    const matchedImage =
      scene.image_file ||
      images.find((file) => file.toLowerCase().startsWith(prefix)) ||
      null;
    const matchedVideo =
      scene.video_file ||
      videos.find((file) => file.toLowerCase().startsWith(prefix)) ||
      null;
    const matchedAudio =
      scene.audio_file ||
      audios.find((file) => file.toLowerCase().startsWith(prefix)) ||
      null;

    return {
      ...scene,
      image_file: matchedImage,
      video_file: matchedVideo,
      audio_file: matchedAudio,
    };
  });

  return {
    ...script,
    scenes: enrichedScenes,
    _assetsSummary: {
      imagesFound: images.length,
      videosFound: videos.length,
      audiosFound: audios.length,
    },
  };
}

module.exports = {
  attachLocalAssets,
  PUBLIC_DIR,
};
