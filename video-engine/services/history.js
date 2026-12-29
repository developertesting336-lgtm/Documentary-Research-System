const { VisualHistoryManager } = require("../src/animations/identity/VisualHistoryManager");

// Neon SQL over HTTPS. Keep the connection string server-side and restrict
// destinations to standard Neon endpoints. Never fall back on network failure.
async function openHistory(connection = process.env.VISUAL_HISTORY_DATABASE_URL) {
  if (!connection) {
    const manager = new VisualHistoryManager();
    const recent = manager.getRecent();
    return { recent, commit: entry => manager.record(entry, recent) };
  }
  let url;
  try { url = new URL(connection); } catch { throw new Error("Invalid history database URL"); }
  if (!/^postgres(ql)?:$/.test(url.protocol) ||
      !/^ep-[a-z0-9-]+\.[a-z0-9-]+\.(aws|azure)\.neon\.tech$/.test(url.hostname)) {
    throw new Error("Expected a standard Neon PostgreSQL endpoint");
  }
  const endpoint = "https://" + url.hostname.replace(/^[^.]+/, "api") + "/sql";
  async function sql(query, params = []) {
    const response = await fetch(endpoint, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(20000),
      headers: { "Content-Type": "application/json", "Neon-Connection-String": connection },
      body: JSON.stringify({ query, params }),
    });
    if (!response.ok) throw new Error("Neon visual history request failed: " + response.status);
    return (await response.json()).rows;
  }
  await sql("CREATE TABLE IF NOT EXISTS framewrite_history (id int PRIMARY KEY, revision bigint NOT NULL, entries jsonb NOT NULL)");
  await sql("INSERT INTO framewrite_history VALUES (1,0,'[]') ON CONFLICT DO NOTHING");
  const [row] = await sql("SELECT revision, entries FROM framewrite_history WHERE id=1");
  const entries = typeof row.entries === "string" ? JSON.parse(row.entries) : row.entries;
  if (!Array.isArray(entries)) throw new Error("Invalid Neon history");
  return {
    recent: entries.slice(-20),
    async commit(entry) {
      const updated = [...entries, { ...entry, createdAt: new Date().toISOString() }].slice(-50);
      const result = await sql(
        "UPDATE framewrite_history SET entries=$1::jsonb, revision=revision+1 WHERE id=1 AND revision=$2 RETURNING revision",
        [JSON.stringify(updated), String(row.revision)]
      );
      if (!result.length) throw new Error("Concurrent render changed history. Retry this render.");
    },
  };
}

module.exports = { openHistory };
