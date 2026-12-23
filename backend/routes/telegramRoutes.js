const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const { restrictTo } = require('../middleware/roleMiddleware');
const { ROLES } = require('../middleware/roles');
const telegramController = require('../controllers/telegramController');

// All Telegram Bot management endpoints are accessible to all Admin users
router.use(verifyToken, restrictTo(ROLES.ADMIN));

router.get('/status', telegramController.getStatus);
router.put('/config', telegramController.updateConfig);
router.get('/updates', telegramController.getUpdates);
router.post('/send-message', telegramController.sendCustomMessage);
router.post('/send-booking/:bookingId', telegramController.sendBookingToTelegram);

module.exports = router;
