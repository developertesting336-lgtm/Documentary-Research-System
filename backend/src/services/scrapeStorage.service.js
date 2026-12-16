const fs = require("fs/promises");
const os = require("os");
const path = require("path");

const STORAGE_ROOT =
  process.env.STORAGE_DIR ||
  (process.env.VERCEL
    ? path.join(os.tmpdir(), "documentary-research-storage")
    : path.resolve(__dirname, "../../storage"));
const RAW_HTML_DIR = path.join(STORAGE_ROOT, "raw-html");
const JSON_DIR = path.join(STORAGE_ROOT, "json");

/**
 * Validates and normalizes a scrape record ID (file stem, with or without .json).
 */
function normalizeId(rawId) {
  if (!rawId || typeof rawId !== "string") {
    const err = new Error("Record id is required");
    err.status = 400;
    throw err;
  }

  const trimmed = rawId.trim().replace(/\.json$/i, "");
  if (!trimmed || trimmed.includes("..") || !/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    const err = new Error("Invalid record id");
    err.status = 400;
    throw err;
  }

  return trimmed;
}

function getJsonPath(id) {
  return path.join(JSON_DIR, `${id}.json`);
}

async function readJsonFile(filePath) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") {
      const notFound = new Error("Scraped record not found");
      notFound.status = 404;
      throw notFound;
    }
    throw err;
  }
}

/**
 * Lists stored scrape records with optional search and pagination.
 */
async function listScrapes({ search = "", page = 1, limit = 20 } = {}) {
  await fs.mkdir(JSON_DIR, { recursive: true });
  const entries = await fs.readdir(JSON_DIR, { withFileTypes: true });
  const jsonFiles = entries.filter((e) => e.isFile() && e.name.endsWith(".json"));

  const items = await Promise.all(
    jsonFiles.map(async (entry) => {
      const filePath = path.join(JSON_DIR, entry.name);
      const id = entry.name.replace(/\.json$/i, "");
      try {
        const [stat, content] = await Promise.all([
          fs.stat(filePath),
          fs.readFile(filePath, "utf8"),
        ]);
        const data = JSON.parse(content);
        return {
          id,
          url: data.url || null,
          title: data.title || null,
          description: data.meta?.description || data.description || null,
          created_at: data.scraped_at || stat.birthtime.toISOString(),
          updated_at: data.updated_at || stat.mtime.toISOString(),
          json_file: entry.name,
        };
      } catch {
        return null;
      }
    })
  );

  let records = items.filter(Boolean);

  if (search && typeof search === "string") {
    const q = search.trim().toLowerCase();
    records = records.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        (r.url && r.url.toLowerCase().includes(q)) ||
        (r.title && r.title.toLowerCase().includes(q))
    );
  }

  records.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const total = records.length;
  const start = (safePage - 1) * safeLimit;
  const paginated = records.slice(start, start + safeLimit);

  return {
    total,
    page: safePage,
    limit: safeLimit,
    count: paginated.length,
    records: paginated,
  };
}

/**
 * Fetches a single scraped record by ID.
 */
async function getScrapeById(rawId) {
  const id = normalizeId(rawId);
  const data = await readJsonFile(getJsonPath(id));
  return { id, data };
}

/**
 * Updates fields on an existing scraped record by ID.
 */
async function updateScrapeById(rawId, updates) {
  const id = normalizeId(rawId);
  if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
    const err = new Error("Request body must be a JSON object");
    err.status = 400;
    throw err;
  }

  const filePath = getJsonPath(id);
  const existing = await readJsonFile(filePath);

  // Protect storage metadata from accidental overwrite
  const { storage: _ignoredStorage, ...safeUpdates } = updates;
  const updated = {
    ...existing,
    ...safeUpdates,
    storage: existing.storage,
    updated_at: new Date().toISOString(),
  };

  await fs.writeFile(filePath, JSON.stringify(updated, null, 2), "utf8");
  return { id, data: updated };
}

/**
 * Deletes a scraped record (and its raw HTML artifact if present) by ID.
 */
async function deleteScrapeById(rawId) {
  const id = normalizeId(rawId);
  const filePath = getJsonPath(id);
  const existing = await readJsonFile(filePath);

  await fs.unlink(filePath);

  const rawHtmlFile = existing?.storage?.raw_html_file;
  if (rawHtmlFile) {
    const htmlPath = path.join(RAW_HTML_DIR, path.basename(rawHtmlFile));
    await fs.unlink(htmlPath).catch(() => {});
  }

  return { id, deleted: true };
}

module.exports = {
  listScrapes,
  getScrapeById,
  updateScrapeById,
  deleteScrapeById,
};
