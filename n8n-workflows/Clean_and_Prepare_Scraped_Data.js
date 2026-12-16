/**
 * n8n Code Node: Clean and Prepare Scraped Data
 * Mode: Run Once for All Items (compatible with n8n v1.123.x Code node v2)
 *
 * Cleans validated scraping output, removes navigation/footer noise and duplicates,
 * calculates content metrics, and prepares structured JSON for downstream Gemini analysis.
 * Treats all scraped text strictly as untrusted source material.
 */

const items = $input.all();

if (!Array.isArray(items) || items.length === 0) {
  throw new Error("Preparation failed: No validated items received.");
}

const NOISE_EXACT_PATTERNS = new Set([
  "skip to content",
  "skip to main content",
  "home",
  "menu",
  "toggle navigation",
  "open menu",
  "close menu",
  "search",
  "login",
  "sign in",
  "sign up",
  "register",
  "back to top",
  "read more",
  "learn more",
  "view more",
  "see more",
  "contact us",
  "about us",
  "privacy policy",
  "terms of service",
  "terms and conditions",
  "terms & conditions",
  "cookie policy",
  "all rights reserved",
  "follow us",
  "subscribe",
]);

const NOISE_REGEX_PATTERNS = [
  /^©\s*\d{4}/i,
  /^copyright\s*©?\s*\d{4}/i,
  /all rights reserved\.?$/i,
  /^cookie\s+(policy|settings|preferences)$/i,
  /^skip\s+to\s+(main\s+)?content$/i,
  /^(accept|reject|manage)\s+(all\s+)?cookies$/i,
];

function cleanWhitespace(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeForComparison(text) {
  return cleanWhitespace(text).toLowerCase();
}

function isNoiseText(text) {
  const normalized = normalizeForComparison(text);
  if (!normalized) return true;
  if (NOISE_EXACT_PATTERNS.has(normalized)) return true;
  return NOISE_REGEX_PATTERNS.some((rx) => rx.test(normalized));
}

function isValidHttpUrl(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return /^https?:\/\/[^/\s?#]+(?:[/?#][^\s]*)?$/i.test(trimmed);
}

function deduplicateStrings(list) {
  const seen = new Set();
  const result = [];
  for (const raw of list) {
    const cleaned = cleanWhitespace(raw);
    if (!cleaned || isNoiseText(cleaned)) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

function extractHeadings(rawHeadings) {
  if (!Array.isArray(rawHeadings)) return [];
  const extracted = rawHeadings
    .map((h) => {
      if (typeof h === "string") return h;
      if (h && typeof h === "object") return h.text ?? h.title ?? "";
      return "";
    })
    .filter(Boolean);
  return deduplicateStrings(extracted);
}

function extractParagraphs(rawParagraphs) {
  if (!Array.isArray(rawParagraphs)) return [];
  return deduplicateStrings(
    rawParagraphs.filter((p) => typeof p === "string")
  );
}

function extractSourceLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return [];
  const seen = new Set();
  const urls = [];

  for (const item of rawLinks) {
    let url = "";
    let label = "";

    if (typeof item === "string") {
      url = item.trim();
    } else if (item && typeof item === "object") {
      url = String(item.href ?? item.url ?? "").trim();
      label = cleanWhitespace(item.text ?? "");
    }

    if (!isValidHttpUrl(url)) continue;
    if (label && isNoiseText(label) && label.toLowerCase() === "skip to content") {
      continue;
    }

    const normalizedUrl = url.replace(/#.*$/, "");
    if (!seen.has(normalizedUrl)) {
      seen.add(normalizedUrl);
      urls.push(normalizedUrl);
    }
  }

  return urls;
}

function extractImageUrls(rawImages) {
  if (!Array.isArray(rawImages)) return [];
  const seen = new Set();
  const urls = [];

  for (const item of rawImages) {
    let url = "";
    if (typeof item === "string") {
      url = item.trim();
    } else if (item && typeof item === "object") {
      url = String(item.src ?? item.url ?? "").trim();
    }

    if (!isValidHttpUrl(url)) continue;
    if (!seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }
  }

  return urls;
}

function cleanMainContent(rawText) {
  const normalized = cleanWhitespace(rawText);
  if (!normalized) return "";

  const lines = normalized
    .split(/\n+/)
    .map((line) => cleanWhitespace(line))
    .filter((line) => line && !isNoiseText(line));

  return deduplicateStrings(lines).join("\n\n");
}

function generateResearchId() {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `res_${ts}_${rand}`;
}

const preparedItems = items.map((item) => {
  const payload = item.json || {};
  const data = payload.data || {};

  const websiteUrl = String(data.url || "").trim();
  const websiteTitle = cleanWhitespace(
    data.title || data.metadata?.title || data.metadata?.ogTitle || ""
  );

  const headings = extractHeadings(data.headings);
  const paragraphs = extractParagraphs(data.paragraphs);
  const sourceLinks = extractSourceLinks(data.links);
  const imageUrls = extractImageUrls(data.images);

  // Primary: main_content; Fallbacks: paragraphs -> raw_text
  let cleanedContent = cleanMainContent(data.main_content);
  if (!cleanedContent && paragraphs.length > 0) {
    cleanedContent = paragraphs.join("\n\n");
  }
  if (!cleanedContent) {
    cleanedContent = cleanMainContent(data.raw_text);
  }

  const wordCount = cleanedContent
    ? cleanedContent.split(/\s+/).filter(Boolean).length
    : 0;
  const characterCount = cleanedContent.length;

  const originalScrapingId =
    payload.id ||
    (data.storage?.json_file
      ? String(data.storage.json_file).replace(/\.json$/i, "")
      : "");

  return {
    json: {
      research_id: generateResearchId(),
      scraping_id: originalScrapingId,
      website_url: websiteUrl,
      website_title: websiteTitle,
      cleaned_content: cleanedContent,
      headings,
      paragraphs,
      source_links: sourceLinks,
      image_urls: imageUrls,
      word_count: wordCount,
      character_count: characterCount,
      language: "English",
      duration_minutes: 3,
      duration_seconds: 180,
      target_audience: "General Audience",
      content_format: "documentary",
      script_style: "Professional and Cinematic",
      scraping_status: "completed",
      content_validation_passed: true,
      ready_for_ai_analysis: true,
      human_review_required: true,
      publication_allowed: false,
    },
  };
});

return preparedItems;
