const express = require('express');
const router = express.Router();
const marketingController = require('../controllers/marketingController');
const verifyToken = require('../middleware/verifyToken');

router.use(verifyToken);

router.get('/segments', marketingController.getAudienceSegments);
router.get('/campaigns', marketingController.getCampaigns);
router.post('/campaigns', marketingController.createCampaign);
router.post('/campaigns/:id/execute', marketingController.executeCampaign);

module.exports = router;
