const AppError = require('../../../common/errors/app-error');

const validateListConversations = (req, res, next) => {
  const { status, handledBy, page, limit } = req.query;

  if (status !== undefined && !['open', 'resolved', 'missed'].includes(status)) {
    return next(new AppError('Invalid status filter. Must be open, resolved, or missed.', 400, '01'));
  }

  if (handledBy !== undefined && !['bot', 'agent', 'both'].includes(handledBy)) {
    return next(new AppError('Invalid handledBy filter. Must be bot, agent, or both.', 400, '01'));
  }

  if (page !== undefined && isNaN(Number(page))) {
    return next(new AppError('Page must be a valid number.', 400, '01'));
  }

  if (limit !== undefined && isNaN(Number(limit))) {
    return next(new AppError('Limit must be a valid number.', 400, '01'));
  }

  next();
};

const validateUpdateConversation = (req, res, next) => {
  const { status, assignedAgent } = req.body;

  if (status !== undefined && !['open', 'resolved', 'missed'].includes(status)) {
    return next(new AppError('Invalid status value. Must be open, resolved, or missed.', 400, '01'));
  }

  if (assignedAgent !== undefined && assignedAgent !== null && isNaN(Number(assignedAgent))) {
    return next(new AppError('assignedAgent must be a valid number or null.', 400, '01'));
  }

  next();
};

const validateSendMessage = (req, res, next) => {
  const { content, contentType } = req.body;

  if (!content || typeof content !== 'string' || content.trim() === '') {
    return next(new AppError('Message content is required.', 400, '01'));
  }

  if (contentType !== undefined && !['text', 'image', 'file'].includes(contentType)) {
    return next(new AppError('Invalid content type. Must be text, image, or file.', 400, '01'));
  }

  next();
};

module.exports = {
  validateListConversations,
  validateUpdateConversation,
  validateSendMessage
};
