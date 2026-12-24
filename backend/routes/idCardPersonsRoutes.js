const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const verifyToken = require('../middleware/verifyToken');
const idCardController = require('../controllers/idCardPersonsController');

const uploadDir = path.join(__dirname, '..', 'uploads', 'id-cards');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `id-card-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Public verification endpoint
router.get('/public/:idNumber', idCardController.getPublicByIdNumber);

// Protected ID Card management endpoints
router.get('/all', verifyToken, idCardController.getAll);
router.post('/add', verifyToken, idCardController.add);
router.post('/batch', verifyToken, idCardController.batchAdd);
router.get('/templates', verifyToken, idCardController.getTemplates);
router.post('/templates', verifyToken, idCardController.saveTemplate);
router.put('/templates/:id', verifyToken, idCardController.updateTemplate);
router.post('/upload-photo', verifyToken, upload.single('photo'), idCardController.uploadPhoto);
router.put('/:id', verifyToken, idCardController.update);
router.delete('/:id', verifyToken, idCardController.remove);

module.exports = router;
