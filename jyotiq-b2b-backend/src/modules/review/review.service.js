const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const reviewRepository = require('./review.repository');
const authRepository = require('../auth/auth.repository');
const prmotoService = require('../../integrations/products/prmoto.service');

const createReview = async (payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
    const created = await reviewRepository.createReview(
      {
        tenantId: payload.tenantId,
        productId: payload.productId || null,
        moduleId: payload.moduleId || null,
        featureId: payload.featureId || null,
        reviewerUserId: currentUser?.userId,
        rating: payload.rating,
        title: payload.title || null,
        reviewText: payload.reviewText,
        reviewerName: payload.reviewerName
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: payload.tenantId,
        userId: currentUser?.userId,
        eventName: 'review.created',
        entityType: 'REVIEW',
        entityId: String(created.id),
        payloadJson: {
          rating: created.rating,
          reviewStatus: created.review_status
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return created;
  });
};

const getReviewById = async (reviewId) => {
  const review = await reviewRepository.getReviewById(reviewId);

  if (!review) {
    throw new AppError('Review not found.', 404, '04');
  }

  return review;
};

const listReviews = async (filters) => {
  return reviewRepository.listReviews(filters);
};

const updateReview = async (payload, currentUser, meta) => {
  const existing = await reviewRepository.getReviewById(payload.reviewId);

  if (!existing) {
    throw new AppError('Review not found.', 404, '04');
  }

  if (Number(existing.reviewer_user_id) !== Number(currentUser.userId)) {
    throw new AppError('You are not allowed to update this review.', 403, '03');
  }

  return withTransaction(async (connection) => {
    const updated = await reviewRepository.updateReview(
      {
        reviewId: payload.reviewId,
        rating: payload.rating,
        title: payload.title || null,
        reviewText: payload.reviewText
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: existing.tenant_id,
        userId: currentUser.userId,
        eventName: 'review.updated',
        entityType: 'REVIEW',
        entityId: String(updated.id),
        payloadJson: {
          rating: updated.rating
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return updated;
  });
};

const changeReviewStatus = async (payload, currentUser, meta) => {
  const existing = await reviewRepository.getReviewById(payload.reviewId);

  if (!existing) {
    throw new AppError('Review not found.', 404, '04');
  }

  return withTransaction(async (connection) => {
    const updated = await reviewRepository.changeReviewStatus(
      {
        reviewId: payload.reviewId,
        reviewStatus: payload.reviewStatus,
        moderatedBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: existing.tenant_id,
        userId: currentUser.userId,
        eventName: 'review.status_changed',
        entityType: 'REVIEW',
        entityId: String(updated.id),
        payloadJson: {
          reviewStatus: updated.review_status
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return updated;
  });
};

const addAdminResponse = async (payload, currentUser, meta) => {
  const existing = await reviewRepository.getReviewById(payload.reviewId);

  if (!existing) {
    throw new AppError('Review not found.', 404, '04');
  }

  return withTransaction(async (connection) => {
    const updated = await reviewRepository.addAdminResponse(
      {
        reviewId: payload.reviewId,
        adminResponse: payload.adminResponse,
        moderatedBy: currentUser.userId
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        tenantId: existing.tenant_id,
        userId: currentUser.userId,
        eventName: 'review.admin_response_added',
        entityType: 'REVIEW',
        entityId: String(updated.id),
        payloadJson: {
          hasAdminResponse: true
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return updated;
  });
};

const deleteReview = async (reviewId, currentUser, meta) => {
  const existing = await reviewRepository.getReviewById(reviewId);

  if (!existing) {
    throw new AppError('Review not found.', 404, '04');
  }

  if (Number(existing.reviewer_user_id) !== Number(currentUser.userId)) {
    throw new AppError('You are not allowed to delete this review.', 403, '03');
  }

  return withTransaction(async (connection) => {
    await reviewRepository.deleteReview(reviewId, connection);

    await authRepository.insertAuditLog(
      {
        tenantId: existing.tenant_id,
        userId: currentUser.userId,
        eventName: 'review.deleted',
        entityType: 'REVIEW',
        entityId: String(reviewId),
        payloadJson: {},
        ipAddress: meta.ipAddress
      },
      connection
    );

    return { reviewId };
  });
};

const requestReview = async (payload, currentUser, meta) => {

  const reviewConfig = await reviewRepository.getRequestReviewConfig( payload.tenantId);

  if (!reviewConfig) {
    throw new AppError('Review Config not found.', 404, '04');
  } else {
    const whatsappResponse = await prmotoService.executeTemplate({
      token: "",
      userid: reviewConfig.user_id,
      secret: "N",
      templateName: reviewConfig.template_name,
      templateID: reviewConfig.template_id,
      languageCode: reviewConfig.language,
      messaging_product: 'whatsapp',
      contacts: [payload.mobileNumber],
      headerParams: [],
      bodyParams: [
        currentUser.fullName || currentUser.name || 'User',
        payload.sessionName,
        payload.feedbackLink
      ],
      type: 'template',
      execute_type: 455
    });

    // let message = ""

    // await prmotoService.sendMessage("",reviewConfig.user_id,"N",payload.mobileNumber,)

    await authRepository.insertAuditLog({
      tenantId: payload.tenantId || null,
      userId: currentUser.userId,
      eventName: 'review.requested',
      entityType: 'REVIEW_REQUEST',
      entityId: payload.mobileNumber,
      payloadJson: {
        mobileNumber: payload.mobileNumber,
        sessionName: payload.sessionName,
        feedbackLink: payload.feedbackLink
      },
      ipAddress: meta.ipAddress
    });

    return {
      mobileNumber: payload.mobileNumber,
      sessionName: payload.sessionName,
      feedbackLink: payload.feedbackLink,
      providerResponse: whatsappResponse
    };
  }


};

module.exports = {
  createReview,
  getReviewById,
  listReviews,
  updateReview,
  changeReviewStatus,
  addAdminResponse,
  deleteReview,
  requestReview
};