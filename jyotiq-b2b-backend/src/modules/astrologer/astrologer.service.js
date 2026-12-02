const bcrypt = require('bcryptjs');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const repo = require('./astrologer.repository');
const authRepository = require('../auth/auth.repository');

const createAstrologer = async (payload, currentUser, meta) => {
  // Check if email already exists (reuse your existing auth check)
  const existing = await authRepository.getUserByEmail(payload.email);
  if (existing) throw new AppError('Email is already registered.', 409, '09');

  const passwordHash = await bcrypt.hash(payload.password, 10);

  return withTransaction(async (connection) => {
    const astrologer = await repo.createAstrologer({
      tenantId: payload.tenantId,
      fullName: payload.fullName,
      email: payload.email,
      mobile: payload.mobile,
      passwordHash,
      displayName: payload.displayName || null,
      bio: payload.bio || null,
      experienceYears: payload.experienceYears || 0,
      profileImage: payload.profileImage || null,
      languages: payload.languages || null,       // "Hindi,English"
      specializations: payload.specializations || null, // "Vedic,Tarot"
      createdBy: currentUser.userId
    }, connection);

    await authRepository.insertAuditLog({
      userId: currentUser.userId,
      eventName: 'astrologer.created',
      entityType: 'ASTROLOGER',
      entityId: String(astrologer.user_id),
      payloadJson: { fullName: astrologer.full_name, email: payload.email },
      ipAddress: meta.ipAddress
    }, connection);

    return astrologer;
  });
};

const listAstrologers = async (tenantId, query) => {
  return repo.listAstrologers(tenantId, query.status || null);
};

const getAstrologerById = async (userId) => {
  const astrologer = await repo.getAstrologerById(userId);
  if (!astrologer) throw new AppError('Astrologer not found.', 404, '04');
  return astrologer;
};

const updateAstrologer = async (payload, currentUser, meta) => {
  const existing = await repo.getAstrologerById(payload.userId);
  if (!existing) throw new AppError('Astrologer not found.', 404, '04');

  return withTransaction(async (connection) => {
    const updated = await repo.updateAstrologer({
      userId: payload.userId,
      fullName: payload.fullName,
      mobile: payload.mobile,
      displayName: payload.displayName || null,
      bio: payload.bio || null,
      experienceYears: payload.experienceYears || 0,
      profileImage: payload.profileImage || null,
      languages: payload.languages || null,
      specializations: payload.specializations || null,
      status: payload.status || existing.status
    }, connection);

    await authRepository.insertAuditLog({
      userId: currentUser.userId,
      eventName: 'astrologer.updated',
      entityType: 'ASTROLOGER',
      entityId: String(payload.userId),
      payloadJson: { fullName: payload.fullName },
      ipAddress: meta.ipAddress
    }, connection);

    return updated;
  });
};

const updateAstrologerStatus = async (userId, status, currentUser, meta) => {
  const VALID = ['ACTIVE', 'INACTIVE', 'SUSPENDED'];
  if (!VALID.includes(status)) throw new AppError('Invalid status.', 400, '01');

  const existing = await repo.getAstrologerById(userId);
  if (!existing) throw new AppError('Astrologer not found.', 404, '04');

  return withTransaction(async (connection) => {
    await repo.updateAstrologerStatus(userId, status, connection);

    await authRepository.insertAuditLog({
      userId: currentUser.userId,
      eventName: 'astrologer.status_updated',
      entityType: 'ASTROLOGER',
      entityId: String(userId),
      payloadJson: { status },
      ipAddress: meta.ipAddress
    }, connection);

    return { userId, status };
  });
};

const deleteAstrologer = async (userId, currentUser, meta) => {
  const existing = await repo.getAstrologerById(userId);
  if (!existing) throw new AppError('Astrologer not found.', 404, '04');

  return withTransaction(async (connection) => {
    await repo.deleteAstrologer(userId, connection);

    await authRepository.insertAuditLog({
      userId: currentUser.userId,
      eventName: 'astrologer.deleted',
      entityType: 'ASTROLOGER',
      entityId: String(userId),
      payloadJson: {},
      ipAddress: meta.ipAddress
    }, connection);

    return { userId };
  });
};

const getAstrologerServices = async (userId) => {
  await getAstrologerById(userId); // existence check
  return repo.getAstrologerServices(userId);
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