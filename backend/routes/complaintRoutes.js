const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const { restrictTo } = require('../middleware/roleMiddleware');
const { ROLES } = require('../middleware/roles');
const complaintController = require('../controllers/complaintController');

// ==========================================
// 1. PUBLIC COMPLAINT ENDPOINTS (No Auth Required)
// ==========================================

// Get public categories for complaint form
router.get('/public-categories', complaintController.getPublicCategories);
router.get('/public/categories', complaintController.getPublicCategories);
router.get('/categories', complaintController.getPublicCategories);

// Submit public complaint (by customers or public users)
router.post('/public-submit', complaintController.submitPublicComplaint);
router.post('/public/submit', complaintController.submitPublicComplaint);
router.post('/submit', complaintController.submitPublicComplaint);

// Track complaint status by reference number / email
router.get('/track', complaintController.trackComplaint);
router.post('/track', complaintController.trackComplaint);

// Logged-in customer's own complaints
router.get('/my-complaints', verifyToken, complaintController.getMyComplaints);


// ==========================================
// 2. ADMIN & MANAGER MANAGEMENT ENDPOINTS
// ==========================================

// Analytics & Stats (Admin, Manager, Receptionist, and assigned Barbers only — not Customers)
router.get(
  '/stats',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST, ROLES.BARBER]),
  complaintController.getComplaintStats
);

router.get(
  '/analytics',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST, ROLES.BARBER]),
  complaintController.getComplaintAnalytics
);

// Get all complaints with filters
router.get(
  '/all',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  complaintController.getAllComplaints
);

router.get(
  '/',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  complaintController.getAllComplaints
);

// Get single complaint by ID
router.get(
  '/:id',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  complaintController.getComplaintById
);

// Update complaint status / priority / assignee
router.put(
  '/:id',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  complaintController.updateComplaintStatus
);

router.put(
  '/:id/status',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  complaintController.updateComplaintStatus
);

// Admin respond directly to customer
router.post(
  '/:id/admin-response',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  complaintController.respondToComplaint
);

router.post(
  '/:id/respond',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  complaintController.respondToComplaint
);

// Add internal comment to complaint
router.post(
  '/:id/comments',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  complaintController.addComplaintComment
);

// Delete complaint
router.delete(
  '/:id',
  verifyToken,
  restrictTo([ROLES.ADMIN, ROLES.MANAGER]),
  complaintController.deleteComplaint
);

module.exports = router;
