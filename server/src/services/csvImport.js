const db = require('../db/database');
const { normalizeMediaList, replaceProductMedia, attachMedia } = require('./productMedia');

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

/** Minimal CSV parser supporting quotes and commas */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  const pushCell = () => {
    row.push(cell);
    cell = '';
  };
  const pushRow = () => {
    // skip completely empty lines
    if (row.some((c) => String(c).trim() !== '')) rows.push(row);
    row = [];
  };

  const input = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      pushCell();
    } else if (ch === '\n') {
      pushCell();
      pushRow();
    } else if (ch === '\r') {
      /* ignore */
    } else {
      cell += ch;
    }
  }
  pushCell();
  pushRow();
  return rows;
}

function rowsToObjects(rows) {
  if (!rows.length) return [];
  const headers = rows[0].map((h) => String(h || '').trim().toLowerCase());
  return rows.slice(1).map((cols, index) => {
    const obj = { __row: index + 2 };
    headers.forEach((header, i) => {
      if (!header) return;
      obj[header] = cols[i] != null ? String(cols[i]).trim() : '';
    });
    return obj;
  });
}

function splitUrls(value) {
  if (!value) return [];
  return String(value)
    .split(/[|;,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildMediaFromRow(row) {
  const imageUrls = [
    ...splitUrls(row.image_urls || row.images || ''),
    ...(row.image_url ? [row.image_url] : []),
  ];
  const videoUrls = [
    ...splitUrls(row.video_urls || row.videos || ''),
    ...(row.video_url ? [row.video_url] : []),
  ];
  const primary = (row.primary_image_url || row.primary_image || '').trim();

  const uniqueImages = [...new Set(imageUrls)];
  const uniqueVideos = [...new Set(videoUrls)];

  const media = [
    ...uniqueImages.map((url, index) => ({
      type: 'image',
      url,
      is_primary: primary ? url === primary : index === 0,
      sort_order: index,
    })),
    ...uniqueVideos.map((url, index) => ({
      type: 'video',
      url,
      is_primary: false,
      sort_order: uniqueImages.length + index,
    })),
  ];

  if (primary && uniqueImages.includes(primary)) {
    media.forEach((m) => {
      if (m.type === 'image') m.is_primary = m.url === primary;
    });
  }

  return media;
}

function createProductRecord(payload) {
  const {
    name,
    description,
    price,
    mrp,
    category,
    media,
    weight_grams,
    stock,
    rating,
    slug,
  } = payload;

  if (!name || !description || price == null || !category) {
    return { error: 'Name, description, price and category are required' };
  }

  const normalized = normalizeMediaList(media);
  if (normalized.error) return { error: normalized.error };

  const finalSlug = slug ? uniqueSlug(slug) : uniqueSlug(name);
  const finalMrp = Number(mrp) || Number(price);
  const primary = normalized.media.find((m) => m.type === 'image' && m.is_primary);
  const firstVideo = normalized.media.find((m) => m.type === 'video');

  const result = db
    .prepare(
      `INSERT INTO products
        (name, slug, description, price, mrp, category, image_url, video_url, weight_grams, stock, rating)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(name).trim(),
      finalSlug,
      String(description).trim(),
      Number(price),
      finalMrp,
      String(category).trim(),
      primary?.url || '',
      firstVideo?.url || null,
      Number(weight_grams) || 500,
      Number(stock) || 0,
      Number(rating) || 4.5
    );

  const productId = result.lastInsertRowid;
  replaceProductMedia(productId, normalized.media);
  db.prepare('INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)').run(String(category).trim(), '');

  return {
    product: attachMedia(db.prepare('SELECT * FROM products WHERE id = ?').get(productId)),
  };
}

function importProductsFromCsv(csvText) {
  const rows = rowsToObjects(parseCsv(csvText));
  if (!rows.length) {
    return { created: [], errors: [{ row: 0, error: 'CSV has no data rows' }], createdCount: 0, errorCount: 1 };
  }

  const created = [];
  const errors = [];

  const tx = db.transaction(() => {
    for (const row of rows) {
      const name = row.name || row.product_name || row.title;
      const description = row.description || row.details || name;
      const category = row.category || row.categories;
      const price = row.price || row.sale_price;

      if (!name || !category || price == null || price === '') {
        errors.push({
          row: row.__row,
          error: 'Missing required fields (name, category, price)',
          name: name || '',
        });
        continue;
      }

      const media = buildMediaFromRow(row);
      const result = createProductRecord({
        name,
        description,
        price,
        mrp: row.mrp || row.compare_at_price || price,
        category,
        media,
        weight_grams: row.weight_grams || row.weight || 500,
        stock: row.stock || row.qty || row.quantity || 0,
        rating: row.rating || 4.5,
        slug: row.slug || '',
      });

      if (result.error) {
        errors.push({ row: row.__row, error: result.error, name });
      } else {
        created.push({
          row: row.__row,
          id: result.product.id,
          name: result.product.name,
          slug: result.product.slug,
        });
      }
    }
  });

  tx();

  return {
    created,
    errors,
    createdCount: created.length,
    errorCount: errors.length,
  };
}

const CSV_TEMPLATE = `name,description,price,mrp,category,stock,weight_grams,rating,image_urls,video_urls,primary_image_url,slug
Pune Sharda Ganpati 5 Inch,Multicolour polyresin Ganesh murti,1100,1499,Ganesh Idols,40,650,4.9,https://example.com/ganpati-1.jpg|https://example.com/ganpati-2.jpg,,https://example.com/ganpati-1.jpg,pune-sharda-ganpati-5inch
Swami Samarth 6.5 Inch,Devotional fibre murti,1600,2100,Swami Samarth,25,800,4.8,https://example.com/swami.jpg,https://example.com/swami-demo.mp4,https://example.com/swami.jpg,swami-samarth-6-5inch
`;

module.exports = {
  parseCsv,
  importProductsFromCsv,
  createProductRecord,
  uniqueSlug,
  CSV_TEMPLATE,
};
