const fs = require("node:fs");
const path = require("node:path");
const { getGoogleApiKey } = require("./aiElements");

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const WIKIMEDIA_API_URL = "https://commons.wikimedia.org/w/api.php";
const IMAGES_DIR = path.resolve(__dirname, "..", "public", "images");

const IMAGE_MODELS = [
  process.env.GOOGLE_IMAGE_MODEL || "gemini-2.5-flash-image",
  "gemini-3.1-flash-image-preview",
  "gemini-3.1-flash-image",
  "gemini-3.1-flash-lite-image",
].filter((m, i, arr) => Boolean(m) && arr.indexOf(m) === i);

const THEME_MOODS = {
  "midnight-sapphire": "deep midnight navy blue, icy cyan rim light, cool atmospheric fog",
  "nocturne-teal": "cinematic teal and warm amber lighting, deep obsidian shadows",
  "obsidian-champagne": "luxury charcoal black and warm champagne gold lighting",
  "dusk-violet": "deep twilight indigo, dusty lavender glow, moody sci-fi atmosphere",
  "nordic-slate": "cold steel blue, frost silver mist, minimalist Scandinavian cinema",
  "bordeaux-velvet": "deep wine black, muted rose and warm copper dramatic lighting",
  "forest-mist": "dark pine shadows, soft emerald mist, moody natural documentary lighting",
  "copper-dusk": "rich dark espresso, burnt copper glow, warm desert dusk atmosphere",
};

const BANNED_PHOTO_WORDS =
  /\b(wedding|reception|marriage|engagement|anushka|birthday|party|airport|selfie|poster|logo|icon|stamp|signature|coat[_\s]of[_\s]arms|flag|diagram|screenshot|collage|meme|award[_\s]show|cartoon|svg|drawing|clipart)\b/i;

const ENV_CONTEXT_TERMS = {
  cricket: "cricket match stadium",
  space: "space mission rocket orbit",
  history: "historic monument architecture",
  technology: "technology server digital",
  nature: "landscape nature aerial",
  business: "modern office architecture",
};

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "over", "about",
  "your", "their", "there", "scene", "chapter", "match", "global", "modern",
  "history", "legacy", "journey", "story", "overview", "introduction", "conclusion",
]);

function clearGeneratedSceneImages() {
  if (!fs.existsSync(IMAGES_DIR)) return;
  for (const file of fs.readdirSync(IMAGES_DIR)) {
    if (/^scene-\d+\.(png|jpg|jpeg|webp)$/i.test(file)) {
      try {
        fs.unlinkSync(path.join(IMAGES_DIR, file));
      } catch {
        // ignore locked file
      }
    }
  }
}

function buildImagePrompt(documentaryTitle, scene, themeId) {
  const title = String(scene?.section_title || "").trim();
  const visual = String(scene?.visual_suggestion || "").trim();
  const query = String(scene?.ai_elements?.image_search_query || "").trim();
  const narrationSnippet = String(scene?.narration || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
  const mood = THEME_MOODS[themeId] || THEME_MOODS["midnight-sapphire"];

  return [
    "Create a widescreen 16:9 cinematic documentary film frame.",
    `Documentary topic: ${documentaryTitle || "Documentary"}.`,
    query ? `Main subject: ${query}.` : "",
    title ? `Scene title: ${title}.` : "",
    visual ? `Visual direction: ${visual}.` : "",
    narrationSnippet ? `Context: ${narrationSnippet}.` : "",
    `Color grading & atmosphere: ${mood}.`,
    "Ultra-high quality photography / cinematic CGI, shallow depth of field, subtle film grain, moody dark composition so foreground text reads clearly.",
    "STRICTLY NO text, NO words, NO letters, NO numbers, NO watermarks, NO logos, NO UI boxes.",
  ]
    .filter(Boolean)
    .join(" ");
}

function extractInlineImage(responseData) {
  const candidates = Array.isArray(responseData?.candidates)
    ? responseData.candidates
    : [];
  for (const cand of candidates) {
    const parts = Array.isArray(cand?.content?.parts) ? cand.content.parts : [];
    for (const part of parts) {
      const inline = part?.inlineData || part?.inline_data;
      if (inline?.data) {
        return {
          base64: inline.data,
          mimeType: inline.mimeType || inline.mime_type || "image/png",
        };
      }
    }
  }
  return null;
}

function extensionFromMime(mimeType) {
  if (/jpeg|jpg/i.test(mimeType)) return "jpg";
  if (/webp/i.test(mimeType)) return "webp";
  return "png";
}

function tokenizeKeywords(text) {
  return Array.from(
    new Set(
      String(text || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    )
  );
}

async function generateImageForScene(apiKey, prompt, outputBaseNoExt) {
  for (const model of IMAGE_MODELS) {
    const endpoint = `${GEMINI_API_BASE}/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ["IMAGE", "TEXT"],
          },
        }),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        console.warn(
          `[ai-images] ${model} returned HTTP ${response.status}: ${errText.slice(0, 140)}`
        );
        if (response.status === 402 || response.status === 403) {
          return { ok: false, fatal: true, status: response.status };
        }
        if (response.status === 429 && /exceeded your current quota|billing/i.test(errText)) {
          return { ok: false, fatal: true, status: 429 };
        }
        continue;
      }

      const data = await response.json();
      const img = extractInlineImage(data);
      if (!img) continue;

      const ext = extensionFromMime(img.mimeType);
      const outputPath = `${outputBaseNoExt}.${ext}`;
      const buffer = Buffer.from(img.base64, "base64");
      if (buffer.length < 1000) continue;

      fs.writeFileSync(outputPath, buffer);
      return {
        ok: true,
        model,
        outputPath,
        filename: path.basename(outputPath),
        bytes: buffer.length,
      };
    } catch (err) {
      console.warn(`[ai-images] ${model} failed: ${err.message}`);
    }
  }

  return { ok: false, fatal: false };
}

/**
 * Free zero-API-key fallback: fetches strictly topic-relevant, landscape
 * documentary photos from Wikimedia Commons using title + description scoring.
 * Returns { ok: false } rather than picking an unrelated photo.
 */
async function fetchWikimediaPhotoForScene(
  documentaryTitle,
  scene,
  usedUrls,
  outputBaseNoExt,
  envType = ""
) {
  const aiQuery = String(scene?.ai_elements?.image_search_query || "").trim();
  const cleanTitle = String(documentaryTitle || "")
    .split(/[:\-—|]/)[0]
    .trim();
  const envHint = ENV_CONTEXT_TERMS[envType] || "";

  const queries = [
    aiQuery,
    `${cleanTitle} ${envHint}`.trim(),
    cleanTitle,
  ].filter((q, idx, arr) => q.length >= 3 && arr.indexOf(q) === idx);

  const requiredTokens = tokenizeKeywords(`${cleanTitle} ${envType}`);

  for (const query of queries) {
    const queryTokens = tokenizeKeywords(`${query} ${scene?.section_title || ""}`);
    try {
      const params = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrnamespace: "6",
        gsrlimit: "20",
        gsrsearch: `${query} filetype:bitmap`,
        prop: "imageinfo",
        iiprop: "url|size|mime|extmetadata",
        iiurlwidth: "1280",
        format: "json",
      });

      const res = await fetch(`${WIKIMEDIA_API_URL}?${params.toString()}`, {
        headers: {
          "User-Agent": "FramewriteDocumentaryEngine/1.0 (educational local renderer)",
        },
        signal: AbortSignal.timeout(12000),
      });

      if (!res.ok) continue;
      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {});

      const candidates = [];
      for (const page of pages) {
        const pageTitle = String(page?.title || "");
        const info = page?.imageinfo?.[0];
        if (!info) continue;
        const desc = String(info?.extmetadata?.ImageDescription?.value || "")
          .replace(/<[^>]+>/g, " ");
        const metaText = `${pageTitle} ${desc}`;

        if (BANNED_PHOTO_WORDS.test(metaText)) continue;

        const url = info.thumburl || info.url;
        const mime = String(info.mime || "");
        const width = Number(info.thumbwidth || info.width || 0);
        const height = Number(info.thumbheight || info.height || 0);
        if (!url || usedUrls.has(url)) continue;
        if (!/^image\/(jpeg|jpg|png|webp)$/i.test(mime)) continue;
        if (width < 560 || height < 320) continue;

        const ratio = width / Math.max(1, height);
        if (ratio < 0.92 || ratio > 2.4) continue;

        const lowerMeta = metaText.toLowerCase();
        // Score relevance strictly against query & topic tokens
        let relevance = 0;
        for (const tok of queryTokens) {
          if (lowerMeta.includes(tok)) relevance += 2;
        }
        let hasTopicMatch = false;
        for (const tok of requiredTokens) {
          if (lowerMeta.includes(tok)) {
            hasTopicMatch = true;
            relevance += 1;
          }
        }

        // Skip images that don't actually match the documentary subject or query
        if (relevance < 1 || (requiredTokens.length > 0 && !hasTopicMatch)) {
          continue;
        }

        const aspectPenalty = Math.abs(ratio - 1.77);
        candidates.push({
          url,
          mime,
          title: pageTitle,
          score: relevance * 10 - aspectPenalty * 6,
        });
      }

      candidates.sort((a, b) => b.score - a.score);

      for (const pick of candidates) {
        const imgRes = await fetch(pick.url, {
          headers: {
            "User-Agent": "FramewriteDocumentaryEngine/1.0 (educational local renderer)",
          },
          signal: AbortSignal.timeout(15000),
        });
        if (!imgRes.ok) continue;
        const arrayBuf = await imgRes.arrayBuffer();
        const buffer = Buffer.from(arrayBuf);
        if (buffer.length < 6000) continue;

        const ext = extensionFromMime(pick.mime);
        const outputPath = `${outputBaseNoExt}.${ext}`;
        fs.writeFileSync(outputPath, buffer);
        usedUrls.add(pick.url);

        return {
          ok: true,
          model: "wikimedia-commons",
          outputPath,
          filename: path.basename(outputPath),
          sourceTitle: pick.title,
          bytes: buffer.length,
        };
      }
    } catch (err) {
      console.warn(`[ai-images] Wikimedia lookup failed for "${query}": ${err.message}`);
    }
  }

  return { ok: false };
}

const WIKIPEDIA_API_URL = "https://en.wikipedia.org/w/api.php";

/**
 * Fetches curated encyclopedia photos from English Wikipedia page search
 * (`prop=pageimages`) — reliable for real missions, people, places, and topics
 * when Wikimedia Commons filename search misses.
 */
async function fetchWikipediaImageForScene(documentaryTitle, scene, usedUrls, outputBaseNoExt) {
  const aiQuery = String(scene?.ai_elements?.image_search_query || "").trim();
  const cleanTitle = String(documentaryTitle || "").split(/[:\-—|]/)[0].trim();
  const queries = [aiQuery, `${cleanTitle} ${scene?.section_title || ""}`.trim(), cleanTitle]
    .filter((q, idx, arr) => q.length >= 3 && arr.indexOf(q) === idx);

  for (const query of queries) {
    try {
      const params = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: query,
        gsrlimit: "8",
        prop: "pageimages",
        piprop: "thumbnail|original",
        pithumbsize: "1280",
        format: "json",
      });

      const res = await fetch(`${WIKIPEDIA_API_URL}?${params.toString()}`, {
        headers: { "User-Agent": "FramewriteDocumentaryEngine/1.0 (educational local renderer)" },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;

      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {}).sort(
        (a, b) => (a.index || 99) - (b.index || 99)
      );

      for (const page of pages) {
        const title = String(page?.title || "");
        if (BANNED_PHOTO_WORDS.test(title)) continue;
        const thumb = page?.thumbnail;
        const orig = page?.original;
        const url = thumb?.source || orig?.source;
        const width = Number(thumb?.width || orig?.width || 0);
        const height = Number(thumb?.height || orig?.height || 0);
        if (!url || usedUrls.has(url)) continue;
        if (/\.(svg|pdf|tif|tiff|gif)$/i.test(url)) continue;
        if (width < 420 || height < 280) continue;
        const ratio = width / Math.max(1, height);
        if (ratio < 0.78 || ratio > 2.5) continue;

        const imgRes = await fetch(url, {
          headers: { "User-Agent": "FramewriteDocumentaryEngine/1.0 (educational local renderer)" },
          signal: AbortSignal.timeout(15000),
        });
        if (!imgRes.ok) continue;
        const mime = imgRes.headers.get("content-type") || "image/jpeg";
        if (!/^image\/(jpeg|jpg|png|webp)/i.test(mime)) continue;
        const buffer = Buffer.from(await imgRes.arrayBuffer());
        if (buffer.length < 6000) continue;

        const ext = extensionFromMime(mime);
        const outputPath = `${outputBaseNoExt}.${ext}`;
        fs.writeFileSync(outputPath, buffer);
        usedUrls.add(url);

        return {
          ok: true,
          model: "wikipedia-pageimages",
          outputPath,
          filename: path.basename(outputPath),
          sourceTitle: title,
          bytes: buffer.length,
        };
      }
    } catch (err) {
      console.warn(`[ai-images] Wikipedia lookup failed for "${query}": ${err.message}`);
    }
  }

  return { ok: false };
}

/**
 * Generates one script-matched cinematic image per scene:
 *   1. Primary: Google Gemini image generation API (GOOGLE_VIDEO_API_KEY)
 *   2. Fallback A: Strictly scored Wikimedia Commons documentary photos
 *   3. Fallback B: Curated English Wikipedia pageimages
 */
async function generateImagesWithGemini(script) {
  const scenes = Array.isArray(script?.scenes) ? script.scenes : [];
  if (scenes.length === 0) return { ok: false, generated: 0, reason: "no-scenes" };

  if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
  }
  clearGeneratedSceneImages();

  const apiKey = getGoogleApiKey();
  let geminiAvailable = Boolean(apiKey);
  let generated = 0;
  let lastModel = "";
  const usedUrls = new Set();

  for (let i = 0; i < scenes.length; i += 1) {
    const scene = scenes[i];
    const num = scene.scene_number || i + 1;
    const outputBaseNoExt = path.join(IMAGES_DIR, `scene-${num}`);
    let res = { ok: false };

    if (geminiAvailable) {
      const prompt = buildImagePrompt(script.title, scene, script.theme_id);
      res = await generateImageForScene(apiKey, prompt, outputBaseNoExt);
      if (res.fatal) {
        console.warn(
          `[ai-images] Gemini image quota/access unavailable (HTTP ${res.status}). Switching to strictly matched Wikimedia photo fallback.`
        );
        geminiAvailable = false;
      }
    }

    if (!res.ok) {
      res = await fetchWikimediaPhotoForScene(
        script.title,
        scene,
        usedUrls,
        outputBaseNoExt,
        scene?.ai_elements?.environment_type || script.environment_type || ""
      );
    }

    if (!res.ok) {
      res = await fetchWikipediaImageForScene(
        script.title,
        scene,
        usedUrls,
        outputBaseNoExt
      );
    }

    if (res.ok) {
      scene.image_file = res.filename;
      generated += 1;
      lastModel = res.model;
      console.log(
        `Image progress: ${Math.round(((i + 1) / scenes.length) * 100)}% (Scene ${num}: ${res.filename}, ${(res.bytes / 1024).toFixed(0)} KB via ${res.model}${res.sourceTitle ? ` | ${res.sourceTitle}` : ""})`
      );
    } else {
      scene.image_file = null;
      console.log(
        `[ai-images] Scene ${num}: no strictly relevant photo found (using clean 3D environment instead).`
      );
    }
  }

  return {
    ok: generated > 0,
    generated,
    total: scenes.length,
    model: lastModel,
  };
}

module.exports = {
  generateImagesWithGemini,
  clearGeneratedSceneImages,
};
