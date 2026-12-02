const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const registerUser = async (payload, connection) => {
  const result = await callProcedure(
    'sp_auth_register_user',
    [
      payload.uuid,
      payload.fullName,
      payload.email,
      payload.mobile,
      payload.passwordHash,
      payload.role
    ],
    connection
  );

  return result[0][0] || null;
};

const getUserByEmail = async (email,type='') => {
  const result = await callProcedure('sp_auth_get_user_by_email', [email,type]);
  return result[0][0] || null;
};

const createSession = async (payload, connection) => {
  const result = await callProcedure(
    'sp_auth_create_session',
    [
      payload.sessionUuid,
      payload.userId,
      payload.accessTokenHash,
      payload.loginIp,
      payload.userAgent,
      payload.expiresAt
    ],
    connection
  );

  return result[0][0] || null;
};

const getUserById = async (userId) => {
  const result = await callProcedure('sp_auth_get_user_by_id', [userId]);
  return result[0][0] || null;
};

const logoutSession = async (sessionUuid) => {
  const result = await callProcedure('sp_auth_logout_session', [sessionUuid]);
  return result[0][0] || null;
};

const getActiveSessionByTokenHash = async (tokenHash) => {
  const result = await callProcedure('sp_auth_get_active_session_by_token_hash', [tokenHash]);
  return result[0][0] || null;
};

const insertAuditLog = async (payload, connection) => {
  await callProcedure(
    'sp_audit_log_insert',
    [
      payload.tenantId || null,
      payload.userId || null,
      payload.eventName,
      payload.entityType,
      payload.entityId,
      JSON.stringify(payload.payloadJson || {}),
      payload.ipAddress || null
    ],
    connection
  );
};

const insertOutboxEvent = async (payload, connection) => {
  await callProcedure(
    'sp_outbox_insert_event',
    [
      payload.eventId,
      payload.eventName,
      payload.eventVersion,
      payload.aggregateType,
      payload.aggregateId,
      payload.tenantId || null,
      JSON.stringify(payload.payloadJson || {}),
      JSON.stringify(payload.headersJson || {})
    ],
    connection
  );
};

const upsertForgotPasswordOtp = async (payload, connection) => {
  const result = await callProcedure(
    'sp_auth_upsert_forgot_password_otp',
    [
      payload.userId,
      payload.email,
      payload.otpHash,
      payload.otpExpiresAt
    ],
    connection
  );

  return result[0][0] || null;
};

const getForgotPasswordOtpByUserId = async (userId) => {
  const result = await callProcedure('sp_auth_get_forgot_password_otp_by_user_id', [userId]);
  return result[0][0] || null;
};

const resetPassword = async (payload, connection) => {
  const result = await callProcedure(
    'sp_auth_reset_password',
    [
      payload.userId,
      payload.passwordHash
    ],
    connection
  );

  return result[0][0] || null;
};

const markForgotPasswordOtpUsed = async (payload, connection) => {
  const result = await callProcedure(
    'sp_auth_mark_forgot_password_otp_used',
    [
      payload.userId
    ],
    connection
  );

  return result[0][0] || null;
};

const revokeAllUserSessions = async (payload, connection) => {
  const result = await callProcedure(
    'sp_auth_revoke_all_user_sessions',
    [
      payload.userId
    ],
    connection
  );

  return result[0][0] || null;
};




module.exports = {
  registerUser,
  getUserByEmail,
  createSession,
  getUserById,
  logoutSession,
  getActiveSessionByTokenHash,
  insertAuditLog,
  insertOutboxEvent,
  upsertForgotPasswordOtp,
  getForgotPasswordOtpByUserId,
  resetPassword,
  markForgotPasswordOtpUsed,
  revokeAllUserSessions

};