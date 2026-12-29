// Vercel Node function. Proxies legacy synchronous POST /workflow/generate-script -> n8n webhook.
export default async function handler(req, res) {
  const startedAt = Date.now();
  res.setHeader("Cache-Control", "private, no-store");
  const fail = (status, message) => {
    console.error(
      `[api/generate-script] <- ${status} (${Date.now() - startedAt}ms): ${message}`
    );
    return res.status(status).json({ success: false, message });
  };

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return fail(405, "Use POST");
  }
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) {
    return fail(415, "Expected application/json");
  }
  if (req.headers.origin && req.headers.origin !== "https://" + req.headers.host) {
    return fail(403, "Cross-origin request denied");
  }

  const key = process.env.WORKFLOW_API_KEY?.trim();
  let endpoint;
  try {
    endpoint = new URL(process.env.WORKFLOW_API_URL);
    if (
      !key ||
      endpoint.protocol !== "https:" ||
      endpoint.username ||
      endpoint.password ||
      endpoint.search ||
      endpoint.hash ||
      !["/", "/generate-script", "/webhook/generate-script"].includes(
        endpoint.pathname
      )
    ) {
      throw Error();
    }
    if (endpoint.pathname === "/") {
      endpoint.pathname = "/webhook/generate-script";
    }
  } catch {
    return fail(
      503,
      "Configure WORKFLOW_API_URL and WORKFLOW_API_KEY on the server."
    );
  }

  const { url: rawUrl, topic: rawTopic, jobId } = req.body || {};
  const payload = {};

  if (typeof jobId === "string" && jobId.trim()) {
    if (!/^[a-f0-9]{32}$/i.test(jobId.trim())) {
      return fail(400, "jobId must be a 32-character hex string.");
    }
    payload.jobId = jobId.trim().toLowerCase();
  }

  if (typeof rawUrl === "string" && rawUrl.trim()) {
    try {
      const value = rawUrl.trim();
      if (value.length > 2048) throw Error();
      const url = new URL(value);
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.port ||
        !/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(url.hostname) ||
        /\.(local|localhost|internal|home|lan|test)$/i.test(url.hostname)
      ) {
        throw Error();
      }
      url.hash = "";
      payload.url = url.href;
    } catch {
      return fail(400, "Enter a public HTTPS website URL.");
    }
  } else if (typeof rawTopic === "string" && rawTopic.trim()) {
    const cleaned = rawTopic.trim();
    if (cleaned.length > 2048) {
      return fail(400, "Topic must be under 2048 characters.");
    }
    payload.topic = cleaned;
  } else {
    return fail(400, "Provide either a topic or a public HTTPS website URL.");
  }

  console.log(
    `[api/generate-script] -> POST ${endpoint.origin}${endpoint.pathname} (mode=${payload.url ? "url" : "topic"})`
  );

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(120000),
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify(payload),
    });

    console.log(
      `[api/generate-script] <- upstream HTTP ${upstream.status} (${Date.now() - startedAt}ms)`
    );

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
      const upstreamMsg = body?.message || body?.error || "";
      if ([401, 403].includes(upstream.status)) {
        return fail(upstream.status, upstreamMsg || "Workflow access denied. Check server credentials.");
      }
      if (upstream.status === 402) {
        return fail(402, upstreamMsg || "Hosting or billing restriction encountered (HTTP 402).");
      }
      if (upstream.status === 429) {
        return fail(429, upstreamMsg || "Workflow is busy. Please wait.");
      }
      if (upstream.status === 503) {
        return fail(503, upstreamMsg || "Workflow unavailable. Try later.");
      }
      if (upstream.status === 504) {
        return fail(504, upstreamMsg || "Workflow timed out upstream.");
      }
      return fail(502, upstreamMsg || "Workflow HTTP " + upstream.status + ".");
    }

    const data = Array.isArray(body) ? body[0] : body;
    if (!data || typeof data !== "object") {
      return fail(502, "Empty response received from the workflow.");
    }
    if (data.success === false) {
      return fail(422, data.message || data.error || "Documentary generation failed.");
    }
    if (!(data.script || data.data?.script || Array.isArray(data.scenes))) {
      return fail(502, "Expected Final Documentary Output from n8n.");
    }

    return res.status(200).json(data);
  } catch (e) {
    if (e.name === "TimeoutError") {
      return fail(504, "Timed out after 120s. Use async polling for longer jobs.");
    }
    return fail(502, "Check the HTTPS proxy, webhook and JSON response.");
  }
}
