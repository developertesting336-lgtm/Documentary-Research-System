// VisualAssetResolver: optional, licensed, cached media lookup with safe fallbacks.
// Never fabricates URLs. External providers are optional and env-configured.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const CACHE_DIR = path.resolve(__dirname, "..", "public", "asset-cache");
const ALLOWED_HOSTS = [
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "images.pexels.com",
  "pixabay.com",
  "cdn.pixabay.com",
];

function isSafeHttpsUrl(raw) {
  try {
    const u = new URL(String(raw || ""));
    return u.protocol === "https:" && ALLOWED_HOSTS.some((h) => u.hostname.endsWith(h));
  } catch {
    return false;
  }
}

function scoreCandidate(candidate, queryWords = [], usedUrls = new Set()) {
  if (!candidate?.url) return 0;
  if (usedUrls.has(candidate.url)) return -1;
  const hay = `${candidate.title || ""} ${candidate.description || ""}`.toLowerCase();
  const hits = queryWords.filter((w) => w.length > 2 && hay.includes(w)).length;
  const rel = queryWords.length ? hits / queryWords.length : 0;
  const resScore = (candidate.width || 0) >= 960 ? 0.25 : 0.05;
  const ratio = candidate.width && candidate.height ? candidate.width / candidate.height : 1.77;
  const ratioScore = ratio >= 1.2 && ratio <= 2.2 ? 0.2 : 0.05;
  return Number((rel * 0.55 + resScore + ratioScore).toFixed(3));
}

async function searchWikimedia(query) {
  if (!query) return [];
  try {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
      `&gsrlimit=5&gsrsearch=${encodeURIComponent(query)}&prop=imageinfo&iiprop=url|size|extmetadata&format=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});
    return pages
      .map((p) => {
        const info = p?.imageinfo?.[0];
        if (!info?.url || !isSafeHttpsUrl(info.url)) return null;
        return {
          provider: "wikimedia",
          url: info.url,
          title: p.title || "",
          description: info?.extmetadata?.ImageDescription?.value || "",
          width: info.width || 0,
          height: info.height || 0,
          license: info?.extmetadata?.LicenseShortName?.value || "Wikimedia Commons",
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function downloadToCache(url, timeoutMs = 10000) {
  if (!isSafeHttpsUrl(url)) return null;
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const ext = path.extname(new URL(url).pathname).toLowerCase();
  const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext) ? ext : ".jpg";
  const hash = crypto.createHash("sha256").update(url).digest("hex").slice(0, 16);
  const localPath = path.join(CACHE_DIR, `${hash}${safeExt}`);
  if (fs.existsSync(localPath) && fs.statSync(localPath).size > 2048) {
    return { localPath, cached: true };
  }
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const type = String(res.headers.get("content-type") || "");
    if (!type.startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2048 || buf.length > 8 * 1024 * 1024) return null;
    fs.writeFileSync(localPath, buf);
    return { localPath, cached: false };
  } catch {
    return null;
  }
}

async function resolveAssetForShot({ query, usedUrls = new Set(), allowNetwork = false } = {}) {
  const cleanQuery = String(query || "").trim().slice(0, 90);
  if (!cleanQuery || !allowNetwork) {
    return { status: "procedural-fallback", reason: allowNetwork ? "empty-query" : "network-disabled", asset: null };
  }
  const words = cleanQuery.toLowerCase().split(/\s+/).filter(Boolean);
  const candidates = await searchWikimedia(cleanQuery);
  const ranked = candidates
    .map((c) => ({ ...c, score: scoreCandidate(c, words, usedUrls) }))
    .filter((c) => c.score >= 0.35)
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  if (!best) return { status: "procedural-fallback", reason: "no-relevant-asset", asset: null };
  const dl = await downloadToCache(best.url);
  if (!dl) return { status: "procedural-fallback", reason: "download-failed", asset: null };
  usedUrls.add(best.url);
  return { status: "resolved", asset: { ...best, localPath: dl.localPath, cached: dl.cached } };
}

module.exports = {
  isSafeHttpsUrl,
  scoreCandidate,
  resolveAssetForShot,
};
