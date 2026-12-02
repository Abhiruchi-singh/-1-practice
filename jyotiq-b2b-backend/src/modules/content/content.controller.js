const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const contentService = require('./content.service');

const createCategory = asyncHandler(async (req, res) => {
  const result = await contentService.createCategory(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Category created successfully.', 201);
});

const updateCategory = asyncHandler(async (req, res) => {
  const result = await contentService.updateCategory(
    { ...req.body, categoryId: Number(req.params.categoryId) },
    req.user,
    { ipAddress: req.ip }
  );
  return sendSuccess(res, result, 'Category updated successfully.', 200);
});

const deleteCategory = asyncHandler(async (req, res) => {
  const result = await contentService.deleteCategory(
    Number(req.params.categoryId),
    Number(req.user.tenantId),
    req.user,
    { ipAddress: req.ip }
  );
  return sendSuccess(res, result, 'Category deleted successfully.', 200);
});

const createPost = asyncHandler(async (req, res) => {
  const result = await contentService.createPost(req.body, req.user, { ipAddress: req.ip });
  return sendSuccess(res, result, 'Post created successfully.', 201);
});

const updatePost = asyncHandler(async (req, res) => {
  const result = await contentService.updatePost(
    { ...req.body, postId: Number(req.params.postId) },
    req.user,
    { ipAddress: req.ip }
  );
  return sendSuccess(res, result, 'Post updated successfully.', 200);
});

const publishPost = asyncHandler(async (req, res) => {
  const result = await contentService.publishPost(
    Number(req.params.postId),
    Number(req.user.tenantId),
    req.user,
    { ipAddress: req.ip }
  );
  return sendSuccess(res, result, 'Post published successfully.', 200);
});

const unpublishPost = asyncHandler(async (req, res) => {
  const result = await contentService.unpublishPost(
    Number(req.params.postId),
    Number(req.user.tenantId),
    req.user,
    { ipAddress: req.ip }
  );
  return sendSuccess(res, result, 'Post unpublished successfully.', 200);
});

const softDeletePost = asyncHandler(async (req, res) => {
  const result = await contentService.softDeletePost(
    Number(req.params.postId),
    Number(req.user.tenantId),
    req.user,
    { ipAddress: req.ip }
  );
  return sendSuccess(res, result, 'Post deleted successfully.', 200);
});

const getPostsByTenant = asyncHandler(async (req, res) => {
    // console.log(req.user);
    
  const result = await contentService.getPostsByTenant(
    Number(req.query.tenantId),
    req.query.status || null,
    req.query.search || null
  );
  return sendSuccess(res, result, 'Request successful.', 200);
});

const getPostBySlug = asyncHandler(async (req, res) => {
  const result = await contentService.getPostBySlug(req.params.slug);
  return sendSuccess(res, result, 'Request successful.', 200);
});

module.exports = {
  createCategory,
  updateCategory,
  deleteCategory,
  createPost,
  updatePost,
  publishPost,
  unpublishPost,
  softDeletePost,
  getPostsByTenant,
  getPostBySlug
};