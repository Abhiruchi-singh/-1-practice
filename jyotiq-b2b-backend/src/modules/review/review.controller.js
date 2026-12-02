const reviewService = require('./review.service');

const createReview = async (req, res, next) => {
  try {
    const result = await reviewService.createReview(req.body, req.user, {
      ipAddress: req.ip
    });

    return res.status(201).json({
      responseCode: '00',
      responseMessage: 'Review created successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const getReviewById = async (req, res, next) => {
  try {
    const result = await reviewService.getReviewById(req.params.reviewId);

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Review fetched successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const listReviews = async (req, res, next) => {
  try {
    const result = await reviewService.listReviews(req.query);

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Reviews fetched successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const updateReview = async (req, res, next) => {
  try {
    const result = await reviewService.updateReview(
      {
        reviewId: req.params.reviewId,
        ...req.body
      },
      req.user,
      { ipAddress: req.ip }
    );

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Review updated successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const changeReviewStatus = async (req, res, next) => {
  try {
    const result = await reviewService.changeReviewStatus(
      {
        reviewId: req.params.reviewId,
        ...req.body
      },
      req.user,
      { ipAddress: req.ip }
    );

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Review status updated successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const addAdminResponse = async (req, res, next) => {
  try {
    const result = await reviewService.addAdminResponse(
      {
        reviewId: req.params.reviewId,
        ...req.body
      },
      req.user,
      { ipAddress: req.ip }
    );

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Admin response added successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const deleteReview = async (req, res, next) => {
  try {
    const result = await reviewService.deleteReview(req.params.reviewId, req.user, {
      ipAddress: req.ip
    });

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Review deleted successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const requestReview = async (req, res, next) => {
  try {
    const result = await reviewService.requestReview(req.body, req.user, {
      ipAddress: req.ip
    });

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Review request sent successfully.',
      data: result
    });
  } catch (error) {
    next(error);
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