/**
 * n8n Code Node: Parse and Format Documentary Script
 * Mode: Run Once for All Items
 */
const items = $input.all();
if (!Array.isArray(items) || items.length === 0) {
  throw new Error("Script parsing failed: No items received from Gemini node.");
}

const sourceNodeItems = $("Merge Scraped and Tavily Data").all();

function extractJsonFromOutput(raw) {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    if (raw.content && typeof raw.content === "object" && Array.isArray(raw.content.parts)) {
      const textPart = raw.content.parts.map((p) => p.text || "").join("\n").trim();
      return extractJsonFromOutput(textPart);
    }
    if (typeof raw.text === "string") {
      return extractJsonFromOutput(raw.text);
    }
    if (raw.title || raw.scenes) return raw;
  }
  if (typeof raw === "string") {
    const cleaned = raw
      .replace(/^\s*```(?:json)?\s*/i, "")
      .replace(/\s*```\s*$/i, "")
      .trim();
    return JSON.parse(cleaned);
  }
  throw new Error("Unexpected Gemini response format: " + JSON.stringify(raw).slice(0, 300));
}

function formatScriptForChat(scriptObj, sourceMeta) {
  const lines = [];
  lines.push(`# ${scriptObj.title || sourceMeta.website_title || "Documentary Script"}`);
  lines.push(`**Source:** ${sourceMeta.website_url || ""}`);
  lines.push(`**Language:** ${scriptObj.language || sourceMeta.language || "English"} | **Duration:** ${scriptObj.duration_minutes || sourceMeta.duration_minutes || 3} min`);
  if (scriptObj.logline) {
    lines.push(`\n**Logline:** ${scriptObj.logline}`);
  }
  if (scriptObj.hook) {
    lines.push(`\n## Hook\n${scriptObj.hook}`);
  }
  lines.push(`\n## Scenes`);
  for (const scene of scriptObj.scenes || []) {
    lines.push(`\n### Scene ${scene.scene_number ?? ""}: ${scene.section_title || ""} (${scene.duration_seconds ?? 30}s)`);
    if (scene.narration) lines.push(`**Narration:** ${scene.narration}`);
    if (scene.visual_suggestion) lines.push(`**Visual:** ${scene.visual_suggestion}`);
    if (scene.on_screen_text) lines.push(`**On-Screen Text:** ${scene.on_screen_text}`);
  }
  if (scriptObj.outro) {
    lines.push(`\n## Outro\n${scriptObj.outro}`);
  }
  return lines.join("\n");
}

return items.map((item, idx) => {
  const sourceMeta = sourceNodeItems[idx]?.json || {};
  const scriptObj = extractJsonFromOutput(item.json);

  if (!scriptObj || typeof scriptObj !== "object" || !Array.isArray(scriptObj.scenes) || scriptObj.scenes.length === 0) {
    throw new Error("Script validation failed: Gemini output missing non-empty 'scenes' array.");
  }

  const formattedChatText = formatScriptForChat(scriptObj, sourceMeta);

  return {
    json: {
      output: formattedChatText,
      research_id: sourceMeta.research_id || "",
      scraping_id: sourceMeta.scraping_id || "",
      website_url: sourceMeta.website_url || "",
      website_title: sourceMeta.website_title || "",
      language: scriptObj.language || sourceMeta.language || "English",
      duration_minutes: scriptObj.duration_minutes || sourceMeta.duration_minutes || 3,
      duration_seconds: scriptObj.duration_seconds || sourceMeta.duration_seconds || 180,
      target_audience: sourceMeta.target_audience || "General Audience",
      content_format: sourceMeta.content_format || "documentary",
      script_style: sourceMeta.script_style || "Professional and Cinematic",
      script: {
        title: String(scriptObj.title || "").trim(),
        logline: String(scriptObj.logline || "").trim(),
        hook: String(scriptObj.hook || "").trim(),
        scenes: scriptObj.scenes,
        outro: String(scriptObj.outro || "").trim(),
        source_facts_used: Array.isArray(scriptObj.source_facts_used) ? scriptObj.source_facts_used : [],
      },
      source_links: sourceMeta.source_links || [],
      tavily_status: sourceMeta.tavily_status || "unavailable",
      tavily_sources: sourceMeta.tavily_sources || [],
      image_urls: sourceMeta.image_urls || [],
      script_status: "draft_generated",
      human_review_required: true,
      publication_allowed: false,
      generated_at: new Date().toISOString(),
    },
  };
});
