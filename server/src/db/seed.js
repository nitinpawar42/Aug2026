const bcrypt = require('bcryptjs');
const db = require('./database');

// Curated Swastik Handicrafts–style catalog (inspired by swastikhandicraftspune.com)
const products = [
  {
    name: 'Pune Sharda Ganpati Idol 5 Inch',
    slug: 'pune-sharda-ganpati-5inch',
    description: 'Multicolour polyresin fiber Ganesh murti crafted in Pune. Ideal for home mandir, office desk, and festive gifting.',
    price: 1100,
    mrp: 1499,
    category: 'Ganesh Idols',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Pune%20Sharda&font=playfair-display',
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
    category: 'Saints & Gurus',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Swami%20Samarth&font=playfair-display',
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
    category: 'Saints & Gurus',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Swami%20Samarth&font=playfair-display',
    weight_grams: 1400,
    stock: 18,
    rating: 4.9,
  },
  {
    name: 'Chhatrapati Shivaji Maharaj 9 Inch',
    slug: 'shivaji-maharaj-9inch',
    description: 'Fiber murti of Chhatrapati Shivaji Maharaj — regal posture, museum-inspired detailing for home and office.',
    price: 1900,
    mrp: 2499,
    category: 'Heritage Figures',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Chhatrapati%20Shivaji&font=playfair-display',
    weight_grams: 1200,
    stock: 22,
    rating: 4.8,
  },
  {
    name: 'Shivaji Maharaj Pratilipi 6 Inch',
    slug: 'shivaji-pratilipi-6inch',
    description: 'Compact 6-inch Shivaji Maharaj pratilipi — perfect for study tables and gifting on Maharashtra Day.',
    price: 699,
    mrp: 999,
    category: 'Heritage Figures',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Shivaji%20Maharaj&font=playfair-display',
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
    category: 'Heritage Figures',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Shivaji%20Maharaj&font=playfair-display',
    weight_grams: 420,
    stock: 35,
    rating: 4.7,
  },
  {
    name: 'Saraswati Mata 6 Inch Multicolor',
    slug: 'saraswati-mata-6inch',
    description: 'Multicolor Saraswati Mata murti with veena — auspicious for students, studios, and learning spaces.',
    price: 1499,
    mrp: 1999,
    category: 'Devi Idols',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Saraswati%20Mata&font=playfair-display',
    weight_grams: 700,
    stock: 30,
    rating: 4.8,
  },
  {
    name: 'Aadimaya 6 Inch Multicolor',
    slug: 'aadimaya-6inch',
    description: 'Vibrant Aadimaya murti with refined facial detailing. Crafted for festive shrines and daily worship.',
    price: 1100,
    mrp: 1499,
    category: 'Devi Idols',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Aadimaya%206&font=playfair-display',
    weight_grams: 680,
    stock: 28,
    rating: 4.7,
  },
  {
    name: 'Markandeya Rishi',
    slug: 'markandeya-rishi',
    description: 'Markandeya Rishi idol for contemplative spaces. Smooth finish with traditional iconography.',
    price: 1100,
    mrp: 1400,
    category: 'Saints & Gurus',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Markandeya%20Rishi&font=playfair-display',
    weight_grams: 750,
    stock: 20,
    rating: 4.6,
  },
  {
    name: 'Shri Shankar Maharaj',
    slug: 'shri-shankar-maharaj',
    description: 'Beloved Shri Shankar Maharaj murti — compact, graceful, and made for everyday devotion.',
    price: 400,
    mrp: 599,
    category: 'Saints & Gurus',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Shri%20Shankar&font=playfair-display',
    weight_grams: 350,
    stock: 50,
    rating: 4.5,
  },
  {
    name: 'Aadiyogi 5 Inch Black Fiber',
    slug: 'aadiyogi-5inch-black',
    description: 'Matte black Aadiyogi statue — minimal, meditative, and elegant for modern interiors.',
    price: 599,
    mrp: 899,
    category: 'Spiritual Decor',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Aadiyogi%205&font=playfair-display',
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
    category: 'Spiritual Decor',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Aadiyogi%203&font=playfair-display',
    weight_grams: 220,
    stock: 60,
    rating: 4.5,
  },
  {
    name: 'Balaji Murti',
    slug: 'balaji-murti',
    description: 'Lord Balaji murti with traditional ornamentation. A blessing for prosperity and protection.',
    price: 449,
    mrp: 699,
    category: 'Deity Idols',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Balaji%20Murti&font=playfair-display',
    weight_grams: 400,
    stock: 38,
    rating: 4.6,
  },
  {
    name: 'Vithal Rukmini Car Dashboard',
    slug: 'vithal-rukmini-dashboard',
    description: 'Compact Vitthal-Rukmini pair for car dashboards. Lightweight fiber with vibrant finish.',
    price: 199,
    mrp: 299,
    category: 'Spiritual Decor',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Vithal%20Rukmini&font=playfair-display',
    weight_grams: 150,
    stock: 80,
    rating: 4.4,
  },
  {
    name: 'Maharashtrian Miniature Gudi',
    slug: 'maharashtrian-miniature-gudi',
    description: 'Festive miniature Gudi for Gudi Padwa décor. Bright fabric canopy with traditional bamboo stem.',
    price: 239,
    mrp: 299,
    category: 'Festive Decor',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Maharashtrian%20Miniature&font=playfair-display',
    weight_grams: 180,
    stock: 70,
    rating: 4.5,
  },
  {
    name: 'Designer Fancy Saptapadi Set',
    slug: 'fancy-saptapadi-multicolor',
    description: 'Multicolor designer Saptapadi set for wedding rituals and keepsake displays.',
    price: 399,
    mrp: 599,
    category: 'Festive Decor',
    image_url: 'https://placehold.co/720x900/4A0E14/C9A227/png?text=Designer%20Fancy&font=playfair-display',
    weight_grams: 300,
    stock: 35,
    rating: 4.6,
  },
];

const categories = [
  ['Ganesh Idols', 'Ganpati murtis for home and festival'],
  ['Saints & Gurus', 'Swami Samarth, Shankar Maharaj and more'],
  ['Heritage Figures', 'Chhatrapati Shivaji Maharaj collection'],
  ['Devi Idols', 'Saraswati, Aadimaya and goddess forms'],
  ['Deity Idols', 'Balaji and other deity murtis'],
  ['Spiritual Decor', 'Aadiyogi, dashboard idols and calm accents'],
  ['Festive Decor', 'Gudi Padwa and wedding ritual décor'],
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

function seed() {
  const existing = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  const hasOldBrand = db
    .prepare(`SELECT COUNT(*) AS c FROM products WHERE name LIKE '%Kurta%' OR name LIKE '%Earbuds%' OR name LIKE '%Tea%'`)
    .get().c;

  if (existing === 0 || hasOldBrand > 0) {
    db.exec('DELETE FROM order_items');
    db.exec('DELETE FROM orders');
    db.exec('DELETE FROM products');
    db.exec('DELETE FROM categories');

    const insert = db.prepare(`
      INSERT INTO products (name, slug, description, price, mrp, category, image_url, weight_grams, stock, rating)
      VALUES (@name, @slug, @description, @price, @mrp, @category, @image_url, @weight_grams, @stock, @rating)
    `);
    const tx = db.transaction((rows) => {
      for (const row of rows) insert.run(row);
    });
    tx(products);

    const insertCat = db.prepare('INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)');
    for (const [name, description] of categories) insertCat.run(name, description);
    console.log(`Seeded ${products.length} Swastik Handicrafts products + categories`);
  } else {
    console.log(`Products already seeded (${existing})`);
    const catCount = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
    if (catCount === 0) {
      const insertCat = db.prepare('INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)');
      for (const [name, description] of categories) insertCat.run(name, description);
    }
  }

  ensureUser('demo@swastikhandicrafts.in', 'Demo Devotee', 'demo1234', 'customer', '9876543210');
  ensureUser('demo@bharatbazaar.in', 'Demo Shopper', 'demo1234', 'customer', '9876543210');
  ensureUser('admin@swastikhandicrafts.in', 'Swastik Store Admin', 'admin1234', 'admin', '9999999999');
  ensureUser('admin@bharatbazaar.in', 'Store Admin', 'admin1234', 'admin', '9999999999');
}

seed();
module.exports = seed;
