const { callProcedure, executeQuery } = require('../../infrastructure/database/stored-procedure');

const createCategory = async (payload, connection) =>
  callProcedure('sp_create_blog_category', [
    payload.tenantId,
    payload.title,
    payload.slug,
    payload.description || null,
    payload.createdBy
  ], connection);

const updateCategory = async (payload, connection) =>
  callProcedure('sp_update_blog_category', [
    payload.categoryId,
    payload.title,
    payload.slug,
    payload.description || null,
    payload.status || 'ACTIVE',
    payload.updatedBy
  ], connection);

const deleteCategory = async (categoryId, deletedBy, connection) =>
  callProcedure('sp_delete_blog_category', [categoryId, deletedBy], connection);

const createPost = async (payload, connection) =>
  callProcedure('sp_create_blog_post', [
    payload.tenantId,
    payload.categoryId || null,
    payload.title,
    payload.slug,
    payload.excerpt || null,
    payload.contentHtml,
    payload.featuredImageUrl || null,
    payload.seoTitle || null,
    payload.seoDescription || null,
    payload.status || 'DRAFT',
    payload.scheduledAt || null,
    payload.createdBy
  ], connection);

const updatePost = async (payload, connection) =>
  callProcedure('sp_update_blog_post', [
    payload.postId,
    payload.categoryId || null,
    payload.title,
    payload.slug,
    payload.excerpt || null,
    payload.contentHtml,
    payload.featuredImageUrl || null,
    payload.seoTitle || null,
    payload.seoDescription || null,
    payload.status || 'DRAFT',
    payload.scheduledAt || null,
    payload.updatedBy
  ], connection);

const publishPost = async (postId, publishedBy, connection) =>
  callProcedure('sp_publish_blog_post', [postId, publishedBy], connection);

const unpublishPost = async (postId, updatedBy, connection) =>
  callProcedure('sp_unpublish_blog_post', [postId, updatedBy], connection);

const softDeletePost = async (postId, deletedBy, connection) =>
  callProcedure('sp_soft_delete_blog_post', [postId, deletedBy], connection);

const getPostsByTenant = async (tenantId, status = null, search = null) =>
  callProcedure('sp_get_blog_posts_by_tenant', [tenantId, status, search]);

const getPostBySlug = async (slug) =>
  callProcedure('sp_get_blog_post_by_slug', [slug]);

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