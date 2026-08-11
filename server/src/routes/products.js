const express = require('express');
const db = require('../db/database');
const { attachMedia, attachMediaMany } = require('../services/productMedia');

const router = express.Router();

router.get('/', (req, res) => {
  const { category, q, sort } = req.query;
  let sql = 'SELECT * FROM products WHERE stock > 0';
  const params = [];

  if (category && category !== 'All') {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (q) {
    sql += ' AND (name LIKE ? OR description LIKE ? OR category LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like, like);
  }

  if (sort === 'price_asc') sql += ' ORDER BY price ASC';
  else if (sort === 'price_desc') sql += ' ORDER BY price DESC';
  else if (sort === 'rating') sql += ' ORDER BY rating DESC';
  else sql += ' ORDER BY id DESC';

  const products = attachMediaMany(db.prepare(sql).all(...params));
  res.json({ products });
});

router.get('/categories', (_req, res) => {
  const rows = db.prepare('SELECT DISTINCT category FROM products ORDER BY category').all();
  res.json({ categories: rows.map((r) => r.category) });
});

router.get('/:idOrSlug', (req, res) => {
  const key = req.params.idOrSlug;
  const product = /^\d+$/.test(key)
    ? db.prepare('SELECT * FROM products WHERE id = ?').get(Number(key))
    : db.prepare('SELECT * FROM products WHERE slug = ?').get(key);

  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({ product: attachMedia(product) });
});

module.exports = router;
