const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'bharatbazaar.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'customer',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL,
    price REAL NOT NULL,
    mrp REAL NOT NULL,
    category TEXT NOT NULL,
    image_url TEXT DEFAULT '',
    video_url TEXT,
    weight_grams INTEGER NOT NULL DEFAULT 500,
    stock INTEGER NOT NULL DEFAULT 50,
    rating REAL DEFAULT 4.5,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS addresses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    line1 TEXT NOT NULL,
    line2 TEXT,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pincode TEXT NOT NULL,
    is_default INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    subtotal REAL NOT NULL,
    shipping_fee REAL NOT NULL,
    tax REAL NOT NULL,
    total REAL NOT NULL,
    shipping_courier TEXT,
    shipping_eta_days INTEGER,
    shipping_address_json TEXT NOT NULL,
    razorpay_order_id TEXT,
    razorpay_payment_id TEXT,
    razorpay_signature TEXT,
    payment_status TEXT DEFAULT 'pending',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    unit_price REAL NOT NULL,
    quantity INTEGER NOT NULL,
    weight_grams INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS product_media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('image', 'video')),
    url TEXT NOT NULL,
    is_primary INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  );
`);

function ensureColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  if (!cols.includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn('users', 'role', `TEXT NOT NULL DEFAULT 'customer'`);
ensureColumn('products', 'video_url', 'TEXT');
ensureColumn('products', 'image_url', `TEXT DEFAULT ''`);

// Amazon-style fulfillment fields (single seller = store admin)
ensureColumn('orders', 'tracking_number', 'TEXT');
ensureColumn('orders', 'tracking_url', 'TEXT');
ensureColumn('orders', 'shipping_notes', 'TEXT');
ensureColumn('orders', 'shipped_at', 'TEXT');
ensureColumn('orders', 'delivered_at', 'TEXT');
ensureColumn('orders', 'packed_at', 'TEXT');
ensureColumn('orders', 'payment_confirmed_at', 'TEXT');
ensureColumn('orders', 'payment_method', `TEXT DEFAULT 'razorpay'`);
ensureColumn('orders', 'seller_name', `TEXT DEFAULT 'Swastik Handicrafts'`);

/** Migrate legacy single image/video columns into product_media once */
function migrateLegacyMedia() {
  const products = db.prepare('SELECT id, image_url, video_url FROM products').all();
  const countFor = db.prepare('SELECT COUNT(*) AS c FROM product_media WHERE product_id = ?');
  const insert = db.prepare(
    `INSERT INTO product_media (product_id, type, url, is_primary, sort_order) VALUES (?, ?, ?, ?, ?)`
  );

  const tx = db.transaction(() => {
    for (const p of products) {
      if (countFor.get(p.id).c > 0) continue;
      let order = 0;
      if (p.image_url) {
        insert.run(p.id, 'image', p.image_url, 1, order++);
      }
      if (p.video_url) {
        insert.run(p.id, 'video', p.video_url, 0, order++);
      }
    }
  });
  tx();
}

migrateLegacyMedia();

module.exports = db;
