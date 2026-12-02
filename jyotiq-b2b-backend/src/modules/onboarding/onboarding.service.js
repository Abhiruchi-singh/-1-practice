const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const onboardingRepository = require('./onboarding.repository');

const saveOrUpdateMetaOnboardingDetails = async (payload) => {
  return withTransaction(async (connection) => {
    const created = await onboardingRepository.upsertMetaOnboardingDetails(payload,  connection );

    return created;
  });
};

const getMetaOnboardingDetails = async (tenantId) => {
  const details = await onboardingRepository.getMetaOnboardingDetails(tenantId);

  if (!details) {
    throw new AppError('Details not found.', 404, '04');
  }

  return details;
};

module.exports = {
  saveOrUpdateMetaOnboardingDetails,
  getMetaOnboardingDetails
};