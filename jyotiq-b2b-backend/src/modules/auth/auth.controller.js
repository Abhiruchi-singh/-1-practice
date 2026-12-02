const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const authService = require('./auth.service');

const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body, {
    ipAddress: req.ip
  });

  const verificationLink = ""; //  `${env.appUrl}/api/auth/verify-email?token=${verificationToken}`;

  if (false && req.emailService) {
    await req.emailService.sendVerifyEmail({
      to: user.email,
      verificationLink,
      userFullName: user.fullName || user.name || 'User'
    });
  }

  return sendSuccess(res, user, 'User registered successfully.', 201);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body, {
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'] || null
  });

  

  return sendSuccess(res, result, 'Login successful.', 200);
});

const getMyProfile = asyncHandler(async (req, res) => {
  const user = await authService.getMyProfile(req.user.userId);
  return sendSuccess(res, user, 'Request successful.', 200);
});

const logout = asyncHandler(async (req, res) => {
  const result = await authService.logout(req.user.sessionUuid);
  return sendSuccess(res, result, 'Logout successful.', 200);
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body, {
    ipAddress: req.ip
  }, req.emailService);

  return sendSuccess(res, result, 'If the email exists, OTP has been sent successfully.', 200);
});

const verifyForgotPasswordOtp = asyncHandler(async (req, res) => {
  const result = await authService.verifyForgotPasswordOtp(req.body, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'OTP verified successfully.', 200);
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Password reset successful.', 200);
});


module.exports = {
  register,
  login,
  getMyProfile,
  logout,
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword
};