const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const listUsers = async (filters) => {
  const result = await callProcedure(
    'sp_user_list',
    [
      filters.status || null,
      filters.role || null
    ]
  );

  return result[0] || [];
};

const getAllContries = async (filters) => {
  const result = await callProcedure(
    'get_all_country_master',
    []
  );

  return result[0] || [];
};

const getUserById = async (userId) => {
  const result = await callProcedure(
    'sp_user_get_by_id',
    [userId]
  );

  return result[0][0] || null;
};

const assignClient = async (payload, connection) => {
  const result = await callProcedure(
    'sp_user_assign_client',
    [
      payload.userId,
      payload.clientNumber,
      payload.clientName,
      payload.createdBy
    ],
    connection
  );

  return result[0][0] || null;
};

const updateLanguage = async (payload, connection) => {
  const result = await callProcedure(
    'sp_user_update_language',
    [
      payload.userId,
      payload.language
    ],
    connection
  );

  return result[0][0] || null;
};

const getAssignedClients = async (userId) => {
  const result = await callProcedure(
    'sp_user_get_assigned_clients',
    [userId]
  );

  return result[0] || [];
};

module.exports = {
  listUsers,
  getUserById,
  assignClient,
  getAssignedClients,
  updateLanguage,
  getAllContries
};