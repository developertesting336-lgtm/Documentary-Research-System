const express = require("express");
const {
  scrapeStaticHandler,
  listScrapesHandler,
  getScrapeHandler,
  updateScrapeHandler,
  deleteScrapeHandler,
} = require("../controllers/scraping.controller");

const router = express.Router();

// Create (scrape & store)
router.post("/", scrapeStaticHandler);
router.post("/static", scrapeStaticHandler);

// Read (list & single)
router.get("/", listScrapesHandler);
router.get("/:id", getScrapeHandler);

// Update
router.put("/:id", updateScrapeHandler);
router.patch("/:id", updateScrapeHandler);

// Delete
router.delete("/:id", deleteScrapeHandler);

module.exports = router;
