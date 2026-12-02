const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const createReview = async (payload, connection) => {
  const result = await callProcedure(
    'sp_review_create',
    [
      payload.tenantId,
      payload.productId || 1,
      payload.moduleId || 1,
      payload.featureId || 1,
      payload.tenantId,
      payload.rating,
      payload.title,
      payload.reviewText,
      payload.reviewerName
    ],
    connection
  );

  return result[0][0] || null;
};

const getReviewById = async (reviewId, connection = null) => {
  const result = await callProcedure('sp_review_get_by_id', [reviewId], connection);
  return result[0][0] || null;
};

const getRequestReviewConfig = async (tenantId, connection = null) => {
  const result = await callProcedure('sp_get_request_review_config', [tenantId], connection);
  return result[0][0] || null;
};

const listReviews = async (filters, connection = null) => {
  const result = await callProcedure(
    'sp_review_list',
    [
      filters.tenantId || null,
      filters.productId || null,
      filters.moduleId || null,
      filters.featureId || null,
      filters.reviewStatus || null
    ],
    connection
  );

  return result[0] || [];
};

const updateReview = async (payload, connection) => {
  const result = await callProcedure(
    'sp_review_update',
    [
      payload.reviewId,
      payload.rating,
      payload.title,
      payload.reviewText
    ],
    connection
  );

  return result[0][0] || null;
};

const changeReviewStatus = async (payload, connection) => {
  const result = await callProcedure(
    'sp_review_change_status',
    [
      payload.reviewId,
      payload.reviewStatus,
      payload.moderatedBy
    ],
    connection
  );

  return result[0][0] || null;
};

const addAdminResponse = async (payload, connection) => {
  const result = await callProcedure(
    'sp_review_add_admin_response',
    [
      payload.reviewId,
      payload.adminResponse,
      payload.moderatedBy
    ],
    connection
  );

  return result[0][0] || null;
};

const deleteReview = async (reviewId, connection) => {
  const result = await callProcedure('sp_review_delete', [reviewId], connection);
  return result[0][0] || null;
};

module.exports = {
  createReview,
  getReviewById,
  listReviews,
  updateReview,
  changeReviewStatus,
  addAdminResponse,
  deleteReview,
  getRequestReviewConfig
};