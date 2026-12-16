const cheerioService = require("../services/cheerio.service");
const scrapeStorageService = require("../services/scrapeStorage.service");

/**
 * Handles POST /api/scrape/static (and POST /api/scrape) requests using Axios + Cheerio.
 */
async function scrapeStaticHandler(req, res, next) {
  try {
    const { url } = req.body || {};
    const data = await cheerioService.scrapeStatic(url);
    const id = data?.storage?.json_file
      ? data.storage.json_file.replace(/\.json$/i, "")
      : null;

    res.status(201).json({
      success: true,
      method: "cheerio",
      id,
      data,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/scrape requests to list stored scraped records.
 */
async function listScrapesHandler(req, res, next) {
  try {
    const { search, page, limit } = req.query;
    const result = await scrapeStorageService.listScrapes({
      search,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/scrape/:id requests to fetch a single scraped record.
 */
async function getScrapeHandler(req, res, next) {
  try {
    const result = await scrapeStorageService.getScrapeById(req.params.id);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles PUT/PATCH /api/scrape/:id requests to update a stored scraped record.
 */
async function updateScrapeHandler(req, res, next) {
  try {
    const result = await scrapeStorageService.updateScrapeById(
      req.params.id,
      req.body
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles DELETE /api/scrape/:id requests to remove a stored scraped record.
 */
async function deleteScrapeHandler(req, res, next) {
  try {
    const result = await scrapeStorageService.deleteScrapeById(req.params.id);

    res.status(200).json({
      success: true,
      message: "Scraped record deleted",
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  scrapeStaticHandler,
  listScrapesHandler,
  getScrapeHandler,
  updateScrapeHandler,
  deleteScrapeHandler,
};
