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
  limits: { fileSize: 80 * 1024 * 1024 }, // 80MB
});

function registerUploadRoutes(router) {
  router.post(
    '/upload',
    adminRequired,
    upload.fields([
      { name: 'image', maxCount: 1 },
      { name: 'video', maxCount: 1 },
    ]),
    (req, res) => {
      try {
        const imageFile = req.files?.image?.[0];
        const videoFile = req.files?.video?.[0];
        if (!imageFile && !videoFile) {
          return res.status(400).json({ error: 'Choose an image or video file to upload' });
        }
        const payload = {};
        if (imageFile) payload.image_url = `/uploads/products/${imageFile.filename}`;
        if (videoFile) payload.video_url = `/uploads/products/${videoFile.filename}`;
        res.status(201).json(payload);
      } catch (err) {
        res.status(400).json({ error: err.message || 'Upload failed' });
      }
    }
  );
}

module.exports = { registerUploadRoutes, uploadRoot };
