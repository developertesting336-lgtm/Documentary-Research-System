/**
 * n8n Code Node: Extract Target URL
 * Mode: Run Once for All Items
 *
 * Supports 3 triggers:
 * 1. Chat Trigger ($json.chatInput)
 * 2. Webhook API POST ($json.body.url or $json.query.url)
 * 3. Manual Trigger (falls back to default test URL)
 */

const DEFAULT_URL = "https://www.baselineitdevelopment.com/";
const items = $input.all();

function extractHttpUrl(text) {
  if (typeof text !== "string") return "";
  const match = text.trim().match(/https?:\/\/[^\s"'<>]+/i);
  return match ? match[0].replace(/[),.;!?]+$/, "") : "";
}

if (!Array.isArray(items) || items.length === 0) {
  return [{ json: { url: DEFAULT_URL, trigger_source: "manual_default" } }];
}

return items.map((item) => {
  const payload = item?.json || {};

  // 1. Chat Trigger input
  const chatInput = typeof payload.chatInput === "string" ? payload.chatInput.trim() : "";
  if (chatInput) {
    const url = extractHttpUrl(chatInput);
    if (!url) {
      throw new Error(
        "Please send a valid website URL starting with http:// or https:// (e.g., https://www.baselineitdevelopment.com/)."
      );
    }
    return {
      json: {
        url,
        trigger_source: "chat",
        sessionId: payload.sessionId || null,
      },
    };
  }

  // 2. Webhook API input (n8n puts POST body under payload.body and headers under payload.headers)
  const isWebhook = payload.headers !== undefined || payload.body !== undefined || payload.webhookUrl !== undefined;
  if (isWebhook) {
    const rawUrl = payload.body?.url ?? payload.query?.url ?? payload.url ?? "";
    const url = extractHttpUrl(String(rawUrl));
    if (!url) {
      throw new Error(
        'Missing or invalid "url" in API request. Send JSON body: { "url": "https://example.com/" }.'
      );
    }
    return {
      json: {
        url,
        trigger_source: "webhook_api",
      },
    };
  }

  // 3. Direct input or Manual Trigger fallback
  const directUrl = extractHttpUrl(String(payload.url ?? ""));
  if (directUrl) {
    return {
      json: {
        url: directUrl,
        trigger_source: "input",
      },
    };
  }

  return {
    json: {
      url: DEFAULT_URL,
      trigger_source: "manual_default",
    },
  };
});
