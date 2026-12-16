/**
 * n8n Code Node: Merge Scraped and Tavily Data
 * Mode: Run Once for All Items
 *
 * Combines cleaned website scraping data with Tavily external search results
 * so Gemini can generate an accurate, well-researched documentary script.
 */

const tavilyItems = $input.all();
const scrapedItems = $("Clean and Prepare Scraped Data").all();

if (!Array.isArray(scrapedItems) || scrapedItems.length === 0) {
  throw new Error("Merge failed: No cleaned scraped items found.");
}

return scrapedItems.map((scrapedItem, idx) => {
  const scraped = scrapedItem?.json || {};
  const tavilyRaw = tavilyItems[idx]?.json || {};

  const hasTavilyError = Boolean(tavilyRaw.error);
  const tavilyAnswer = !hasTavilyError && typeof tavilyRaw.answer === "string"
    ? tavilyRaw.answer.trim()
    : "";

  const tavilyResults = !hasTavilyError && Array.isArray(tavilyRaw.results)
    ? tavilyRaw.results
        .filter((r) => r && (r.content || r.title))
        .map((r) => ({
          title: String(r.title || "").trim(),
          url: String(r.url || "").trim(),
          content: String(r.content || "").trim(),
          score: typeof r.score === "number" ? r.score : null,
        }))
    : [];

  const tavilySources = tavilyResults
    .map((r) => r.url)
    .filter((u) => /^https?:\/\//i.test(u));

  return {
    json: {
      ...scraped,
      tavily_status: hasTavilyError || (!tavilyAnswer && tavilyResults.length === 0)
        ? "unavailable"
        : "completed",
      tavily_query: tavilyRaw.query || "",
      tavily_answer: tavilyAnswer,
      tavily_results: tavilyResults,
      tavily_sources: tavilySources,
      combined_sources: Array.from(
        new Set([...(scraped.source_links || []), ...tavilySources])
      ),
    },
  };
});
