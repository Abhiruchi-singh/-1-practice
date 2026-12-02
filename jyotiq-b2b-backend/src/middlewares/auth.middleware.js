const asyncHandler = require('../common/utils/async-handler');
const AppError = require('../common/errors/app-error');
const authService = require('../modules/auth/auth.service');

const authMiddleware = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    throw new AppError('Authorization token is required.', 401, '01');
  }

  const token = authorization.split(' ')[1];
  const decoded = await authService.verifyAccessToken(token);

  req.user = decoded;
  req.accessToken = token;

  next();
});

module.exports = authMiddleware;