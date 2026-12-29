const fs = require("node:fs");
const path = require("node:path");

const HISTORY_FILE = path.resolve(
  __dirname,
  "..",
  "..",
  "..",
  ".tmp",
  "visual-history.json"
);
const MAX_STORED = 50;

/**
 * Persistent cross-video visual memory stored on disk (survives restarts &
 * reloads). Compares every new generation against at least the last 20 videos.
 */
class VisualHistoryManager {
  constructor(filePath = HISTORY_FILE) {
    this.filePath = filePath;
  }

  loadAll() {
    try {
      if (!fs.existsSync(this.filePath)) return [];
      const raw = JSON.parse(fs.readFileSync(this.filePath, "utf8"));
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  getRecent(limit = 20) {
    return this.loadAll().slice(-limit);
  }

  record(entry) {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const existing = this.loadAll();
      const updated = [
        ...existing,
        {
          ...entry,
          createdAt: new Date().toISOString(),
        },
      ].slice(-MAX_STORED);
      fs.writeFileSync(this.filePath, JSON.stringify(updated, null, 2), "utf8");
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = {
  VisualHistoryManager,
  HISTORY_FILE,
};
