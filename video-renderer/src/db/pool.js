const { Pool } = require("pg");
const config = require("../config/env");
const logger = require("../utils/logger");

let pool = null;

if (config.DATABASE_URL) {
  pool = new Pool({
    connectionString: config.DATABASE_URL,
    ssl: config.DATABASE_URL.includes("localhost")
      ? false
      : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
  });

  pool.on("error", (err) => {
    logger.error("Unexpected PostgreSQL pool error", { error: err.message });
  });
} else {
  logger.warn(
    "DATABASE_URL not configured — running video-renderer with local JSON job persistence fallback."
  );
}

module.exports = pool;
