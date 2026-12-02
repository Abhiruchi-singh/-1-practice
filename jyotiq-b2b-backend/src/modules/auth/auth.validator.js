const AppError = require('../../common/errors/app-error');

const validateRegister = (req, res, next) => {
  const { fullName, email, password } = req.body;

  if (!fullName || !email || !password) {
    return next(new AppError('fullName, email and password are required.', 400, '01'));
  }

  if (String(password).length < 6) {
    return next(new AppError('Password must be at least 6 characters.', 400, '01'));
  }

  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('email and password are required.', 400, '01'));
  }

  next();
};


const validateForgotPassword = (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new AppError('email is required.', 400, '01'));
  }

  next();
};

const validateVerifyForgotPasswordOtp = (req, res, next) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return next(new AppError('email and otp are required.', 400, '01'));
  }

  next();
};

const validateResetPassword = (req, res, next) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return next(new AppError('email, otp and newPassword are required.', 400, '01'));
  }

  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateVerifyForgotPasswordOtp,
  validateResetPassword
};