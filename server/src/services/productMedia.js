const db = require('../db/database');

function getMediaForProduct(productId) {
  return db
    .prepare(
      `SELECT id, product_id, type, url, is_primary, sort_order
       FROM product_media
       WHERE product_id = ?
       ORDER BY is_primary DESC, sort_order ASC, id ASC`
    )
    .all(productId);
}

function attachMedia(product) {
  if (!product) return product;
  const media = getMediaForProduct(product.id);
  const images = media.filter((m) => m.type === 'image');
  const videos = media.filter((m) => m.type === 'video');
  const primary = images.find((m) => m.is_primary) || images[0] || null;
  return {
    ...product,
    media,
    images,
    videos,
    image_url: primary?.url || product.image_url || '',
    video_url: videos[0]?.url || product.video_url || '',
    primary_image_url: primary?.url || '',
  };
}

function attachMediaMany(products) {
  return products.map(attachMedia);
}

function normalizeMediaList(mediaInput, fallbackImageUrl, fallbackVideoUrl) {
  let media = Array.isArray(mediaInput) ? mediaInput.slice() : [];

  // Backward compatible: single URL fields
  if (!media.length) {
    if (fallbackImageUrl) {
      media.push({ type: 'image', url: String(fallbackImageUrl).trim(), is_primary: true });
    }
    if (fallbackVideoUrl) {
      media.push({ type: 'video', url: String(fallbackVideoUrl).trim(), is_primary: false });
    }
  }

  media = media
    .map((item, index) => ({
      type: item.type === 'video' ? 'video' : 'image',
      url: String(item.url || '').trim(),
      is_primary: Boolean(item.is_primary),
      sort_order: Number.isFinite(Number(item.sort_order)) ? Number(item.sort_order) : index,
    }))
    .filter((item) => item.url);

  const images = media.filter((m) => m.type === 'image');
  if (images.length === 0) {
    return { error: 'At least one product image is required. Mark one image as primary.' };
  }

  const primaryCount = images.filter((m) => m.is_primary).length;
  if (primaryCount === 0) {
    images[0].is_primary = true;
  } else if (primaryCount > 1) {
    let seen = false;
    for (const item of media) {
      if (item.type !== 'image') continue;
      if (item.is_primary && !seen) {
        seen = true;
      } else {
        item.is_primary = false;
      }
    }
  }

  // Videos can never be primary
  for (const item of media) {
    if (item.type === 'video') item.is_primary = false;
  }

  return { media };
}

function replaceProductMedia(productId, media) {
  db.prepare('DELETE FROM product_media WHERE product_id = ?').run(productId);
  const insert = db.prepare(
    `INSERT INTO product_media (product_id, type, url, is_primary, sort_order)
     VALUES (?, ?, ?, ?, ?)`
  );

  media.forEach((item, index) => {
    insert.run(
      productId,
      item.type,
      item.url,
      item.is_primary ? 1 : 0,
      Number.isFinite(item.sort_order) ? item.sort_order : index
    );
  });

  const primary = media.find((m) => m.type === 'image' && m.is_primary) || media.find((m) => m.type === 'image');
  const firstVideo = media.find((m) => m.type === 'video');
  db.prepare('UPDATE products SET image_url = ?, video_url = ? WHERE id = ?').run(
    primary?.url || '',
    firstVideo?.url || null,
    productId
  );
}

module.exports = {
  getMediaForProduct,
  attachMedia,
  attachMediaMany,
  normalizeMediaList,
  replaceProductMedia,
};
