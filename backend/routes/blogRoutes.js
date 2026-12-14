const express = require('express');
const router = express.Router();
const blogController = require('../controllers/blogController');
const verifyToken = require('../middleware/verifyToken');

// Public endpoints
router.get('/public', blogController.getPublicBlogPosts);
router.get('/public/:slug', blogController.getPublicPostBySlug);
router.get('/sitemap.xml', blogController.getSitemapXml);

// Admin endpoints (require auth)
router.get('/admin', verifyToken, blogController.getAllBlogPosts);
router.post('/admin', verifyToken, blogController.createBlogPost);
router.put('/admin/:id', verifyToken, blogController.updateBlogPost);
router.delete('/admin/:id', verifyToken, blogController.deleteBlogPost);

module.exports = router;
