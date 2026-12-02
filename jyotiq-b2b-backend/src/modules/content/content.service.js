const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const contentRepository = require('./content.repository');
const authRepository = require('../auth/auth.repository');

const createCategory = async (payload, currentUser, meta) =>
  withTransaction(async (connection) => {
    const result = await contentRepository.createCategory(
      {
        ...payload,
        createdBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: payload.tenantId,
        userId: currentUser.userId,
        eventName: 'content.category_created',
        entityType: 'BLOG_CATEGORY',
        entityId: String(result?.[0]?.[0]?.id || ''),
        payloadJson: payload,
        ipAddress: meta.ipAddress
      },
      connection
    );

    return result?.[0]?.[0] || null;
  });

const updateCategory = async (payload, currentUser, meta) =>
  withTransaction(async (connection) => {
    const result = await contentRepository.updateCategory(
      {
        ...payload,
        updatedBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: payload.tenantId,
        userId: currentUser.userId,
        eventName: 'content.category_updated',
        entityType: 'BLOG_CATEGORY',
        entityId: String(payload.categoryId),
        payloadJson: payload,
        ipAddress: meta.ipAddress
      },
      connection
    );

    return result?.[0]?.[0] || null;
  });

const deleteCategory = async (categoryId, tenantId, currentUser, meta) =>
  withTransaction(async (connection) => {
    const result = await contentRepository.deleteCategory(categoryId, currentUser.userId, connection);

    await authRepository.insertAuditLog(
      {
        tenantId,
        userId: currentUser.userId,
        eventName: 'content.category_deleted',
        entityType: 'BLOG_CATEGORY',
        entityId: String(categoryId),
        payloadJson: { categoryId },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return result?.[0]?.[0] || null;
  });

const createPost = async (payload, currentUser, meta) =>
  withTransaction(async (connection) => {
    const result = await contentRepository.createPost(
      {
        ...payload,
        createdBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: payload.tenantId,
        userId: currentUser.userId,
        eventName: 'content.post_created',
        entityType: 'BLOG_POST',
        entityId: String(result?.[0]?.[0]?.id || ''),
        payloadJson: payload,
        ipAddress: meta.ipAddress
      },
      connection
    );

    return result?.[0]?.[0] || null;
  });

const updatePost = async (payload, currentUser, meta) =>
  withTransaction(async (connection) => {
    const result = await contentRepository.updatePost(
      {
        ...payload,
        updatedBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: payload.tenantId,
        userId: currentUser.userId,
        eventName: 'content.post_updated',
        entityType: 'BLOG_POST',
        entityId: String(payload.postId),
        payloadJson: payload,
        ipAddress: meta.ipAddress
      },
      connection
    );

    return result?.[0]?.[0] || null;
  });

const publishPost = async (postId, tenantId, currentUser, meta) =>
  withTransaction(async (connection) => {
    const result = await contentRepository.publishPost(postId, currentUser.userId, connection);

    await authRepository.insertAuditLog(
      {
        tenantId,
        userId: currentUser.userId,
        eventName: 'content.post_published',
        entityType: 'BLOG_POST',
        entityId: String(postId),
        payloadJson: { postId },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return result?.[0]?.[0] || null;
  });

const unpublishPost = async (postId, tenantId, currentUser, meta) =>
  withTransaction(async (connection) => {
    const result = await contentRepository.unpublishPost(postId, currentUser.userId, connection);

    await authRepository.insertAuditLog(
      {
        tenantId,
        userId: currentUser.userId,
        eventName: 'content.post_unpublished',
        entityType: 'BLOG_POST',
        entityId: String(postId),
        payloadJson: { postId },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return result?.[0]?.[0] || null;
  });

const softDeletePost = async (postId, tenantId, currentUser, meta) =>
  withTransaction(async (connection) => {
    const result = await contentRepository.softDeletePost(postId, currentUser.userId, connection);

    await authRepository.insertAuditLog(
      {
        tenantId,
        userId: currentUser.userId,
        eventName: 'content.post_deleted',
        entityType: 'BLOG_POST',
        entityId: String(postId),
        payloadJson: { postId },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return result?.[0]?.[0] || null;
  });

const getPostsByTenant = async (tenantId, status, search) =>
  contentRepository.getPostsByTenant(tenantId, status, search);

const getPostBySlug = async (slug) => {
  const result = await contentRepository.getPostBySlug(slug);
  return result?.[0]?.[0] || null;
};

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