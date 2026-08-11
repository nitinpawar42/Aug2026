const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { adminRequired } = require('../middleware/auth');

const uploadRoot = path.join(__dirname, '../../uploads/products');
fs.mkdirSync(uploadRoot, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => {
    const safe = String(file.originalname || 'file')
      .toLowerCase()
      .replace(/[^a-z0-9.\-_]+/g, '-')
      .replace(/-+/g, '-')
      .slice(-80);
    cb(null, `${Date.now()}-${Math.floor(Math.random() * 1e6)}-${safe}`);
  },
});

function fileFilter(_req, file, cb) {
  const isImage = file.mimetype.startsWith('image/');
  const isVideo = file.mimetype.startsWith('video/');
  if (!isImage && !isVideo) {
    return cb(new Error('Only image or video files are allowed'));
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 80 * 1024 * 1024, files: 24 },
});

function registerUploadRoutes(router) {
  // Multi upload: images[] and/or videos[]
  router.post(
    '/upload',
    adminRequired,
    upload.fields([
      { name: 'images', maxCount: 12 },
      { name: 'videos', maxCount: 8 },
      // backward compatible single fields
      { name: 'image', maxCount: 1 },
      { name: 'video', maxCount: 1 },
    ]),
    (req, res) => {
      try {
        const imageFiles = [
          ...(req.files?.images || []),
          ...(req.files?.image || []),
        ];
        const videoFiles = [
          ...(req.files?.videos || []),
          ...(req.files?.video || []),
        ];

        if (!imageFiles.length && !videoFiles.length) {
          return res.status(400).json({ error: 'Choose image or video files to upload' });
        }

        const images = imageFiles.map((file, index) => ({
          type: 'image',
          url: `/uploads/products/${file.filename}`,
          is_primary: index === 0,
          sort_order: index,
        }));
        const videos = videoFiles.map((file, index) => ({
          type: 'video',
          url: `/uploads/products/${file.filename}`,
          is_primary: false,
          sort_order: index,
        }));

        res.status(201).json({
          media: [...images, ...videos],
          images,
          videos,
          // legacy keys
          image_url: images[0]?.url || '',
          video_url: videos[0]?.url || '',
        });
      } catch (err) {
        res.status(400).json({ error: err.message || 'Upload failed' });
      }
    }
  );
}

module.exports = { registerUploadRoutes, uploadRoot };
