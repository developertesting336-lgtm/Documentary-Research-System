const config = require("../config/env");

/**
 * Authenticates private video renderer endpoints using VIDEO_API_SECRET.
 * In development with no secret configured, only loopback requests are permitted.
 */
function requireVideoAuth(req, res, next) {
  const configuredSecret = (config.VIDEO_API_SECRET || "").trim();

  if (!configuredSecret) {
    const ip = req.ip || req.socket?.remoteAddress || "";
    const isLocal =
      config.NODE_ENV !== "production" &&
      (ip.includes("127.0.0.1") || ip === "::1" || ip.includes("::ffff:127.0.0.1"));
    if (isLocal) return next();
    return res.status(503).json({
      success: false,
      error: "VIDEO_API_SECRET is not configured on the server.",
    });
  }

  const headerName = (config.N8N_WEBHOOK_HEADER_NAME || "x-api-key").toLowerCase();
  const provided =
    req.headers[headerName] ||
    req.headers["x-video-api-key"] ||
    (req.headers.authorization || "").replace(/^Bearer\s+/i, "");

  if (typeof provided !== "string" || provided.trim() !== configuredSecret) {
    return res.status(401).json({
      success: false,
      error: "Unauthorized. Invalid or missing API secret.",
    });
  }

  return next();
}

module.exports = {
  requireVideoAuth,
};
