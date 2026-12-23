const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const verifyToken = require('../middleware/verifyToken');
const { restrictTo } = require('../middleware/roleMiddleware');
const { ROLES } = require('../middleware/roles');
const homepageHeroController = require('../controllers/homepageHeroController');

const uploadDir = path.join(__dirname, '..', 'uploads', 'hero');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `hero-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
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

router.get('/public', homepageHeroController.getPublicHeroBanners);

router.get(
  '/',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  homepageHeroController.listAllHeroBanners
);

router.post(
  '/',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  homepageHeroController.createHeroBanner
);

router.put(
  '/:id',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  homepageHeroController.updateHeroBanner
);

router.delete(
  '/:id',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  homepageHeroController.deleteHeroBanner
);

router.post(
  '/upload',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  upload.single('image'),
  homepageHeroController.uploadHeroImage
);

module.exports = router;
