const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken.js");
const { restrictTo } = require("../middleware/roleMiddleware.js");
const settingsController = require("../controllers/settingsController.js");

// Public: used on app load for appearance (theme, logo, density)
router.get("/", settingsController.getSystemSettings);

// Admin-only global appearance updates
router.put("/", verifyToken, restrictTo(1), settingsController.updateSystemSettings);

// User-specific theme preferences: optional auth on GET and POST so guest/unauthenticated clients receive 200 OK without throwing 401
router.get("/user-theme", verifyToken.optional, settingsController.getUserThemeSettings);
router.post("/user-theme", verifyToken.optional, settingsController.saveUserThemeSettings);

module.exports = router;
