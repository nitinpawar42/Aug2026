const express = require('express');
const multer = require('multer');
const db = require('../db/database');
const { adminRequired } = require('../middleware/auth');
const { registerUploadRoutes } = require('./upload');
const {
  attachMedia,
  attachMediaMany,
  normalizeMediaList,
  replaceProductMedia,
} = require('../services/productMedia');
const {
  importProductsFromCsv,
  createProductRecord,
  CSV_TEMPLATE,
} = require('../services/csvImport');

const router = express.Router();
registerUploadRoutes(router);

const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const name = String(file.originalname || '').toLowerCase();
    const ok =
      name.endsWith('.csv') ||
      file.mimetype.includes('csv') ||
      file.mimetype === 'text/plain' ||
      file.mimetype === 'application/vnd.ms-excel';
    if (!ok) return cb(new Error('Please upload a .csv file'));
    cb(null, true);
  },
});

function mapOrder(order) {
  return {
    ...order,
    shipping_address: JSON.parse(order.shipping_address_json),
    seller_name: order.seller_name || 'Swastik Handicrafts',
  };
}

function getAdminOrder(id) {
  return db
    .prepare(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
       FROM orders o
       JOIN users u ON u.id = o.user_id
       WHERE o.id = ?`
    )
    .get(id);
}

router.get('/stats', adminRequired, (_req, res) => {
  const products = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  const orders = db.prepare('SELECT COUNT(*) AS c FROM orders').get().c;
  const customers = db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role = 'customer'`).get().c;
  const revenue = db
    .prepare(`SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE payment_status = 'paid'`)
    .get().s;
  const categories = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
  const awaitingPayment = db
    .prepare(`SELECT COUNT(*) AS c FROM orders WHERE payment_status = 'pending'`)
    .get().c;
  const toShip = db
    .prepare(
      `SELECT COUNT(*) AS c FROM orders
       WHERE payment_status = 'paid' AND status IN ('confirmed', 'packed')`
    )
    .get().c;
  res.json({ products, orders, customers, revenue, categories, awaitingPayment, toShip });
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
    .map(mapOrder);
  res.json({ orders });
});

router.get('/orders/:id', adminRequired, (req, res) => {
  const order = getAdminOrder(Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order: { ...mapOrder(order), items } });
});

router.patch('/orders/:id/status', adminRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Order not found' });

  const { status } = req.body || {};
  const allowed = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${allowed.join(', ')}` });
  }

  const now = new Date().toISOString();
  const extras = {};
  if (status === 'packed' && !existing.packed_at) extras.packed_at = now;
  if (status === 'shipped' && !existing.shipped_at) extras.shipped_at = now;
  if (status === 'delivered' && !existing.delivered_at) extras.delivered_at = now;

  db.prepare(
    `UPDATE orders SET
      status = ?,
      packed_at = COALESCE(?, packed_at),
      shipped_at = COALESCE(?, shipped_at),
      delivered_at = COALESCE(?, delivered_at)
     WHERE id = ?`
  ).run(status, extras.packed_at || null, extras.shipped_at || null, extras.delivered_at || null, id);

  res.json({ order: mapOrder(getAdminOrder(id)) });
});

/** Seller confirms payment after Razorpay / offline reconciliation */
router.post('/orders/:id/confirm-payment', adminRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Order not found' });

  const now = new Date().toISOString();
  const paymentId = req.body?.razorpay_payment_id || existing.razorpay_payment_id || `pay_admin_${Date.now()}`;
  const nextStatus = existing.status === 'pending' ? 'confirmed' : existing.status;

  db.prepare(
    `UPDATE orders SET
      payment_status = 'paid',
      payment_confirmed_at = ?,
      razorpay_payment_id = ?,
      status = ?,
      payment_method = COALESCE(?, payment_method)
     WHERE id = ?`
  ).run(now, paymentId, nextStatus, req.body?.payment_method || null, id);

  res.json({ order: mapOrder(getAdminOrder(id)), message: 'Payment confirmed' });
});

/** Seller adds / updates shipment tracking (Amazon-style single seller fulfillment) */
router.put('/orders/:id/shipping', adminRequired, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Order not found' });

  const {
    tracking_number,
    tracking_url,
    shipping_courier,
    shipping_eta_days,
    shipping_notes,
    status,
  } = req.body || {};

  const now = new Date().toISOString();
  let nextStatus = status || existing.status;
  if (tracking_number && !['shipped', 'delivered', 'cancelled'].includes(nextStatus)) {
    nextStatus = 'shipped';
  }

  const shippedAt =
    nextStatus === 'shipped' && !existing.shipped_at ? now : existing.shipped_at;
  const deliveredAt =
    nextStatus === 'delivered' && !existing.delivered_at ? now : existing.delivered_at;
  const packedAt =
    (nextStatus === 'packed' || nextStatus === 'shipped' || nextStatus === 'delivered') &&
    !existing.packed_at
      ? now
      : existing.packed_at;

  db.prepare(
    `UPDATE orders SET
      tracking_number = ?,
      tracking_url = ?,
      shipping_courier = ?,
      shipping_eta_days = ?,
      shipping_notes = ?,
      status = ?,
      packed_at = ?,
      shipped_at = ?,
      delivered_at = ?,
      seller_name = 'Swastik Handicrafts'
     WHERE id = ?`
  ).run(
    tracking_number != null ? String(tracking_number).trim() : existing.tracking_number,
    tracking_url != null ? String(tracking_url).trim() : existing.tracking_url,
    shipping_courier != null ? String(shipping_courier).trim() : existing.shipping_courier,
    shipping_eta_days != null ? Number(shipping_eta_days) : existing.shipping_eta_days,
    shipping_notes != null ? String(shipping_notes).trim() : existing.shipping_notes,
    nextStatus,
    packedAt,
    shippedAt,
    deliveredAt,
    id
  );

  res.json({ order: mapOrder(getAdminOrder(id)), message: 'Shipping details saved' });
});

router.get('/products', adminRequired, (_req, res) => {
  const products = attachMediaMany(db.prepare('SELECT * FROM products ORDER BY id DESC').all());
  res.json({ products });
});

router.get('/products/csv-template', adminRequired, (_req, res) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="swastik-products-template.csv"');
  res.send(CSV_TEMPLATE);
});

router.post('/products/import-csv', adminRequired, (req, res) => {
  csvUpload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'CSV upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Choose a CSV file to import' });
    }

    try {
      const text = req.file.buffer.toString('utf8');
      const result = importProductsFromCsv(text);
      res.status(201).json({
        message: `Imported ${result.createdCount} product(s), ${result.errorCount} row error(s)`,
        ...result,
      });
    } catch (e) {
      res.status(400).json({ error: e.message || 'Could not import CSV' });
    }
  });
});

router.post('/products', adminRequired, (req, res) => {
  const {
    name,
    description,
    price,
    mrp,
    category,
    image_url,
    video_url,
    media,
    weight_grams,
    stock,
    rating,
    slug,
  } = req.body || {};

  let mediaList = media;
  if (!Array.isArray(mediaList) || mediaList.length === 0) {
    mediaList = [];
    if (image_url) mediaList.push({ type: 'image', url: image_url, is_primary: true });
    if (video_url) mediaList.push({ type: 'video', url: video_url, is_primary: false });
  }

  const result = createProductRecord({
    name,
    description,
    price,
    mrp,
    category,
    media: mediaList,
    weight_grams,
    stock,
    rating,
    slug,
  });

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }
  res.status(201).json({ product: result.product });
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
    image_url,
    video_url,
    media,
    weight_grams = existing.weight_grams,
    stock = existing.stock,
    rating = existing.rating,
  } = req.body || {};

  const normalized = normalizeMediaList(
    media,
    image_url !== undefined ? image_url : existing.image_url,
    video_url !== undefined ? video_url : existing.video_url
  );
  if (normalized.error) {
    return res.status(400).json({ error: normalized.error });
  }

  const primary = normalized.media.find((m) => m.type === 'image' && m.is_primary);
  const firstVideo = normalized.media.find((m) => m.type === 'video');

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE products SET
        name = ?, description = ?, price = ?, mrp = ?, category = ?,
        image_url = ?, video_url = ?, weight_grams = ?, stock = ?, rating = ?
       WHERE id = ?`
    ).run(
      name.trim(),
      description.trim(),
      Number(price),
      Number(mrp),
      category.trim(),
      primary?.url || '',
      firstVideo?.url || null,
      Number(weight_grams),
      Number(stock),
      Number(rating),
      id
    );
    replaceProductMedia(id, normalized.media);
    db.prepare('INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)').run(category.trim(), '');
  });

  tx();
  const product = attachMedia(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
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
