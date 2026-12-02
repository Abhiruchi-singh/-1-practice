const express = require('express');
const authController = require('./auth.controller');
const authMiddleware = require('../../middlewares/auth.middleware');
const { validateRegister, validateLogin ,   validateForgotPassword,
  validateVerifyForgotPasswordOtp,
  validateResetPassword } = require('./auth.validator');

const router = express.Router();

router.post('/register', validateRegister, authController.register);
router.post('/login', validateLogin, authController.login);
router.get('/me', authMiddleware, authController.getMyProfile);
router.post('/logout', authMiddleware, authController.logout);
router.post('/forgot-password', validateForgotPassword, authController.forgotPassword);
router.post('/verify-forgot-password-otp', validateVerifyForgotPasswordOtp, authController.verifyForgotPasswordOtp);
router.post('/reset-password', validateResetPassword, authController.resetPassword);



module.exports = router;