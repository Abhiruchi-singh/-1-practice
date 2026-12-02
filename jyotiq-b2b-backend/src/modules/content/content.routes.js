const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const contentController = require('./content.controller');
const { validateCategory, validatePost } = require('./content.validator');

const router = express.Router();

router.get('/categories', authMiddleware, contentController.getPostsByTenant);
router.post('/categories', authMiddleware, validateCategory, contentController.createCategory);
router.put('/categories/:categoryId', authMiddleware, validateCategory, contentController.updateCategory);
router.delete('/categories/:categoryId', authMiddleware, contentController.deleteCategory);

router.get('/posts', authMiddleware, contentController.getPostsByTenant);
router.get('/posts/slug/:slug', authMiddleware, contentController.getPostBySlug);
router.post('/posts', authMiddleware, validatePost, contentController.createPost);
router.put('/posts/:postId', authMiddleware, validatePost, contentController.updatePost);
router.post('/posts/:postId/publish', authMiddleware, contentController.publishPost);
router.post('/posts/:postId/unpublish', authMiddleware, contentController.unpublishPost);
router.delete('/posts/:postId', authMiddleware, contentController.softDeletePost);

module.exports = router;