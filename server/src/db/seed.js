const bcrypt = require('bcryptjs');
const db = require('./database');

const products = [
  {
    name: 'Handloom Cotton Kurta',
    slug: 'handloom-cotton-kurta',
    description: 'Breathable handloom cotton kurta stitched in Jaipur. Soft wash finish, perfect for everyday wear across Indian summers.',
    price: 1299,
    mrp: 1999,
    category: 'Fashion',
    image_url: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800&q=80',
    weight_grams: 400,
    stock: 80,
    rating: 4.6,
  },
  {
    name: 'Kashmiri Walnut Dry Fruit Box',
    slug: 'kashmiri-walnut-box',
    description: 'Premium Kashmiri walnuts packed in a gift-ready tin. Sourced from orchards near Srinagar.',
    price: 899,
    mrp: 1199,
    category: 'Gourmet',
    image_url: 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=800&q=80',
    weight_grams: 750,
    stock: 120,
    rating: 4.8,
  },
  {
    name: 'Copper Water Bottle 1L',
    slug: 'copper-water-bottle',
    description: 'Ayurvedic copper bottle with leak-proof lid. Hand-beaten finish from Moradabad artisans.',
    price: 749,
    mrp: 999,
    category: 'Home',
    image_url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800&q=80',
    weight_grams: 450,
    stock: 200,
    rating: 4.5,
  },
  {
    name: 'Assam Orthodox Tea 500g',
    slug: 'assam-orthodox-tea',
    description: 'Single-estate Assam orthodox leaf tea with malty notes. Ideal for morning chai rituals.',
    price: 449,
    mrp: 599,
    category: 'Gourmet',
    image_url: 'https://images.unsplash.com/photo-1564890369473-f1a4da0d0c92?w=800&q=80',
    weight_grams: 550,
    stock: 150,
    rating: 4.7,
  },
  {
    name: 'Banarasi Silk Stole',
    slug: 'banarasi-silk-stole',
    description: 'Lightweight Banarasi silk stole with zari border. Elevates both ethnic and western outfits.',
    price: 2499,
    mrp: 3999,
    category: 'Fashion',
    image_url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
    weight_grams: 200,
    stock: 40,
    rating: 4.9,
  },
  {
    name: 'Terracotta Planter Set',
    slug: 'terracotta-planter-set',
    description: 'Set of 3 handcrafted terracotta planters from Khurja. Drainage holes included.',
    price: 999,
    mrp: 1499,
    category: 'Home',
    image_url: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800&q=80',
    weight_grams: 2200,
    stock: 60,
    rating: 4.4,
  },
  {
    name: 'Wireless Earbuds Pro',
    slug: 'wireless-earbuds-pro',
    description: 'Bluetooth 5.3 earbuds with 36-hour battery and ENC mic. Built for Indian commute noise.',
    price: 1999,
    mrp: 3999,
    category: 'Electronics',
    image_url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80',
    weight_grams: 180,
    stock: 90,
    rating: 4.3,
  },
  {
    name: 'Stainless Steel Tiffin',
    slug: 'stainless-steel-tiffin',
    description: '3-tier leak-resistant steel tiffin with insulated bag. Office and school ready.',
    price: 649,
    mrp: 899,
    category: 'Home',
    image_url: 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=800&q=80',
    weight_grams: 800,
    stock: 110,
    rating: 4.6,
  },
  {
    name: 'Organic Turmeric Powder 250g',
    slug: 'organic-turmeric',
    description: 'Farm-direct Lakadong turmeric with high curcumin. Stone-ground and lab tested.',
    price: 299,
    mrp: 399,
    category: 'Gourmet',
    image_url: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=800&q=80',
    weight_grams: 280,
    stock: 200,
    rating: 4.8,
  },
  {
    name: 'Yoga Mat Dual Colour',
    slug: 'yoga-mat-dual',
    description: '6mm TPE yoga mat with alignment markers. Sweat-resistant for hot yoga sessions.',
    price: 1199,
    mrp: 1799,
    category: 'Lifestyle',
    image_url: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800&q=80',
    weight_grams: 1200,
    stock: 70,
    rating: 4.5,
  },
  {
    name: 'Madhubani Wall Art',
    slug: 'madhubani-wall-art',
    description: 'Authentic Madhubani painting on handmade paper, framed. Direct from Mithila artists.',
    price: 1799,
    mrp: 2499,
    category: 'Home',
    image_url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=800&q=80',
    weight_grams: 900,
    stock: 25,
    rating: 4.9,
  },
  {
    name: 'Smart LED Desk Lamp',
    slug: 'smart-led-desk-lamp',
    description: 'Touch-dimmable LED lamp with USB charging port. Eye-care modes for late study nights.',
    price: 1499,
    mrp: 2299,
    category: 'Electronics',
    image_url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80',
    weight_grams: 650,
    stock: 55,
    rating: 4.4,
  },
];

function seed() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO products (name, slug, description, price, mrp, category, image_url, weight_grams, stock, rating)
      VALUES (@name, @slug, @description, @price, @mrp, @category, @image_url, @weight_grams, @stock, @rating)
    `);
    const tx = db.transaction((rows) => {
      for (const row of rows) insert.run(row);
    });
    tx(products);
    console.log(`Seeded ${products.length} products`);
  } else {
    console.log(`Products already seeded (${count})`);
  }

  const demo = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@bharatbazaar.in');
  if (!demo) {
    const hash = bcrypt.hashSync('demo1234', 10);
    db.prepare(
      `INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, 'customer')`
    ).run('Demo Shopper', 'demo@bharatbazaar.in', hash, '9876543210');
    console.log('Seeded demo user: demo@bharatbazaar.in / demo1234');
  }

  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@bharatbazaar.in');
  if (!admin) {
    const hash = bcrypt.hashSync('admin1234', 10);
    db.prepare(
      `INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, 'admin')`
    ).run('Store Admin', 'admin@bharatbazaar.in', hash, '9999999999');
    console.log('Seeded admin user: admin@bharatbazaar.in / admin1234');
  } else {
    db.prepare(`UPDATE users SET role = 'admin' WHERE email = ?`).run('admin@bharatbazaar.in');
  }

  const catCount = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
  if (catCount === 0) {
    const cats = [
      ['Fashion', 'Apparel and accessories'],
      ['Gourmet', 'Food and beverages'],
      ['Home', 'Home and living'],
      ['Electronics', 'Gadgets and devices'],
      ['Lifestyle', 'Wellness and lifestyle'],
    ];
    const insertCat = db.prepare('INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)');
    for (const [name, description] of cats) insertCat.run(name, description);

    // Sync any product categories not yet listed
    const productCats = db.prepare('SELECT DISTINCT category FROM products').all();
    for (const row of productCats) {
      insertCat.run(row.category, '');
    }
    console.log('Seeded categories');
  }
}

seed();
module.exports = seed;
