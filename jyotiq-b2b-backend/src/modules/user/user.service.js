const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const userRepository = require('./user.repository');
const authRepository = require('../auth/auth.repository');
const prmotoService = require('../../integrations/products/prmoto.service');
const { decodeCurrencySymbol } = require('../../common/utils/emoji-helper');

const listUsers = async (query) => {
  return userRepository.listUsers({
    status: query.status || null,
    role: query.role || null
  });
};

const getAllContries = async (query) => {
  const countries = await userRepository.getAllContries();

  return countries.map(c=>{
    return {
      ...c,
      currency_symbol : decodeCurrencySymbol(c.currency_symbol_b64)
    }
  })
};

const getUserById = async (userId) => {
  const user = await userRepository.getUserById(userId);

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
    createdAt: user.created_at,
    updatedAt: user.updated_at
  };
};

const assignClients = async (payload, currentUser, meta) => {
  if (!payload.clients || payload.clients.length === 0) {
    throw new AppError('No clients provided.', 400, '01');
  }

  return withTransaction(async (connection) => {
    const assigned = [];

    for (const client of payload.clients) {
      const row = await userRepository.assignClient(
        {
          userId: payload.userId,
          clientNumber: client.clientNumber,
          clientName: client.clientName,
          createdBy: currentUser.userId
        },
        connection
      );

      assigned.push(row);
    }

    await authRepository.insertAuditLog(
      {
        userId: currentUser.userId,
        eventName: 'user.clients_assigned',
        entityType: 'USER',
        entityId: String(payload.userId),
        payloadJson: {
          userId: payload.userId,
          assignedCount: assigned.length
        },
        ipAddress: meta.ipAddress
      },
      connection
    );

    return {
      userId: payload.userId,
      assignedCount: assigned.length,
      clients: assigned
    };
  });
};

const updateLanguage = async (payload, currentUser, meta) => {
  return withTransaction(async (connection) => {
     const row = await userRepository.updateLanguage(
        {
          userId: currentUser.userId,
          language: payload.language
        },
        connection
      );

    return {
      userId: currentUser.userId
    };
  });
};

const getAllCustomers = async (payload, currentUser, meta) => {
   const row = await prmotoService.getCustomers("A1001",payload.pageIndex,payload.recordPerPage);

    return {customers: row.data,metadata:row.metadata};
};

const getAssignedClients = async (userId) => {
  return userRepository.getAssignedClients(userId);
};

module.exports = {
  listUsers,
  getUserById,
  assignClients,
  getAssignedClients,
  updateLanguage,
  getAllContries,
  getAllCustomers
};