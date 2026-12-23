const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const verifyToken = require('../middleware/verifyToken');
const { restrictTo } = require('../middleware/roleMiddleware');
const { ROLES } = require('../middleware/roles');
const aboutUsController = require('../controllers/aboutUsController');

const uploadDir = path.join(__dirname, '..', 'uploads', 'about');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `about-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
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

// Public endpoint (returns active published About Us)
router.get('/public', aboutUsController.getPublicAboutUs);

// Admin & Manager CRUD endpoints
router.get(
  '/',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  aboutUsController.listAllAboutUs
);

router.post(
  '/',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  aboutUsController.createAboutUs
);

router.put(
  '/',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  aboutUsController.updateAboutUs
);

router.put(
  '/:id',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  aboutUsController.updateAboutUs
);

router.patch(
  '/:id/activate',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  aboutUsController.activateAboutUs
);

router.delete(
  '/:id',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  aboutUsController.deleteAboutUs
);

router.post(
  '/upload',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  upload.single('image'),
  aboutUsController.uploadAboutImage
);

module.exports = router;
