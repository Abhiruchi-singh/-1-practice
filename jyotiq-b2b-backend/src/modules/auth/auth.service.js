const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const env = require('../../config/env');
const AppError = require('../../common/errors/app-error');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const authRepository = require('./auth.repository');
const coreSsoRepository = require('../core-sso/core-sso.repository');
const coreSsoOidc = require('../core-sso/core-sso.oidc');
const tenantRepository = require('../tenant/tenant.repository');

const getTokenHash = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// responseCode the frontend reads to send the person to "Continue with Finance" instead.
const FINANCE_LOGIN_REQUIRED = 'CS';

/**
 * A Grovit user linked to a Finance / Pandit Sathi account has no Grovit password: their one
 * password lives in Core. Grovit's password login, signup and reset all send them to Core.
 */
const assertNotFinanceLinked = async (user) => {
  if (!user || !(await coreSsoRepository.getLinkByUser(user.id))) return;
  throw new AppError(
    'This email uses your Finance / Pandit Sathi login. Use "Business Login".',
    409,
    FINANCE_LOGIN_REQUIRED
  );
};

const register = async (payload, meta) => {
  const existingUser = await authRepository.getUserByEmail(payload.email);
  if (existingUser) {
    await assertNotFinanceLinked(existingUser);
    throw new AppError('Email already exists.', 409, '01');
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);

  const user = await withTransaction(async (connection) => {
    const createdUser = await authRepository.registerUser(
      {
        uuid: uuidv4(),
        fullName: payload.fullName,
        email: payload.email,
        mobile: payload.mobile || null,
        passwordHash,
        role: payload.role || "admin"
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: createdUser.id,
        eventName: 'auth.registered',
        entityType: 'USER',
        entityId: String(createdUser.id),
        payloadJson: {
          email: createdUser.email
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'auth.registered.v1',
        eventVersion: 1,
        aggregateType: 'USER',
        aggregateId: String(createdUser.id),
        payloadJson: {
          userId: createdUser.id,
          email: createdUser.email,
          fullName: createdUser.full_name
        },
        headersJson: {}
      },
      connection
    );

    return createdUser;
  });

  return user;
};

const login = async (payload, meta) => {
  const loginRole = payload.loginRole == 'influencer' ? 'influencer' : "";
  const user = await authRepository.getUserByEmail(payload.email, loginRole);


  if (!user) {
    throw new AppError('Invalid email or password.', 401, '01');
  }

  if (user.status !== 'ACTIVE') {
    throw new AppError('User is not active.', 403, '01');
  }

  await assertNotFinanceLinked(user);

  const isPasswordValid = await bcrypt.compare(payload.password, user.password_hash);

  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401, '01');
  }

  const { sessionUuid, ...result } = await startSession(user, meta, loginRole);
  return result;
};

/**
 * Creates a Grovit session for an already-authenticated user and returns the login response.
 * Shared by password login and "Sign in with Finance" (core-sso), so both return the same shape.
 * `user` is a row from sp_auth_get_user_by_email.
 */
const startSession = async (user, meta, loginRole = '', { method = 'password' } = {}) => {
  const sessionUuid = uuidv4();

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    sessionUuid
  };

  const accessToken = jwt.sign(tokenPayload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });

  const tokenHash = getTokenHash(accessToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await withTransaction(async (connection) => {
    await authRepository.createSession(
      {
        sessionUuid,
        userId: user.id,
        accessTokenHash: tokenHash,
        loginIp: meta.ipAddress,
        userAgent: meta.userAgent,
        expiresAt
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: user.id,
        eventName: 'auth.logged_in',
        entityType: 'USER_SESSION',
        entityId: sessionUuid,
        payloadJson: {
          email: user.email,
          method
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'auth.logged_in.v1',
        eventVersion: 1,
        aggregateType: 'USER',
        aggregateId: String(user.id),
        payloadJson: {
          userId: user.id,
          sessionUuid,
          email: user.email
        },
        headersJson: {}
      },
      connection
    );
  });

  let access = [
    {
      "moduleName": "Dashboard",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "DASHBOARD"
    },
    {
      "moduleName": "CRM",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "CRM"
    },
    {
      "moduleName": "Whatsapp",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "WHATSAPP"
    },
    {
      "moduleName": "Email",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "Email"
    },
    {
      "moduleName": "Bookings",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "BOOKINGS"
    },
    {
      "moduleName": "Grov Bot",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "GROVBOT"
    },
    {
      "moduleName": "Meta Ads",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "META ADS"
    },
    {
      "moduleName": "Reviews",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "REVIEWS"
    },
    {
      "moduleName": "Content",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "CONTENT"
    },
    {
      "moduleName": "Catalogue",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "CATALOGUE"
    },
    {
      "moduleName": "Analytics",
      "isVisible": true,
      "accessType": "full",
      "accessCode": "ANALYTICS"
    }
  ];

  if (user.role == "staff" || user.role == "operation") {
    access = [
      {
        "moduleName": "Dashboard",
        "isVisible": true,
        "accessType": "view",
        "accessCode": "DASHBOARD"
      },
      {
        "moduleName": "CRM",
        "isVisible": true,
        "accessType": "full",
        "accessCode": "CRM"
      },
      {
        "moduleName": "Whatsapp",
        "isVisible": false,
        "accessType": "full",
        "accessCode": "WHATSAPP"
      },
      {
        "moduleName": "Email",
        "isVisible": false,
        "accessType": "full",
        "accessCode": "Email"
      },
      {
        "moduleName": "Bookings",
        "isVisible": true,
        "accessType": "view",
        "accessCode": "BOOKINGS"
      },
      {
        "moduleName": "Grov Bot",
        "isVisible": false,
        "accessType": "full",
        "accessCode": "GROVBOT"
      },
      {
        "moduleName": "Meta Ads",
        "isVisible": false,
        "accessType": "full",
        "accessCode": "META ADS"
      },
      {
        "moduleName": "Reviews",
        "isVisible": false,
        "accessType": "full",
        "accessCode": "REVIEWS"
      },
      {
        "moduleName": "Content",
        "isVisible": false,
        "accessType": "full",
        "accessCode": "CONTENT"
      },
      {
        "moduleName": "Catalogue",
        "isVisible": true,
        "accessType": "view",
        "accessCode": "CATALOGUE"
      },
      {
        "moduleName": "Analytics",
        "isVisible": false,
        "accessType": "full",
        "accessCode": "ANALYTICS"
      }
    ];
  }

  if(loginRole=='influencer'){
    user.prmoto_id = undefined;
    user.karmeq_id = undefined;
    access = undefined;

  }

  // Which billing rulebook this account follows: CORE tenants are billed by the
  // Core platform (hide Grovit purchases), DIRECT tenants use Grovit billing.
  // Never let a lookup failure change the login response shape or block sign-in.
  let tenantSource = 'DIRECT';
  try {
    tenantSource = await tenantRepository.getOwnedTenantSource(user.id);
  } catch (error) {
    console.warn('startSession: tenant source lookup failed:', error.message);
  }

  return {
    sessionUuid,
    accessToken,
    user: {
      id: user.id,
      uuid: user.uuid,
      fullName: user.full_name,
      email: user.email,
      mobile: user.mobile,
      status: user.status,
      tenantSource,
      isCoreTenant: tenantSource === 'CORE',
      prmoto_id: user.prmoto_id,
      karmeq_id: user.karmeq_id,
      prmoto_access_token: null,
      karmeq_access_username: user.karmeq_access_username,
      karmeq_access_password: user.karmeq_access_password,
      role: user.role,
      rbac_access: access
    }
  };
};

const getMyProfile = async (userId) => {
  const user = await authRepository.getUserById(userId);

  if (!user) {
    throw new AppError('User not found.', 404, '04');
  }

  return {
    id: user.id,
    uuid: user.uuid,
    fullName: user.full_name,
    email: user.email,
    mobile: user.mobile,
    status: user.status,
    emailVerified: Boolean(user.email_verified),
    language: user.language
  };
};

const logout = async (sessionUuid) => {
  if (!sessionUuid) {
    throw new AppError('Invalid session.', 401, '01');
  }

  await authRepository.logoutSession(sessionUuid);

  // A session started through Core's central login also signs the person out of Core,
  // and with it every other app (Finance panel, Pandit Sathi). The frontend follows coreLogoutUrl.
  let coreLogoutUrl;
  if (coreSsoOidc.isEnabled()) {
    try {
      const ssoSession = await coreSsoRepository.getSsoSession(sessionUuid);
      // Mobile sessions keep no id_token: the app signs out of Core itself.
      if (ssoSession && ssoSession.id_token) {
        coreLogoutUrl = await coreSsoOidc.buildLogoutUrl(ssoSession.id_token);
      }
    } catch (error) {
      console.error('core-sso: could not build Core logout URL', error.message);
    }
  }

  return {
    loggedOut: true,
    ...(coreLogoutUrl ? { coreLogoutUrl } : {})
  };
};

const verifyAccessToken = async (token) => {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const tokenHash = getTokenHash(token);

    const session = await authRepository.getActiveSessionByTokenHash(tokenHash);

    if (!session) {
      throw new AppError('Session expired or revoked.', 401, '01');
    }

    return decoded;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired token.', 401, '01');
  }
};

const generateOtp = () => {
  return String(Math.floor(100000 + Math.random() * 900000));
};

const getOtpHash = (email, otp) => {
  return crypto.createHash('sha256').update(`${email}:${otp}`).digest('hex');
};

const forgotPassword = async (payload, meta, emailService) => {
  const user = await authRepository.getUserByEmail(payload.email);

  if (!user) {
    return {
      otpSent: true
    };
  }

  await assertNotFinanceLinked(user);

  const otp = generateOtp();
  const otpHash = getOtpHash(payload.email, otp);
  const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await withTransaction(async (connection) => {
    await authRepository.upsertForgotPasswordOtp(
      {
        userId: user.id,
        email: user.email,
        otpHash,
        otpExpiresAt
      },
      connection
    );

    await authRepository.insertAuditLog(
      {
        userId: user.id,
        eventName: 'auth.forgot_password_requested',
        entityType: 'USER',
        entityId: String(user.id),
        payloadJson: {
          email: user.email
        },
        ipAddress: meta.ipAddress
      },
      connection
    );
  });

  if (emailService) {
    await emailService.sendForgotPasswordOtpEmail({
      to: user.email,
      otp,
      userFullName: user.full_name || 'User'
    });
  }

  return {
    otpSent: true
  };
};

const verifyForgotPasswordOtp = async (payload, meta) => {
  const user = await authRepository.getUserByEmail(payload.email);

  if (!user) {
    throw new AppError('Invalid OTP.', 400, '01');
  }

  const forgotPasswordRequest = await authRepository.getForgotPasswordOtpByUserId(user.id);

  if (!forgotPasswordRequest) {
    throw new AppError('OTP not found or expired.', 400, '01');
  }

  if (forgotPasswordRequest.is_used) {
    throw new AppError('OTP already used.', 400, '01');
  }

  if (new Date(forgotPasswordRequest.expires_at) < new Date()) {
    throw new AppError('OTP expired.', 400, '01');
  }

  const otpHash = getOtpHash(payload.email, payload.otp);

  if (otpHash !== forgotPasswordRequest.otp_hash) {
    throw new AppError('Invalid OTP.', 400, '01');
  }

  await authRepository.insertAuditLog(
    {
      userId: user.id,
      eventName: 'auth.forgot_password_otp_verified',
      entityType: 'USER',
      entityId: String(user.id),
      payloadJson: {
        email: user.email
      },
      ipAddress: meta.ipAddress
    }
  );

  return {
    verified: true
  };
};

const resetPassword = async (payload, meta) => {
  const user = await authRepository.getUserByEmail(payload.email);

  if (!user) {
    throw new AppError('Invalid request.', 400, '01');
  }

  const forgotPasswordRequest = await authRepository.getForgotPasswordOtpByUserId(user.id);

  if (!forgotPasswordRequest) {
    throw new AppError('OTP not found or expired.', 400, '01');
  }

  if (forgotPasswordRequest.is_used) {
    throw new AppError('OTP already used.', 400, '01');
  }

  if (new Date(forgotPasswordRequest.expires_at) < new Date()) {
    throw new AppError('OTP expired.', 400, '01');
  }

  const otpHash = getOtpHash(payload.email, payload.otp);

  if (otpHash !== forgotPasswordRequest.otp_hash) {
    throw new AppError('Invalid OTP.', 400, '01');
  }

  const passwordHash = await bcrypt.hash(payload.newPassword, 10);

  await withTransaction(async (connection) => {
    await authRepository.resetPassword(
      {
        userId: user.id,
        passwordHash
      },
      connection
    );

    await authRepository.markForgotPasswordOtpUsed(
      {
        userId: user.id
      },
      connection
    );
    /*
    await authRepository.revokeAllUserSessions(
      {
        userId: user.id
      },
      connection
    );
    */

    await authRepository.insertAuditLog(
      {
        userId: user.id,
        eventName: 'auth.password_reset_completed',
        entityType: 'USER',
        entityId: String(user.id),
        payloadJson: {
          email: user.email
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    await authRepository.insertOutboxEvent(
      {
        eventId: uuidv4(),
        eventName: 'auth.password_reset_completed.v1',
        eventVersion: 1,
        aggregateType: 'USER',
        aggregateId: String(user.id),
        payloadJson: {
          userId: user.id,
          email: user.email
        },
        headersJson: {}
      },
      connection
    );
  });

  return {
    passwordReset: true
  };
};




module.exports = {
  register,
  login,
  startSession,
  getMyProfile,
  logout,
  verifyAccessToken,
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword

};