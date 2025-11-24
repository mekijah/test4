const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../data/items.json');

// Validation schema for item creation
function validateItem(item) {
  const errors = [];
  if (!item.name || typeof item.name !== 'string') errors.push('name is required and must be a string');
  if (typeof item.price !== 'number' || item.price < 0) errors.push('price must be a non-negative number');
  if (!item.category || typeof item.category !== 'string') errors.push('category is required and must be a string');
  return errors;
}

// Async utility to read data
async function readData() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

// Async utility to write data
async function writeData(data) {
  await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// GET /api/items - with pagination and search
router.get('/', async (req, res, next) => {
  try {
    const data = await readData();
    const { q, limit = 10, offset = 0 } = req.query;
    
    let results = data;

    // Server-side search
    if (q) {
      const query = q.toLowerCase();
      results = results.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    }

    const total = results.length;
    const offsetNum = Math.max(0, parseInt(offset) || 0);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 10)); // Cap at 100

    const paginated = results.slice(offsetNum, offsetNum + limitNum);

    res.json({
      data: paginated,
      pagination: {
        total,
        offset: offsetNum,
        limit: limitNum,
        hasNext: offsetNum + limitNum < total
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/:id
router.get('/:id', async (req, res, next) => {
  try {
    const data = await readData();
    const item = data.find(i => i.id === parseInt(req.params.id));
    
    if (!item) {
      const err = new Error('Item not found');
      err.status = 404;
      throw err;
    }
    
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// POST /api/items
router.post('/', async (req, res, next) => {
  try {
    // Validate payload
    const validationErrors = validateItem(req.body);
    if (validationErrors.length > 0) {
      const err = new Error(validationErrors.join('; '));
      err.status = 400;
      throw err;
    }

    const data = await readData();
    const item = {
      ...req.body,
      id: Date.now()
    };
    
    data.push(item);
    await writeData(data);
    
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

module.exports = router;