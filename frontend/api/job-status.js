// Vercel Node function. Proxies POST /workflow/job-status -> n8n /webhook/documentary-job-status.
export default async function handler(req, res) {
  const startedAt = Date.now();
  res.setHeader("Cache-Control", "private, no-store");

  const fail = (status, message) => {
    console.error(
      `[api/job-status] <- ${status} (${Date.now() - startedAt}ms): ${message}`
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
    endpoint = new URL("/webhook/documentary-job-status", rawUrl.origin);
  } catch {
    return fail(
      503,
      "Configure WORKFLOW_API_URL and WORKFLOW_API_KEY on the server."
    );
  }

  const { jobId } = req.body || {};
  if (typeof jobId !== "string" || !/^[a-f0-9]{32}$/i.test(jobId.trim())) {
    return fail(400, "A valid 32-character hex jobId is required.");
  }

  try {
    const upstream = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(25000),
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify({ jobId: jobId.trim().toLowerCase() }),
    });

    const text = await upstream.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      if (upstream.ok) {
        return fail(502, "Invalid JSON response received from the workflow status check.");
      }
    }

    if (!upstream.ok) {
      const upstreamMsg = body?.message || body?.error || "";
      if ([401, 403].includes(upstream.status)) {
        return fail(upstream.status, upstreamMsg || "Workflow access denied.");
      }
      if (upstream.status === 402) {
        return fail(402, upstreamMsg || "Hosting or billing restriction encountered (HTTP 402).");
      }
      if (upstream.status === 429) {
        return fail(429, upstreamMsg || "Rate limit reached while checking status.");
      }
      if (upstream.status === 503) {
        return fail(503, upstreamMsg || "Workflow status service temporarily unavailable.");
      }
      if (upstream.status === 504) {
        return fail(504, upstreamMsg || "Workflow status check timed out.");
      }
      return fail(upstream.status, upstreamMsg || `Workflow status HTTP ${upstream.status}.`);
    }

    if (!body || typeof body !== "object") {
      return fail(502, "Empty response received from workflow status endpoint.");
    }

    return res.status(200).json(body);
  } catch (err) {
    if (err.name === "TimeoutError") {
      return fail(504, "Timed out checking documentary job status.");
    }
    return fail(502, "Could not reach the workflow status server.");
  }
}
