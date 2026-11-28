const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const { restrictTo } = require('../middleware/roleMiddleware');
const { ROLES } = require('../middleware/roles');
const inventoryController = require('../controllers/inventoryController');

const ADMIN_AND_MANAGER = [ROLES.ADMIN, ROLES.MANAGER];
const STAFF = [ROLES.ADMIN, ROLES.MANAGER, ROLES.BARBER, ROLES.RECEPTIONIST];

// Read access for staff
router.get('/categories', verifyToken, restrictTo(STAFF), inventoryController.getCategories);
router.get('/items', verifyToken, restrictTo(STAFF), inventoryController.getItems);
router.get('/stock', verifyToken, restrictTo(STAFF), inventoryController.getBranchInventory);
router.get('/transactions', verifyToken, restrictTo(ADMIN_AND_MANAGER), inventoryController.getTransactions);
router.get('/services/:service_id/materials', verifyToken, restrictTo(STAFF), inventoryController.getServiceMaterials);

// Write operations (Admin & Managers)
router.post('/items', verifyToken, restrictTo(ADMIN_AND_MANAGER), inventoryController.createItem);
router.post('/adjust', verifyToken, restrictTo(ADMIN_AND_MANAGER), inventoryController.adjustStock);
router.post('/transfer', verifyToken, restrictTo(ADMIN_AND_MANAGER), inventoryController.transferStock);
router.put('/services/:service_id/materials', verifyToken, restrictTo(ADMIN_AND_MANAGER), inventoryController.setServiceMaterials);

module.exports = router;
