const axios = require("axios");
const config = require("../config/env");

async function searchPexelsImages(query, { perPage = 6 } = {}) {
  if (!config.PEXELS_API_KEY) {
    return { skipped: true, reason: "PEXELS_API_KEY not configured", results: [] };
  }

  const response = await axios.get("https://api.pexels.com/v1/search", {
    headers: {
      Authorization: config.PEXELS_API_KEY,
    },
    params: {
      query: String(query || "").slice(0, 100),
      per_page: perPage,
      orientation: "landscape",
    },
    timeout: 15000,
  });

  const photos = Array.isArray(response.data?.photos) ? response.data.photos : [];
  return {
    skipped: false,
    results: photos.map((p) => ({
      id: `pexels-img-${p.id}`,
      provider: "pexels",
      type: "image",
      url: p.src?.large2x || p.src?.large || p.src?.original,
      width: p.width || 1280,
      height: p.height || 720,
      attribution: `Pexels / ${p.photographer || "contributor"} (${p.url || "https://www.pexels.com"})`,
    })),
  };
}

async function searchPexelsVideos(query, { perPage = 6 } = {}) {
  if (!config.PEXELS_API_KEY) {
    return { skipped: true, reason: "PEXELS_API_KEY not configured", results: [] };
  }

  const response = await axios.get("https://api.pexels.com/videos/search", {
    headers: {
      Authorization: config.PEXELS_API_KEY,
    },
    params: {
      query: String(query || "").slice(0, 100),
      per_page: perPage,
      orientation: "landscape",
    },
    timeout: 15000,
  });

  const videos = Array.isArray(response.data?.videos) ? response.data.videos : [];
  return {
    skipped: false,
    results: videos
      .map((v) => {
        const files = Array.isArray(v.video_files) ? v.video_files : [];
        const best =
          files.find((f) => f.quality === "hd" && f.width >= 1280 && f.file_type === "video/mp4") ||
          files.find((f) => f.file_type === "video/mp4");
        if (!best?.link) return null;
        return {
          id: `pexels-vid-${v.id}`,
          provider: "pexels",
          type: "video",
          url: best.link,
          width: best.width || 1280,
          height: best.height || 720,
          duration: v.duration || 0,
          attribution: `Pexels / ${v.user?.name || "contributor"} (${v.url || "https://www.pexels.com"})`,
        };
      })
      .filter(Boolean),
  };
}

module.exports = {
  searchPexelsImages,
  searchPexelsVideos,
};
