const bcrypt = require('bcryptjs');
const db = require('./database');

/** Categories aligned to product families on swastikhandicraftspune.com */
const SITE_CATEGORIES = [
  ['Swami Samarth', 'Swami Samarth murtis in multiple sizes'],
  ['Ganesh Idols', 'Pune Sharda Ganpati and Ganesh murtis'],
  ['Chhatrapati Shivaji Maharaj', 'Shivaji Maharaj fibre murtis & pratilipi'],
  ['Devi Murtis', 'Saraswati Mata, Aadimaya and goddess idols'],
  ['Saints & Maharaj', 'Shankar Maharaj, Markandeya Rishi, Balu Mama'],
  ['Aadiyogi', 'Aadiyogi fibre statues'],
  ['Balaji & Deities', 'Balaji and other deity murtis'],
  ['Festive Decor', 'Gudi Padwa, Saptapadi and festive items'],
  ['Car Dashboard', 'Dashboard idols like Vitthal Rukmini'],
];

const products = [
  {
    name: 'Pune Sharda Ganpati Idol 5 Inch',
    slug: 'pune-sharda-ganpati-5inch',
    description: 'Multicolour polyresin fiber Ganesh murti crafted in Pune. Ideal for home mandir, office desk, and festive gifting.',
    price: 1100,
    mrp: 1499,
    category: 'Ganesh Idols',
    image_url: '',
    video_url: '',
    weight_grams: 650,
    stock: 40,
    rating: 4.9,
  },
  {
    name: 'Swami Samarth 6.5 Inch',
    slug: 'swami-samarth-6-5inch',
    description: 'Devotional Swami Samarth murti in fine fiber finish. A serene presence for your puja room.',
    price: 1600,
    mrp: 2100,
    category: 'Swami Samarth',
    image_url: '',
    video_url: '',
    weight_grams: 800,
    stock: 25,
    rating: 4.8,
  },
  {
    name: 'Swami Samarth 9 Inch',
    slug: 'swami-samarth-9inch',
    description: 'Larger 9-inch Swami Samarth idol with detailed drapery and calm expression. Hand-finished in Pune.',
    price: 2800,
    mrp: 3499,
    category: 'Swami Samarth',
    image_url: '',
    video_url: '',
    weight_grams: 1400,
    stock: 18,
    rating: 4.9,
  },
  {
    name: 'Swami Samarth 5.2 Inch with Tree',
    slug: 'swami-samarth-tree-14inch',
    description: 'Swami Samarth (5.2 inch) with tree — total height about 14 inch. Signature Swastik Handicrafts piece.',
    price: 3100,
    mrp: 3799,
    category: 'Swami Samarth',
    image_url: '',
    video_url: '',
    weight_grams: 1600,
    stock: 12,
    rating: 4.9,
  },
  {
    name: 'Shri Swami Samarth 7 Inch',
    slug: 'swami-samarth-7inch',
    description: '7-inch Shri Swami Samarth murti with refined finish for mandir shelves.',
    price: 2100,
    mrp: 2699,
    category: 'Swami Samarth',
    image_url: '',
    video_url: '',
    weight_grams: 950,
    stock: 20,
    rating: 4.8,
  },
  {
    name: 'Chhatrapati Shivaji Maharaj 9 Inch Fiber',
    slug: 'shivaji-maharaj-9inch',
    description: 'Fiber murti of Chhatrapati Shivaji Maharaj — regal posture for home and office.',
    price: 1900,
    mrp: 2499,
    category: 'Chhatrapati Shivaji Maharaj',
    image_url: '',
    video_url: '',
    weight_grams: 1200,
    stock: 22,
    rating: 4.8,
  },
  {
    name: 'Chhatrapati Shivaji Maharaj 9 Inch Black',
    slug: 'shivaji-maharaj-9inch-black',
    description: 'Black fibre finish Chhatrapati Shivaji Maharaj murti — 9 inch.',
    price: 1900,
    mrp: 2499,
    category: 'Chhatrapati Shivaji Maharaj',
    image_url: '',
    video_url: '',
    weight_grams: 1200,
    stock: 15,
    rating: 4.7,
  },
  {
    name: 'Shivaji Maharaj Pratilipi 6 Inch',
    slug: 'shivaji-pratilipi-6inch',
    description: 'Compact 6-inch Shivaji Maharaj pratilipi — perfect for study tables and gifting.',
    price: 699,
    mrp: 999,
    category: 'Chhatrapati Shivaji Maharaj',
    image_url: '',
    video_url: '',
    weight_grams: 500,
    stock: 45,
    rating: 4.6,
  },
  {
    name: 'Shivaji Maharaj Golden Sinhasan 4 Inch',
    slug: 'shivaji-golden-sinhasan-4inch',
    description: 'Golden-finish Shivaji Maharaj on sinhasan. Decorative accent for dashboards and showcases.',
    price: 799,
    mrp: 1099,
    category: 'Chhatrapati Shivaji Maharaj',
    image_url: '',
    video_url: '',
    weight_grams: 420,
    stock: 35,
    rating: 4.7,
  },
  {
    name: 'Saraswati Mata 6 Inch Multicolor',
    slug: 'saraswati-mata-6inch',
    description: 'Multicolor Saraswati Mata murti with veena — auspicious for students and studios.',
    price: 1499,
    mrp: 1999,
    category: 'Devi Murtis',
    image_url: '',
    video_url: '',
    weight_grams: 700,
    stock: 30,
    rating: 4.8,
  },
  {
    name: 'Aadimaya 6 Inch Multicolor',
    slug: 'aadimaya-6inch',
    description: 'Vibrant Aadimaya murti with refined facial detailing for festive shrines.',
    price: 1100,
    mrp: 1499,
    category: 'Devi Murtis',
    image_url: '',
    video_url: '',
    weight_grams: 680,
    stock: 28,
    rating: 4.7,
  },
  {
    name: 'Markandeya Rishi',
    slug: 'markandeya-rishi',
    description: 'Markandeya Rishi idol for contemplative spaces. Smooth traditional finish.',
    price: 1100,
    mrp: 1400,
    category: 'Saints & Maharaj',
    image_url: '',
    video_url: '',
    weight_grams: 750,
    stock: 20,
    rating: 4.6,
  },
  {
    name: 'Shri Shankar Maharaj',
    slug: 'shri-shankar-maharaj',
    description: 'Beloved Shri Shankar Maharaj murti — compact and graceful for everyday devotion.',
    price: 400,
    mrp: 599,
    category: 'Saints & Maharaj',
    image_url: '',
    video_url: '',
    weight_grams: 350,
    stock: 50,
    rating: 4.5,
  },
  {
    name: 'Balu Mama',
    slug: 'balu-mama',
    description: 'Balu Mama murti from Swastik Handicrafts — warm, approachable craftsmanship.',
    price: 599,
    mrp: 799,
    category: 'Saints & Maharaj',
    image_url: '',
    video_url: '',
    weight_grams: 450,
    stock: 32,
    rating: 4.6,
  },
  {
    name: 'Aadiyogi 5 Inch Black Fiber',
    slug: 'aadiyogi-5inch-black',
    description: 'Matte black Aadiyogi statue — minimal and meditative for modern interiors.',
    price: 599,
    mrp: 899,
    category: 'Aadiyogi',
    image_url: '',
    video_url: '',
    weight_grams: 480,
    stock: 40,
    rating: 4.7,
  },
  {
    name: 'Aadiyogi 3 Inch Black Fiber',
    slug: 'aadiyogi-3inch-black',
    description: 'Pocket-size Aadiyogi in black fiber. Ideal for car dashboards and travel altars.',
    price: 299,
    mrp: 449,
    category: 'Aadiyogi',
    image_url: '',
    video_url: '',
    weight_grams: 220,
    stock: 60,
    rating: 4.5,
  },
  {
    name: 'Balaji Murti',
    slug: 'balaji-murti',
    description: 'Lord Balaji murti with traditional ornamentation. A blessing for prosperity.',
    price: 449,
    mrp: 699,
    category: 'Balaji & Deities',
    image_url: '',
    video_url: '',
    weight_grams: 400,
    stock: 38,
    rating: 4.6,
  },
  {
    name: 'Vithal Rukmini Car Dashboard',
    slug: 'vithal-rukmini-dashboard',
    description: 'Compact Vitthal-Rukmini pair for car dashboards. Lightweight fiber finish.',
    price: 199,
    mrp: 299,
    category: 'Car Dashboard',
    image_url: '',
    video_url: '',
    weight_grams: 150,
    stock: 80,
    rating: 4.4,
  },
  {
    name: 'Maharashtrian Miniature Gudi',
    slug: 'maharashtrian-miniature-gudi',
    description: 'Festive miniature Gudi for Gudi Padwa décor. Bright fabric canopy with bamboo stem.',
    price: 239,
    mrp: 299,
    category: 'Festive Decor',
    image_url: '',
    video_url: '',
    weight_grams: 180,
    stock: 70,
    rating: 4.5,
  },
  {
    name: 'Designer Fancy Saptapadi Multicolor',
    slug: 'fancy-saptapadi-multicolor',
    description: 'Multicolor designer Saptapadi set for wedding rituals and keepsake displays.',
    price: 399,
    mrp: 599,
    category: 'Festive Decor',
    image_url: '',
    video_url: '',
    weight_grams: 300,
    stock: 35,
    rating: 4.6,
  },
];

function ensureUser(email, name, password, role, phone) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    if (role === 'admin') {
      db.prepare(`UPDATE users SET role = 'admin', name = ? WHERE id = ?`).run(name, existing.id);
    }
    return;
  }
  const hash = bcrypt.hashSync(password, 10);
  db.prepare(
    `INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)`
  ).run(name, email, hash, phone, role);
  console.log(`Seeded ${role}: ${email} / ${password}`);
}

function syncCategories() {
  const insertCat = db.prepare('INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)');
  for (const [name, description] of SITE_CATEGORIES) insertCat.run(name, description);

  // Remove old non-site categories that have zero products
  const allowed = new Set(SITE_CATEGORIES.map(([n]) => n));
  const rows = db.prepare('SELECT id, name FROM categories').all();
  for (const row of rows) {
    if (allowed.has(row.name)) continue;
    const used = db.prepare('SELECT COUNT(*) AS c FROM products WHERE category = ?').get(row.name).c;
    if (used === 0) {
      db.prepare('DELETE FROM categories WHERE id = ?').run(row.id);
    }
  }
}

function seed() {
  const existing = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  const needsRefresh =
    existing === 0 ||
    db.prepare(`SELECT COUNT(*) AS c FROM products WHERE category IN ('Heritage Figures','Saints & Gurus','Devi Idols','Spiritual Decor','Deity Idols')`).get().c > 0;

  if (needsRefresh) {
    db.exec('DELETE FROM order_items');
    db.exec('DELETE FROM orders');
    db.exec('DELETE FROM products');
    db.exec('DELETE FROM categories');

    const insert = db.prepare(`
      INSERT INTO products (name, slug, description, price, mrp, category, image_url, video_url, weight_grams, stock, rating)
      VALUES (@name, @slug, @description, @price, @mrp, @category, @image_url, @video_url, @weight_grams, @stock, @rating)
    `);
    const tx = db.transaction((rows) => {
      for (const row of rows) insert.run(row);
    });
    tx(products);
    console.log(`Seeded ${products.length} products from Swastik Handicrafts catalog`);
  } else {
    console.log(`Products already seeded (${existing})`);
  }

  syncCategories();
  ensureUser('demo@swastikhandicrafts.in', 'Demo Devotee', 'demo1234', 'customer', '9876543210');
  ensureUser('demo@bharatbazaar.in', 'Demo Shopper', 'demo1234', 'customer', '9876543210');
  ensureUser('admin@swastikhandicrafts.in', 'Swastik Store Admin', 'admin1234', 'admin', '9999999999');
  ensureUser('admin@bharatbazaar.in', 'Store Admin', 'admin1234', 'admin', '9999999999');
}

seed();
module.exports = seed;
