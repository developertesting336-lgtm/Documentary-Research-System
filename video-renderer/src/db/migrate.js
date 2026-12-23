const fs = require("node:fs");
const path = require("node:path");
const pool = require("./pool");
const logger = require("../utils/logger");

async function runMigrations() {
  if (!pool) {
    throw new Error("DATABASE_URL is required to run PostgreSQL migrations.");
  }

  const sqlPath = path.join(__dirname, "migrations", "001_video_tables.sql");
  const sql = fs.readFileSync(sqlPath, "utf8");

  await pool.query(sql);
  logger.info("PostgreSQL video migrations applied successfully.");
}

if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error("Migration failed", { error: err.message });
      process.exit(1);
    });
}

module.exports = { runMigrations };
