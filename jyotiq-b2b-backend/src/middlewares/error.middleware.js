const { sendError } = require('../common/utils/api-response');

const notFoundMiddleware = (req, res) => {
  return sendError(res, '04', `Route not found: ${req.originalUrl}`, 404, null);
};

const errorMessages = ["Looks like we hit a speed bump","The gears slipped for a moment","Looks like something didn’t work this time"]
const getRandomMessage = (messages = []) => {
  if (!Array.isArray(messages) || !messages.length) {
    return 'Something went wrong.';
  }

  return messages[Math.floor(Math.random() * messages.length)];
};

const errorMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const responseCode = err.responseCode || '99';
  const message = err.message || 'Internal server error.';
  const debugMessage =getRandomMessage(errorMessages) || err.message || 'Internal server error.';

  return sendError(res, responseCode,debugMessage  , statusCode, null,message);
};

module.exports = {
  notFoundMiddleware,
  errorMiddleware
};