const reviewService = require('./onboarding.service');

const saveOrUpdateMetaOnboardingDetails = async (req, res, next) => {
  try {
    const result = await reviewService.saveOrUpdateMetaOnboardingDetails(req.body);

    return res.status(201).json({
      responseCode: '00',
      responseMessage: 'Details Updated successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

const getMetaOnboardingDetails = async (req, res, next) => {
  try {
    const result = await reviewService.getMetaOnboardingDetails(req.params.tenantId);

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Details fetched successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  saveOrUpdateMetaOnboardingDetails,
  getMetaOnboardingDetails
};