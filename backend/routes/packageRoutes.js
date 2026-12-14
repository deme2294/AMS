const express = require('express');
const router = express.Router();
const packageController = require('../controllers/packageController');
const verifyToken = require('../middleware/verifyToken');

// Public package listing
router.get('/', packageController.getPackages);

// Authenticated routes
router.post('/', verifyToken, packageController.createPackage);
router.put('/:id', verifyToken, packageController.updatePackage);
router.get('/memberships/:customerId?', verifyToken, packageController.getCustomerMemberships);

module.exports = router;
