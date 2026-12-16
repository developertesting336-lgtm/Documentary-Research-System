const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const axios = require("axios");
const cheerio = require("cheerio");

// ==========================================
// CONFIGURATION
// ==========================================

const STORAGE_ROOT =
  process.env.STORAGE_DIR ||
  (process.env.VERCEL
    ? path.join(os.tmpdir(), "documentary-research-storage")
    : path.resolve(__dirname, "../../storage"));

const RAW_HTML_DIR = path.join(STORAGE_ROOT, "raw-html");
const JSON_DIR = path.join(STORAGE_ROOT, "json");

const CONFIG = {
  timeout: 20000,
  maxRetries: 2,
  retryDelay: 2000,
  maxRetryDelay: 15000,
  maxRedirects: 5,
  maxContentLength: 10 * 1024 * 1024,
};

const DEFAULT_HEADERS = {
  "User-Agent": "DocumentaryResearchBot/1.0",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanText(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function createError(message, status, details = {}) {
  const error = new Error(message);
  error.status = status;
  error.details = details;
  return error;
}

// ==========================================
// URL VALIDATION
// ==========================================

function validateHttpUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    throw createError(
      "A non-empty 'url' string is required.",
      400
    );
  }

  let parsed;

  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw createError("Invalid URL format.", 400);
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw createError(
      "Only HTTP and HTTPS URLs are supported.",
      400
    );
  }

  if (parsed.username || parsed.password) {
    throw createError(
      "URLs containing credentials are not allowed.",
      400
    );
  }

  parsed.hash = "";

  return parsed.toString();
}

// ==========================================
// URL RESOLUTION
// ==========================================

function resolveUrl(rawRef, baseUrl) {
  if (!rawRef || !rawRef.trim()) return "";

  try {
    const resolved = new URL(rawRef.trim(), baseUrl);

    if (!["http:", "https:"].includes(resolved.protocol)) {
      return "";
    }

    resolved.hash = "";

    return resolved.toString();
  } catch {
    return "";
  }
}

// ==========================================
// REMOVE DUPLICATES
// ==========================================

function uniqueBy(items, key) {
  const seen = new Set();

  return items.filter((item) => {
    const value = item[key];

    if (!value || seen.has(value)) {
      return false;
    }

    seen.add(value);
    return true;
  });
}

// ==========================================
// SAFE FILE NAME
// ==========================================

function buildFileStem(targetUrl) {
  const { hostname, pathname } = new URL(targetUrl);

  const slug = `${hostname}${pathname}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-");

  const id = crypto.randomBytes(4).toString("hex");

  return `${slug || "page"}-${timestamp}-${id}`;
}

// ==========================================
// RETRY DELAY
// ==========================================

function getRetryDelay(error, attempt) {
  const retryAfter = error.response?.headers?.["retry-after"];

  if (retryAfter) {
    const seconds = Number(retryAfter);

    if (Number.isFinite(seconds) && seconds >= 0) {
      return seconds * 1000;
    }

    const retryDate = Date.parse(retryAfter);

    if (!Number.isNaN(retryDate)) {
      return Math.max(0, retryDate - Date.now());
    }
  }

  return Math.min(
    CONFIG.retryDelay * Math.pow(2, attempt),
    CONFIG.maxRetryDelay
  );
}

// ==========================================
// FETCH WEBSITE WITH RETRY
// ==========================================

async function fetchWithRetry(targetUrl) {
  for (
    let attempt = 0;
    attempt <= CONFIG.maxRetries;
    attempt++
  ) {
    try {
      console.log(
        `[Scraper] Attempt ${attempt + 1}: ${targetUrl}`
      );

      const response = await axios.get(targetUrl, {
        timeout: CONFIG.timeout,
        maxRedirects: CONFIG.maxRedirects,
        maxContentLength: CONFIG.maxContentLength,
        headers: DEFAULT_HEADERS,
        responseType: "text",
      });

      return {
        response,
        attempts: attempt + 1,
      };
    } catch (error) {
      const status = error.response?.status;

      console.error(
        `[Scraper] Failed: ${status || error.code || error.message}`
      );

      // Do not retry access-denied requests.
      if (status === 403 || status === 401) {
        throw createError(
          `Target website denied access (HTTP ${status}).`,
          403,
          {
            targetStatus: status,
            retryable: false,
            fallbackRecommended: true,
          }
        );
      }

      // Page not found.
      if (status === 404) {
        throw createError(
          "Target website page was not found.",
          404,
          {
            targetStatus: 404,
            retryable: false,
          }
        );
      }

      const retryableStatus = [
        408, 429, 500, 502, 503, 504,
      ].includes(status);

      const retryableNetworkError = [
        "ECONNRESET",
        "ECONNABORTED",
        "ETIMEDOUT",
        "EAI_AGAIN",
        "ECONNREFUSED",
      ].includes(error.code);

      const canRetry =
        retryableStatus || retryableNetworkError;

      if (canRetry && attempt < CONFIG.maxRetries) {
        const delay = getRetryDelay(error, attempt);

        // Respect long Retry-After periods by ending
        // this request instead of retrying too early.
        if (delay <= CONFIG.maxRetryDelay) {
          console.log(`[Scraper] Retrying in ${delay}ms`);

          await sleep(delay);
          continue;
        }
      }

      throw createError(
        status
          ? `Target URL responded with status ${status}`
          : `Failed to fetch URL: ${error.message}`,
        status === 429 ? 429 : status ? 502 : 504,
        {
          targetStatus: status || null,
          errorCode: error.code || null,
          attempts: attempt + 1,
          retryable: canRetry,
          retryAfter:
            error.response?.headers?.["retry-after"] || null,
          fallbackRecommended: true,
        }
      );
    }
  }
}

// ==========================================
// CHEERIO CONTENT EXTRACTION
// ==========================================

function extractWithCheerio(html, pageUrl) {
  const $ = cheerio.load(html);

  const title =
    cleanText($("title").first().text()) ||
    cleanText(
      $('meta[property="og:title"]').attr("content")
    );

  // ========================================
  // METADATA
  // ========================================

  const metadata = {
    lang: cleanText($("html").attr("lang")),

    description: cleanText(
      $('meta[name="description"]').attr("content")
    ),

    keywords: cleanText(
      $('meta[name="keywords"]').attr("content")
    ),

    author: cleanText(
      $('meta[name="author"]').attr("content")
    ),

    publishedTime:
      $('meta[property="article:published_time"]')
        .attr("content") ||
      $('meta[name="date"]').attr("content") ||
      "",

    modifiedTime:
      $('meta[property="article:modified_time"]')
        .attr("content") || "",

    canonical: resolveUrl(
      $('link[rel="canonical"]').attr("href"),
      pageUrl
    ),

    ogTitle: cleanText(
      $('meta[property="og:title"]').attr("content")
    ),

    ogDescription: cleanText(
      $('meta[property="og:description"]').attr("content")
    ),

    ogImage: resolveUrl(
      $('meta[property="og:image"]').attr("content"),
      pageUrl
    ),
  };

  Object.keys(metadata).forEach((key) => {
    if (!metadata[key]) {
      delete metadata[key];
    }
  });

  const baseUrl =
    resolveUrl($("base[href]").first().attr("href"), pageUrl) ||
    pageUrl;

  // Remove non-content elements from extraction.
  // Original HTML is preserved separately.

  $(
    "script, style, noscript, iframe, template"
  ).remove();

  // ========================================
  // HEADINGS
  // ========================================

  const headings = [];

  $("h1, h2, h3, h4, h5, h6").each((_, el) => {
    const text = cleanText($(el).text());

    if (text) {
      headings.push({
        tag: el.tagName.toLowerCase(),
        text,
      });
    }
  });

  // ========================================
  // PARAGRAPHS
  // ========================================

  const paragraphs = [];

  $("p").each((_, el) => {
    const text = cleanText($(el).text());

    if (text) {
      paragraphs.push(text);
    }
  });

  // ========================================
  // LINKS
  // ========================================

  const links = [];

  $("a[href]").each((_, el) => {
    const href = resolveUrl(
      $(el).attr("href"),
      baseUrl
    );

    if (!href) return;

    links.push({
      text: cleanText($(el).text()),
      href,
      isExternal:
        new URL(href).hostname !==
        new URL(pageUrl).hostname,
    });
  });

  const uniqueLinks = uniqueBy(links, "href");

  // ========================================
  // IMAGES
  // ========================================

  const images = [];

  $("img").each((_, el) => {
    const rawSrc =
      $(el).attr("data-src") ||
      $(el).attr("data-lazy-src") ||
      $(el).attr("src");

    const src = resolveUrl(rawSrc, baseUrl);

    if (!src) return;

    images.push({
      src,
      alt: cleanText($(el).attr("alt")),
      title: cleanText($(el).attr("title")),
      width: $(el).attr("width") || null,
      height: $(el).attr("height") || null,
      caption: cleanText(
        $(el).closest("figure").find("figcaption").text()
      ),
    });
  });

  const uniqueImages = uniqueBy(images, "src");

  // ========================================
  // LIST ITEMS
  // ========================================

  const listItems = [];

  $("li").each((_, el) => {
    const text = cleanText($(el).text());

    if (text) {
      listItems.push(text);
    }
  });

  // ========================================
  // TABLE DATA
  // ========================================

  const tables = [];

  $("table").each((index, table) => {
    const rows = [];

    $(table)
      .find("tr")
      .each((_, row) => {
        const cells = [];

        $(row)
          .children("th, td")
          .each((_, cell) => {
            cells.push(cleanText($(cell).text()));
          });

        if (cells.length) {
          rows.push(cells);
        }
      });

    if (rows.length) {
      tables.push({
        tableIndex: index + 1,
        caption: cleanText(
          $(table).find("caption").first().text()
        ),
        rows,
      });
    }
  });

  // ========================================
  // COMPLETE PAGE TEXT
  // ========================================

  const textDocument = cheerio.load($.html());

  textDocument(
    "script, style, noscript, iframe, template"
  ).remove();

  textDocument(
    "p, div, section, article, li, tr, td, th, h1, h2, h3, h4, h5, h6, br"
  ).each((_, el) => {
    textDocument(el).append(" ");
  });

  const rawText = cleanText(
    textDocument("body").text()
  );

  // ========================================
  // MAIN ARTICLE CONTENT
  // ========================================

  textDocument(
    "nav, footer, header, aside"
  ).remove();

  const article =
    textDocument("article").first();

  const main =
    textDocument("main").first();

  const mainContent = cleanText(
    article.length
      ? article.text()
      : main.length
        ? main.text()
        : textDocument("body").text()
  );

  // ========================================
  // FINAL EXTRACTED DATA
  // ========================================

  return {
    url: pageUrl,
    title,
    headings,
    paragraphs,
    links: uniqueLinks,
    images: uniqueImages,

    list_items: [...new Set(listItems)],
    tables,

    raw_text: rawText,
    main_content: mainContent,

    metadata,

    statistics: {
      headings: headings.length,
      paragraphs: paragraphs.length,
      links: uniqueLinks.length,
      images: uniqueImages.length,
      list_items: new Set(listItems).size,
      tables: tables.length,
      characters: rawText.length,
      words: rawText
        ? rawText.split(/\s+/).length
        : 0,
    },
  };
}

// ==========================================
// SAVE RAW HTML AND JSON
// ==========================================

async function persistArtifacts(targetUrl, html, data) {
  await Promise.all([
    fs.mkdir(RAW_HTML_DIR, {
      recursive: true,
    }),

    fs.mkdir(JSON_DIR, {
      recursive: true,
    }),
  ]);

  const stem = buildFileStem(targetUrl);

  const htmlFile = path.join(
    RAW_HTML_DIR,
    `${stem}.html`
  );

  const jsonFile = path.join(
    JSON_DIR,
    `${stem}.json`
  );

  data.storage = {
    raw_html_file: `${stem}.html`,
    json_file: `${stem}.json`,
    raw_html_path: htmlFile,
    json_path: jsonFile,
  };

  await Promise.all([
    fs.writeFile(htmlFile, html, "utf8"),

    fs.writeFile(
      jsonFile,
      JSON.stringify(data, null, 2),
      "utf8"
    ),
  ]);

  return data.storage;
}

// ==========================================
// MAIN STATIC SCRAPING FUNCTION
// ==========================================

async function scrapeStatic(rawUrl) {
  const startedAt = Date.now();

  const validatedUrl = validateHttpUrl(rawUrl);

  const { response, attempts } =
    await fetchWithRetry(validatedUrl);

  const contentType =
    response.headers?.["content-type"] || "";

  if (
    contentType &&
    !contentType.includes("text/html") &&
    !contentType.includes("application/xhtml+xml")
  ) {
    throw createError(
      "Target URL did not return an HTML page.",
      415,
      {
        contentType,
      }
    );
  }

  const html =
    typeof response.data === "string"
      ? response.data
      : String(response.data ?? "");

  if (!html.trim()) {
    throw createError(
      "Target website returned empty content.",
      502
    );
  }

  const finalUrl =
    response.request?.res?.responseUrl ||
    validatedUrl;

  const data = extractWithCheerio(html, finalUrl);

  data.scraping = {
    method: "cheerio",
    requested_url: validatedUrl,
    final_url: finalUrl,
    http_status: response.status,
    content_type: contentType,
    attempts,
    scraped_at: new Date().toISOString(),
    execution_time_ms: Date.now() - startedAt,
    html_size_bytes: Buffer.byteLength(html, "utf8"),
  };

  await persistArtifacts(finalUrl, html, data);

  console.log(`[Scraper] Successfully scraped: ${finalUrl}`);

  return data;
}

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  scrapeStatic,
  extractWithCheerio,
  validateHttpUrl,
};