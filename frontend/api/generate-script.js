// Vercel Node function. Proxies POST /workflow/generate-script -> n8n webhook.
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
      "Configure WORKFLOW_API_URL and WORKFLOW_API_KEY on Vercel and redeploy."
    );
  }

  let url;
  try {
    const value = req.body?.url;
    if (typeof value !== "string" || value.length > 2048) throw Error();
    url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      !/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(url.hostname) ||
      /\.(local|localhost|internal|home|lan|test)$/i.test(url.hostname)
    ) {
      throw Error();
    }
    url.hash = "";
  } catch {
    return fail(400, "Enter a public HTTPS website URL.");
  }

  console.log(
    `[api/generate-script] -> POST ${endpoint.origin}${endpoint.pathname} (url=${url.hostname})`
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
      body: JSON.stringify({ url: url.href }),
    });

    console.log(
      `[api/generate-script] <- upstream HTTP ${upstream.status} (${Date.now() - startedAt}ms)`
    );

    if (!upstream.ok) {
      if ([401, 403].includes(upstream.status)) {
        return fail(502, "Workflow access denied. Check server credentials.");
      }
      if (upstream.status === 429) {
        return fail(429, "Workflow is busy. Please wait.");
      }
      if (upstream.status === 503) {
        return fail(503, "Workflow unavailable. Try later.");
      }
      if (upstream.status === 504) {
        return fail(504, "Workflow timed out upstream. Check n8n Executions.");
      }
      return fail(502, "Workflow HTTP " + upstream.status + ". Check n8n Executions.");
    }

    const body = await upstream.json();
    const data = Array.isArray(body) ? body[0] : body;
    if (
      !data ||
      data.success === false ||
      !(data.script || data.data?.script || Array.isArray(data.scenes))
    ) {
      return fail(502, "Expected Final Documentary Output from n8n.");
    }

    return res.status(200).json(data);
  } catch (e) {
    if (e.name === "TimeoutError") {
      return fail(504, "Timed out after 120s. Check n8n Executions before resubmitting.");
    }
    return fail(502, "Check the HTTPS proxy, webhook and JSON response.");
  }
}
