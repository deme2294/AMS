const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const { restrictTo } = require('../middleware/roleMiddleware');
const { ROLES } = require('../middleware/roles');
const salonController = require('../controllers/salonController');

const SALON_MANAGERS = [ROLES.ADMIN, ROLES.MANAGER, ROLES.SALON_OWNER];
const SALON_CREATORS = [ROLES.ADMIN, ROLES.SALON_OWNER];

// Public / Customer accessible
router.get('/', salonController.getAllSalons);
router.get('/:id', salonController.getSalonById);

// Admin & Salon Owner management
router.post('/', verifyToken, restrictTo(SALON_CREATORS), salonController.createSalon);
router.put('/:id', verifyToken, restrictTo(SALON_MANAGERS), salonController.updateSalon);
router.delete('/:id', verifyToken, restrictTo(SALON_CREATORS), salonController.deleteSalon);
router.post('/:id/barbers', verifyToken, restrictTo(SALON_MANAGERS), salonController.assignBarberToSalon);
router.get('/:id/bookings', verifyToken, restrictTo(SALON_MANAGERS), salonController.getSalonBookings);

module.exports = router;
