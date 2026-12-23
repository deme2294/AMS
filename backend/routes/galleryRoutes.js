const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const verifyToken = require('../middleware/verifyToken');
const { restrictTo } = require('../middleware/roleMiddleware');
const { ROLES } = require('../middleware/roles');
const galleryController = require('../controllers/galleryController');

const uploadDir = path.join(__dirname, '..', 'uploads', 'gallery');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `gallery-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Public endpoint
router.get('/public', galleryController.getPublicGallery);

// Admin & Manager CRUD endpoints
router.get(
  '/',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  galleryController.listAllGallery
);

router.post(
  '/',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  galleryController.createGalleryItem
);

router.put(
  '/:id',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  galleryController.updateGalleryItem
);

router.delete(
  '/:id',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  galleryController.deleteGalleryItem
);

router.post(
  '/upload',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  upload.single('image'),
  galleryController.uploadGalleryImage
);

module.exports = router;
