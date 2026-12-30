const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const { restrictTo } = require('../middleware/roleMiddleware');
const { ROLES } = require('../middleware/roles');
const branchController = require('../controllers/branchController');

// Roles groupings
const ADMIN_ONLY = [ROLES.ADMIN];
const ADMIN_AND_MANAGER = [ROLES.ADMIN, ROLES.MANAGER, ROLES.SALON_OWNER];
const STAFF_ROLES = [ROLES.ADMIN, ROLES.MANAGER, ROLES.SALON_OWNER, ROLES.BARBER, ROLES.RECEPTIONIST];

// Public / Client Accessible: Get all active branches (for booking & customer view)
router.get('/', branchController.getAllBranches);
router.get('/:id', branchController.getBranchById);

// Branch-specific services & pricing (Customer & Staff)
router.get('/:id/services', branchController.getBranchServices);

// Management routes (Admin & Manager)
router.post('/', verifyToken, restrictTo(ADMIN_AND_MANAGER), branchController.createBranch);
router.put('/:id', verifyToken, restrictTo(ADMIN_AND_MANAGER), branchController.updateBranch);
router.get('/:id/stats', verifyToken, restrictTo(ADMIN_AND_MANAGER), branchController.getBranchStats);

// Employee assignment to branches
router.get('/:id/employees', verifyToken, restrictTo(STAFF_ROLES), branchController.getBranchEmployees);
router.post('/:id/employees', verifyToken, restrictTo(ADMIN_AND_MANAGER), branchController.assignEmployee);
router.delete('/:id/employees/:employeeId', verifyToken, restrictTo(ADMIN_AND_MANAGER), branchController.removeEmployee);

// Service configuration for branch
router.put('/:id/services', verifyToken, restrictTo(ADMIN_AND_MANAGER), branchController.updateBranchService);

module.exports = router;
