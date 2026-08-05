const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db/database');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role || 'customer',
  };
}

router.post('/register', (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)')
    .run(name.trim(), email.toLowerCase().trim(), hash, phone || null, 'customer');

  const user = {
    id: result.lastInsertRowid,
    name: name.trim(),
    email: email.toLowerCase().trim(),
    phone: phone || null,
    role: 'customer',
  };
  const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ user, token });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const user = publicUser(row);
  const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ user, token });
});

/** Soft probe used by login UI to reveal the admin shield */
router.post('/admin-probe', (req, res) => {
  const email = String(req.body?.email || '').toLowerCase().trim();
  const password = String(req.body?.password || '');
  if (!email || !password) {
    return res.json({ isAdmin: false });
  }
  const row = db.prepare('SELECT * FROM users WHERE email = ? AND role = ?').get(email, 'admin');
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.json({ isAdmin: false });
  }
  return res.json({ isAdmin: true, name: row.name });
});

router.get('/me', authRequired, (req, res) => {
  const row = db
    .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  if (!row) return res.status(404).json({ error: 'User not found' });
  res.json({ user: publicUser(row) });
});

router.put('/profile', authRequired, (req, res) => {
  const { name, phone } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });

  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(
    name.trim(),
    phone?.trim() || null,
    req.user.id
  );

  const row = db
    .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  const user = publicUser(row);
  const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ user, token });
});

router.get('/addresses', authRequired, (req, res) => {
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.user.id);
  res.json({ addresses });
});

router.post('/addresses', authRequired, (req, res) => {
  const { full_name, phone, line1, line2, city, state, pincode, is_default } = req.body || {};
  if (!full_name || !phone || !line1 || !city || !state || !pincode) {
    return res.status(400).json({ error: 'Complete address is required' });
  }
  if (is_default) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id);
  }
  const result = db
    .prepare(
      `INSERT INTO addresses
        (user_id, full_name, phone, line1, line2, city, state, pincode, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      full_name.trim(),
      phone.trim(),
      line1.trim(),
      line2?.trim() || null,
      city.trim(),
      state.trim(),
      pincode.trim(),
      is_default ? 1 : 0
    );
  const address = db.prepare('SELECT * FROM addresses WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ address });
});

module.exports = router;
