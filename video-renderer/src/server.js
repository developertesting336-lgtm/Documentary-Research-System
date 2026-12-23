const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const config = require("./config/env");
const logger = require("./utils/logger");
const { healthHandler } = require("./controllers/video.controller");
const videoRoutes = require("./routes/video.routes");
const { bootWorker } = require("./workers/render.worker");

const app = express();
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: config.FRONTEND_URL === "*" ? "*" : [config.FRONTEND_URL, "http://localhost:5173"],
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    req.path.includes("/progress") ||
    req.path.includes("/preview") ||
    req.path.includes("/download") ||
    req.path.includes("/thumbnail"),
});
app.use(limiter);

app.get("/health", healthHandler);
app.use("/api/video", videoRoutes);

app.use((err, _req, res, _next) => {
  logger.error("Unhandled API error", { error: err.message });
  res.status(err.status || 500).json({
    success: false,
    error: err.message || "Internal Server Error",
  });
});

if (require.main === module) {
  app.listen(config.PORT, async () => {
    logger.info(`Framewrite video-renderer listening on http://localhost:${config.PORT}`);
    await bootWorker();
  });
}

module.exports = app;
