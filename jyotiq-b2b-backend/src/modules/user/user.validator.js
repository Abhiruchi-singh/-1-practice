const AppError = require('../../common/errors/app-error');

const validateAssignClients = (req, res, next) => {
  const { userId, clients } = req.body;

  if (!userId || Number.isNaN(Number(userId))) {
    return next(new AppError('userId must be a valid number.', 400, '01'));
  }

  if (!Array.isArray(clients) || clients.length === 0) {
    return next(new AppError('clients must be a non-empty array.', 400, '01'));
  }

  for (const client of clients) {
    if (!client.clientNumber || !String(client.clientNumber).trim()) {
      return next(new AppError('clientNumber is required for each client.', 400, '01'));
    }

    if (!client.clientName || !String(client.clientName).trim()) {
      return next(new AppError('clientName is required for each client.', 400, '01'));
    }
  }

  next();
};

module.exports = {
  validateAssignClients
};