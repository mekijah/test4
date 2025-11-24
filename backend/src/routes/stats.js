const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../data/items.json');

// In-memory cache
let statsCache = null;
let cacheTimestamp = null;
const CACHE_TTL = 30000; // 30 seconds

// Function to compute stats
async function computeStats() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const items = JSON.parse(raw);

    if (items.length === 0) {
      return { total: 0, averagePrice: 0, minPrice: 0, maxPrice: 0 };
    }

    const prices = items.map(item => item.price);
    const total = items.length;
    const averagePrice = prices.reduce((a, b) => a + b, 0) / total;
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);

    return { total, averagePrice, minPrice, maxPrice };
  } catch (err) {
    if (err.code === 'ENOENT') {
      return { total: 0, averagePrice: 0, minPrice: 0, maxPrice: 0 };
    }
    throw err;
  }
}

// Check if cache is still valid
function isCacheValid() {
  if (!statsCache || !cacheTimestamp) return false;
  return Date.now() - cacheTimestamp < CACHE_TTL;
}

// Invalidate cache (called when data changes)
function invalidateCache() {
  statsCache = null;
  cacheTimestamp = null;
}

// Watch file for changes and invalidate cache
const watcher = fs.watch(path.dirname(DATA_PATH), (eventType, filename) => {
  if (filename === 'items.json') {
    invalidateCache();
  }
});

// GET /api/stats - returns cached results
router.get('/', async (req, res, next) => {
  try {
    if (isCacheValid()) {
      return res.json({ ...statsCache, cached: true });
    }

    const stats = await computeStats();
    statsCache = stats;
    cacheTimestamp = Date.now();

    res.json({ ...stats, cached: false });
  } catch (err) {
    next(err);
  }
});

// Cleanup watcher on graceful shutdown
process.on('exit', () => {
  watcher.close();
});

module.exports = router;