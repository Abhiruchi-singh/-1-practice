const AppError = require('../../common/errors/app-error');

const validateGenerate = (req, res, next) => {
  const { business_profile_id, input_type, raw_text, image_url, channel } = req.body;

  // business_profile_id is optional; if omitted or mismatching, service auto-resolves/auto-creates a profile for the tenant.

  const validTypes = ['prompt', 'image_prompt', 'draft'];
  if (!input_type || !validTypes.includes(input_type)) {
    return next(new AppError(`input_type must be one of: ${validTypes.join(', ')}`, 400, '01'));
  }

  if ((input_type === 'prompt' || input_type === 'draft') && !raw_text) {
    return next(new AppError('raw_text is required when input_type is prompt or draft.', 400, '01'));
  }

  if (input_type === 'image_prompt' && !image_url) {
    return next(new AppError('image_url is required when input_type is image_prompt.', 400, '01'));
  }

  const validChannels = ['whatsapp', 'email', 'sms', 'instagram'];
  if (!channel || !validChannels.includes(channel)) {
    return next(new AppError(`channel must be one of: ${validChannels.join(', ')}`, 400, '01'));
  }

  next();
};

const validateResume = (req, res, next) => {
  const { answers } = req.body;
  const { threadUuid } = req.params;

  if (!threadUuid) {
    return next(new AppError('threadUuid is required.', 400, '01'));
  }

  if (!answers || !Array.isArray(answers)) {
    return next(new AppError('answers must be an array of questions and responses.', 400, '01'));
  }

  for (const item of answers) {
    if (!item.question_id || item.answer === undefined) {
      return next(new AppError('Each answer object must contain question_id and answer.', 400, '01'));
    }
  }

  next();
};

const validateRetry = (req, res, next) => {
  const { aspect, feedback, specific_changes } = req.body;
  const { threadUuid } = req.params;

  if (!threadUuid) {
    return next(new AppError('threadUuid is required.', 400, '01'));
  }

  const validAspects = ['text', 'image', 'both'];
  if (!aspect || !validAspects.includes(aspect)) {
    return next(new AppError(`aspect must be one of: ${validAspects.join(', ')}`, 400, '01'));
  }

  if (!feedback) {
    return next(new AppError('feedback description is required.', 400, '01'));
  }

  if (specific_changes && typeof specific_changes !== 'object') {
    return next(new AppError('specific_changes must be an object.', 400, '01'));
  }

  next();
};


const validateUpsertPillars = (req, res, next) => {
  const { businessProfileId } = req.params;
  
  if (!businessProfileId) {
    return next(new AppError('businessProfileId is required.', 400, '01'));
  }
  
  // Basic validation of fields
  const {
    industry,
    brand_tone,
    segment_name,
    product_catalog
  } = req.body;

  if (product_catalog && !Array.isArray(product_catalog)) {
    return next(new AppError('product_catalog must be an array.', 400, '01'));
  }

  next();
};

const validateStatusQuery = (req, res, next) => {
  const { threadUuid } = req.params;
  if (!threadUuid) {
    return next(new AppError('threadUuid parameter is required.', 400, '01'));
  }
  next();
};

module.exports = {
  validateGenerate,
  validateResume,
  validateRetry,
  validateUpsertPillars,
  validateStatusQuery
};
