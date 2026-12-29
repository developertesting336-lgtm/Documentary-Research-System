// Vercel Node function. Proxies POST /workflow/job-start -> n8n /webhook/documentary-job-start.
export default async function handler(req, res) {
  const startedAt = Date.now();
  res.setHeader("Cache-Control", "private, no-store");

  const fail = (status, message) => {
    console.error(
      `[api/job-start] <- ${status} (${Date.now() - startedAt}ms): ${message}`
    );
    return res.status(status).json({ success: false, message });
  };

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return fail(405, "Use POST.");
  }

  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) {
    return fail(415, "Expected application/json.");
  }

  if (req.headers.origin && req.headers.origin !== "https://" + req.headers.host) {
    return fail(403, "Cross-origin request denied.");
  }

  const key = process.env.WORKFLOW_API_KEY?.trim();
  let endpoint;
  try {
    const rawUrl = new URL(process.env.WORKFLOW_API_URL);
    if (
      !key ||
      rawUrl.protocol !== "https:" ||
      rawUrl.username ||
      rawUrl.password ||
      rawUrl.search ||
      rawUrl.hash
    ) {
      throw new Error();
    }
    endpoint = new URL("/webhook/documentary-job-start", rawUrl.origin);
  } catch {
    return fail(
      503,
      "Configure WORKFLOW_API_URL and WORKFLOW_API_KEY on the server."
    );
  }

  const { url: rawInputUrl, topic: rawTopic, jobId } = req.body || {};

  if (typeof jobId !== "string" || !/^[a-f0-9]{32}$/i.test(jobId.trim())) {
    return fail(400, "A valid 32-character hex jobId is required.");
  }

  const payload = { jobId: jobId.trim().toLowerCase() };

  if (typeof rawInputUrl === "string" && rawInputUrl.trim()) {
    try {
      const value = rawInputUrl.trim();
      if (value.length > 2048) throw new Error();
      const parsed = new URL(value);
      if (
        parsed.protocol !== "https:" ||
        parsed.username ||
        parsed.password ||
        parsed.port ||
        !/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(parsed.hostname) ||
        /\.(local|localhost|internal|home|lan|test)$/i.test(parsed.hostname)
      ) {
        throw new Error();
      }
      parsed.hash = "";
      payload.url = parsed.href;
    } catch {
      return fail(400, "Enter a valid public HTTPS website URL.");
    }
  } else if (typeof rawTopic === "string" && rawTopic.trim()) {
    const cleaned = rawTopic.trim();
    if (cleaned.length > 2048) {
      return fail(400, "Topic must be under 2048 characters.");
    }
    payload.topic = cleaned;
  } else {
    return fail(400, "Provide either a topic or a website URL.");
  }

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(55000),
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify(payload),
    });

    const text = await upstream.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      if (upstream.ok) {
        return fail(502, "Invalid JSON response received from the workflow.");
      }
    }

    if (!upstream.ok) {
      const upstreamMsg =
        body?.message || body?.error || "";
      if ([401, 403].includes(upstream.status)) {
        return fail(upstream.status, upstreamMsg || "Workflow access denied. Check server credentials.");
      }
      if (upstream.status === 402) {
        return fail(402, upstreamMsg || "Hosting or billing restriction encountered (HTTP 402).");
      }
      if (upstream.status === 429) {
        return fail(429, upstreamMsg || "Workflow is busy. Please wait and retry.");
      }
      if (upstream.status === 503) {
        return fail(503, upstreamMsg || "Workflow unavailable. Try again shortly.");
      }
      if (upstream.status === 504) {
        return fail(504, upstreamMsg || "Workflow timed out upstream.");
      }
      return fail(upstream.status, upstreamMsg || `Workflow HTTP ${upstream.status}.`);
    }

    return res.status(200).json(body || { status: "pending", jobId: payload.jobId });
  } catch (err) {
    if (err.name === "TimeoutError") {
      return fail(504, "Timed out starting the documentary job.");
    }
    return fail(502, "Could not reach the workflow server.");
  }
}
