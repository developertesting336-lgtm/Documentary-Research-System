const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { randomUUID } = require("node:crypto");

const HISTORY_FILE = process.env.VISUAL_HISTORY_FILE ||
  path.join(os.homedir(), ".framewrite", "visual-history.json");
const legacy = path.resolve(__dirname, "../../../.tmp/visual-history.json");

class VisualHistoryManager {
  constructor(filePath = HISTORY_FILE) {
    this.filePath = filePath;
  }

  loadAll() {
    let file = this.filePath;
    if (!fs.existsSync(file) && file === HISTORY_FILE && !process.env.VISUAL_HISTORY_FILE) file = legacy;
    if (!fs.existsSync(file)) return [];
    const rows = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!Array.isArray(rows)) throw new Error("Invalid visual history");
    return rows;
  }

  getRecent(limit = 20) {
    return this.loadAll().slice(-limit);
  }

  record(entry, expected) {
    const file = this.filePath;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const lock = file + ".lock";
    const tmp = file + "." + randomUUID();
    const fd = fs.openSync(lock, "wx", 0o600);
    try {
      const rows = this.loadAll();
      if (expected && JSON.stringify(rows.slice(-20)) !== JSON.stringify(expected)) {
        throw new Error("Visual history changed during render. Retry with fresh history.");
      }
      rows.push({ ...entry, createdAt: new Date().toISOString() });
      fs.writeFileSync(tmp, JSON.stringify(rows.slice(-50)), { mode: 0o600 });
      fs.renameSync(tmp, file);
      return true;
    } finally {
      fs.closeSync(fd);
      fs.rmSync(lock, { force: true });
      fs.rmSync(tmp, { force: true });
    }
  }
}
module.exports = { VisualHistoryManager, HISTORY_FILE };
