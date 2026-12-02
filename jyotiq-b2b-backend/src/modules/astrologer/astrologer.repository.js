const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const createAstrologer = async (payload, connection) => {
  const result = await callProcedure('sp_astrologer_create', [
    payload.tenantId,
    payload.fullName,
    payload.email,
    payload.mobile,
    payload.passwordHash,
    payload.displayName || null,
    payload.bio || null,
    payload.experienceYears || 0,
    payload.profileImage || null,
    payload.languages || null,
    payload.specializations || null,
    payload.createdBy
  ], connection);
  return result[0][0] || null;
};

const listAstrologers = async (tenantId, status) => {
  const result = await callProcedure('sp_astrologer_list', [tenantId, status || null]);
  return result[0] || [];
};

const getAstrologerById = async (userId) => {
  const result = await callProcedure('sp_astrologer_get_by_id', [userId]);
  return result[0][0] || null;
};

const updateAstrologer = async (payload, connection) => {
  const result = await callProcedure('sp_astrologer_update', [
    payload.userId,
    payload.fullName,
    payload.mobile,
    payload.displayName || null,
    payload.bio || null,
    payload.experienceYears || 0,
    payload.profileImage || null,
    payload.languages || null,
    payload.specializations || null,
    payload.status
  ], connection);
  return result[0][0] || null;
};

const updateAstrologerStatus = async (userId, status, connection) => {
  const result = await callProcedure('sp_astrologer_update_status', [userId, status], connection);
  return result[0][0] || null;
};

const deleteAstrologer = async (userId, connection) => {
  const result = await callProcedure('sp_astrologer_delete', [userId], connection);
  return result[0][0] || null;
};

const getAstrologerServices = async (userId) => {
  const result = await callProcedure('sp_astrologer_get_services', [userId]);
  return result[0] || [];
};

module.exports = {
  createAstrologer,
  listAstrologers,
  getAstrologerById,
  updateAstrologer,
  updateAstrologerStatus,
  deleteAstrologer,
  getAstrologerServices
};