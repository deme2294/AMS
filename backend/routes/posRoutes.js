const express = require('express');
const router = express.Router();
const posController = require('../controllers/posController');
const verifyToken = require('../middleware/verifyToken');

// All POS routes require authentication (Cashier, Receptionist, Manager, Admin)
router.use(verifyToken);

router.post('/orders', posController.createOrder);
router.get('/orders', posController.getOrders);
router.get('/orders/:id', posController.getOrderDetails);
router.get('/summary/daily', posController.getDailySalesSummary);

module.exports = router;
