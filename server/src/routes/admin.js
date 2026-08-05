const express = require('express');
const db = require('../db/database');
const { adminRequired } = require('../middleware/auth');

const router = express.Router();

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

function uniqueSlug(base) {
  let slug = slugify(base) || `product-${Date.now()}`;
  let n = 0;
  while (db.prepare('SELECT id FROM products WHERE slug = ?').get(slug)) {
    n += 1;
    slug = `${slugify(base)}-${n}`;
  }
  return slug;
}

router.get('/stats', adminRequired, (_req, res) => {
  const products = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  const orders = db.prepare('SELECT COUNT(*) AS c FROM orders').get().c;
  const customers = db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role = 'customer'`).get().c;
  const revenue = db
    .prepare(`SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE payment_status = 'paid'`)
    .get().s;
  const categories = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
  res.json({ products, orders, customers, revenue, categories });
});

router.get('/orders', adminRequired, (_req, res) => {
  const orders = db
    .prepare(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ORDER BY o.id DESC`
    )
    .all()
    .map((o) => ({
      ...o,
      shipping_address: JSON.parse(o.shipping_address_json),
    }));
  res.json({ orders });
});

router.get('/orders/:id', adminRequired, (req, res) => {
  const order = db
    .prepare(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o
       JOIN users u ON u.id = o.user_id
       WHERE o.id = ?`
    )
    .get(Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({
    order: {
      ...order,
      shipping_address: JSON.parse(order.shipping_address_json),
      items,
    },
  });
});

router.patch('/orders/:id/status', adminRequired, (req, res) => {
  const { status } = req.body || {};
  const allowed = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${allowed.join(', ')}` });
  }
  const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'Order not found' });
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.params.id));
  res.json({ order: { ...order, shipping_address: JSON.parse(order.shipping_address_json) } });
});

router.get('/products', adminRequired, (_req, res) => {
  const products = db.prepare('SELECT * FROM products ORDER BY id DESC').all();
  res.json({ products });
});

router.post('/products', adminRequired, (req, res) => {
  const {
    name,
    description,
    price,
    mrp,
    category,
    image_url,
    weight_grams,
    stock,
    rating,
    slug,
  } = req.body || {};

  if (!name || !description || price == null || !category || !image_url) {
    return res.status(400).json({ error: 'Name, description, price, category and image_url are required' });
  }

  const finalSlug = slug ? uniqueSlug(slug) : uniqueSlug(name);
  const finalMrp = Number(mrp) || Number(price);
  const result = db
    .prepare(
      `INSERT INTO products
        (name, slug, description, price, mrp, category, image_url, weight_grams, stock, rating)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name.trim(),
      finalSlug,
      description.trim(),
      Number(price),
      finalMrp,
      category.trim(),
      image_url.trim(),
      Number(weight_grams) || 500,
      Number(stock) || 0,
      Number(rating) || 4.5
    );

  // Ensure category exists in categories table
  db.prepare('INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)').run(category.trim(), '');

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ product });
});

router.put('/products/:id', adminRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });

  const {
    name = existing.name,
    description = existing.description,
    price = existing.price,
    mrp = existing.mrp,
    category = existing.category,
    image_url = existing.image_url,
    weight_grams = existing.weight_grams,
    stock = existing.stock,
    rating = existing.rating,
  } = req.body || {};

  db.prepare(
    `UPDATE products SET
      name = ?, description = ?, price = ?, mrp = ?, category = ?,
      image_url = ?, weight_grams = ?, stock = ?, rating = ?
     WHERE id = ?`
  ).run(
    name.trim(),
    description.trim(),
    Number(price),
    Number(mrp),
    category.trim(),
    image_url.trim(),
    Number(weight_grams),
    Number(stock),
    Number(rating),
    id
  );

  db.prepare('INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)').run(category.trim(), '');

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json({ product });
});

router.delete('/products/:id', adminRequired, (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Product not found' });
  res.json({ success: true });
});

router.get('/categories', adminRequired, (_req, res) => {
  const categories = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM products p WHERE p.category = c.name) AS product_count
       FROM categories c
       ORDER BY c.name`
    )
    .all();
  res.json({ categories });
});

router.post('/categories', adminRequired, (req, res) => {
  const { name, description } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ error: 'Category name is required' });
  try {
    const result = db
      .prepare('INSERT INTO categories (name, description) VALUES (?, ?)')
      .run(name.trim(), (description || '').trim());
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ category });
  } catch {
    res.status(409).json({ error: 'Category already exists' });
  }
});

router.put('/categories/:id', adminRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Category not found' });

  const name = (req.body?.name || existing.name).trim();
  const description = (req.body?.description ?? existing.description ?? '').trim();

  try {
    db.prepare('UPDATE categories SET name = ?, description = ? WHERE id = ?').run(name, description, id);
    if (name !== existing.name) {
      db.prepare('UPDATE products SET category = ? WHERE category = ?').run(name, existing.name);
    }
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    res.json({ category });
  } catch {
    res.status(409).json({ error: 'Category name already exists' });
  }
});

router.delete('/categories/:id', adminRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Category not found' });
  const used = db.prepare('SELECT COUNT(*) AS c FROM products WHERE category = ?').get(existing.name).c;
  if (used > 0) {
    return res.status(400).json({ error: `Cannot delete: ${used} product(s) use this category` });
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ success: true });
});

module.exports = router;
