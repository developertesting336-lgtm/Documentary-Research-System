const axios = require("axios");
const config = require("../config/env");

async function searchPixabayImages(query, { safeSearch = true, perPage = 6 } = {}) {
  if (!config.PIXABAY_API_KEY) {
    return { skipped: true, reason: "PIXABAY_API_KEY not configured", results: [] };
  }

  const response = await axios.get("https://pixabay.com/api/", {
    params: {
      key: config.PIXABAY_API_KEY,
      q: String(query || "").slice(0, 100),
      image_type: "photo",
      safesearch: safeSearch ? "true" : "false",
      per_page: perPage,
      orientation: "horizontal",
    },
    timeout: 15000,
  });

  const hits = Array.isArray(response.data?.hits) ? response.data.hits : [];
  return {
    skipped: false,
    results: hits.map((h) => ({
      id: `pixabay-img-${h.id}`,
      provider: "pixabay",
      type: "image",
      url: h.largeImageURL || h.webformatURL,
      width: h.imageWidth || 1280,
      height: h.imageHeight || 720,
      attribution: `Pixabay / ${h.user || "contributor"} (${h.pageURL || "https://pixabay.com"})`,
    })),
  };
}

async function searchPixabayVideos(query, { safeSearch = true, perPage = 6 } = {}) {
  if (!config.PIXABAY_API_KEY) {
    return { skipped: true, reason: "PIXABAY_API_KEY not configured", results: [] };
  }

  const response = await axios.get("https://pixabay.com/api/videos/", {
    params: {
      key: config.PIXABAY_API_KEY,
      q: String(query || "").slice(0, 100),
      safesearch: safeSearch ? "true" : "false",
      per_page: perPage,
    },
    timeout: 15000,
  });

  const hits = Array.isArray(response.data?.hits) ? response.data.hits : [];
  return {
    skipped: false,
    results: hits
      .map((h) => {
        const video = h.videos?.medium || h.videos?.large || h.videos?.small;
        if (!video?.url) return null;
        return {
          id: `pixabay-vid-${h.id}`,
          provider: "pixabay",
          type: "video",
          url: video.url,
          width: video.width || 1280,
          height: video.height || 720,
          duration: h.duration || 0,
          attribution: `Pixabay / ${h.user || "contributor"} (${h.pageURL || "https://pixabay.com"})`,
        };
      })
      .filter(Boolean),
  };
}

module.exports = {
  searchPixabayImages,
  searchPixabayVideos,
};
