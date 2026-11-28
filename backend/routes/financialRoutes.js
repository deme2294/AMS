const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const { restrictTo } = require('../middleware/roleMiddleware');
const { ROLES } = require('../middleware/roles');
const financialController = require('../controllers/financialController');

const ADMIN_ONLY = [ROLES.ADMIN];
const ADMIN_AND_MANAGER = [ROLES.ADMIN, ROLES.MANAGER];
const RECEPTION_AND_UP = [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST];

// Payments
router.get('/payments', verifyToken, restrictTo(ADMIN_AND_MANAGER), financialController.getPayments);
router.post('/payments', verifyToken, restrictTo(RECEPTION_AND_UP), financialController.recordPayment);

// Barber Commissions
router.get('/commissions', verifyToken, restrictTo(ADMIN_AND_MANAGER), financialController.getCommissions);
router.put('/commissions/:id/status', verifyToken, restrictTo(ADMIN_ONLY), financialController.updateCommissionStatus);

// Summary & P&L
router.get('/summary', verifyToken, restrictTo(ADMIN_AND_MANAGER), financialController.getFinancialSummary);

module.exports = router;
