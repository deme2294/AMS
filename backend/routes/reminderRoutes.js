const express = require('express');
const router = express.Router();
const reminderController = require('../controllers/reminderController');
const verifyToken = require('../middleware/verifyToken');

router.use(verifyToken);

router.get('/logs', reminderController.getLogs);
router.post('/send-manual', reminderController.sendManualReminder);
router.post('/scan', reminderController.triggerScan);

module.exports = router;
