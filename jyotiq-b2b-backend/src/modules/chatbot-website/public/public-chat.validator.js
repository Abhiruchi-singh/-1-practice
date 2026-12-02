const AppError = require('../../../common/errors/app-error');

const validateRegisterVisitor = (req, res, next) => {
  const { email, name } = req.body;

  if (email !== undefined) {
    if (typeof email !== 'string' || email.trim() === '') {
      return next(new AppError('Email must be a valid non-empty string.', 400, '01'));
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return next(new AppError('Invalid email format.', 400, '01'));
    }
  }

  if (name !== undefined && (typeof name !== 'string' || name.trim() === '')) {
    return next(new AppError('Name must be a valid non-empty string.', 400, '01'));
  }

  next();
};

const validateStartConversation = (req, res, next) => {
  const { visitorUuid } = req.params;

  if (!visitorUuid || typeof visitorUuid !== 'string' || visitorUuid.length !== 36) {
    return next(new AppError('Invalid Visitor UUID format.', 400, '01'));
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
  validateRegisterVisitor,
  validateStartConversation,
  validateSendMessage
};
