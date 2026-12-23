require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const scrapingRoutes = require("./routes/scraping.routes");
const videoRoutes = require("./routes/video.routes");

const app = express();
app.set("trust proxy", 1);
const PORT = Number(process.env.PORT) || 5000;

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
  })
);
app.use(express.json({ limit: "2mb" }));

const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    req.path.startsWith("/api/video/render/") ||
    req.path.startsWith("/api/video/output/"),
});
app.use(limiter);

app.get("/", (_req, res) => {
  res.status(200).json({
    ok: true,
    service: "documentary-research-system-backend",
    endpoints: {
      health: "GET /health",
      scrapeStatic: "POST /api/scrape/static",
      createScrape: "POST /api/scrape",
      listScrapes: "GET /api/scrape",
      getScrape: "GET /api/scrape/:id",
      updateScrape: "PATCH /api/scrape/:id",
      deleteScrape: "DELETE /api/scrape/:id",
      generateVideo: "POST /api/video/generate",
      videoStatus: "GET /api/video/status?operationName=...",
    },
  });
});

app.get("/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    status: "healthy",
    service: "documentary-research-system-backend",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/scrape", scrapingRoutes);
app.use("/api/video", videoRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({
    ok: false,
    error: err.message || "Internal Server Error",
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
