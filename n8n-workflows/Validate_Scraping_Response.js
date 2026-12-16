/**
 * n8n Code Node: Validate Scraping Response
 * Mode: Run Once for All Items (compatible with n8n v1.123.x Code node v2)
 *
 * Validates the response from POST /api/scrape/static before passing
 * untrusted scraped content to the cleaning & preparation stage.
 */

const items = $input.all();

if (!Array.isArray(items) || items.length === 0) {
  throw new Error("Validation failed: No input items received from Fetch Website Scraped Data.");
}

function isPlainObject(val) {
  return val !== null && typeof val === "object" && !Array.isArray(val);
}

function isValidHttpUrl(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return /^https?:\/\/[^/\s?#]+(?:[/?#][^\s]*)?$/i.test(trimmed);
}

function hasNonEmptyText(val) {
  return typeof val === "string" && val.replace(/\s+/g, " ").trim().length > 0;
}

const validatedItems = items.map((item, index) => {
  let payload = item?.json;

  // Handle stringified JSON payloads if an upstream node returned raw text
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      throw new Error(`Validation failed (item ${index}): Response body is malformed JSON string.`);
    }
  }

  if (!isPlainObject(payload)) {
    throw new Error(`Validation failed (item ${index}): Expected a JSON object response from scraping API.`);
  }

  if (payload.success !== true) {
    const apiMsg = payload.message || payload.error || "API returned success !== true";
    throw new Error(`Validation failed (item ${index}): Scraping API was unsuccessful (${apiMsg}).`);
  }

  if (!isPlainObject(payload.data)) {
    throw new Error(`Validation failed (item ${index}): Missing or invalid 'data' object in API response.`);
  }

  const data = payload.data;

  // Validate website URL
  if (!isValidHttpUrl(data.url)) {
    throw new Error(
      `Validation failed (item ${index}): Missing or invalid website URL in 'data.url'.`
    );
  }

  // Validate website content availability across main_content, paragraphs, or raw_text
  const hasMainContent = hasNonEmptyText(data.main_content);
  const hasRawText = hasNonEmptyText(data.raw_text);
  const validParagraphs = Array.isArray(data.paragraphs)
    ? data.paragraphs.filter((p) => hasNonEmptyText(p))
    : [];
  const hasParagraphs = validParagraphs.length > 0;

  if (!hasMainContent && !hasRawText && !hasParagraphs) {
    throw new Error(
      `Validation failed (item ${index}): Website content is empty (no main_content, paragraphs, or raw_text found for ${data.url}).`
    );
  }

  return {
    json: {
      success: true,
      method: typeof payload.method === "string" ? payload.method : "cheerio",
      id: payload.id ?? null,
      data,
      validation: {
        valid: true,
        validated_at: new Date().toISOString(),
        has_main_content: hasMainContent,
        has_raw_text: hasRawText,
        paragraph_count: validParagraphs.length,
      },
    },
  };
});

return validatedItems;
