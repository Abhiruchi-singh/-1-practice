const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const userService = require('./user.service');

const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(req.query);

  return sendSuccess(res, result, 'Request successful.', 200);
});

const getAllContries = asyncHandler(async (req, res) => {
  const result = await userService.getAllContries();

  return sendSuccess(res, result, 'Request successful.', 200);
});



const getUserById = asyncHandler(async (req, res) => {
  const result = await userService.getUserById(Number(req.params.userId));

  return sendSuccess(res, result, 'Request successful.', 200);
});

const assignClients = asyncHandler(async (req, res) => {
  const result = await userService.assignClients(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Clients assigned successfully.', 200);
});

const getAllCustomers = asyncHandler(async (req, res) => {
  const result = await userService.getAllCustomers(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Customers fetched successfully.', 200);
});

const updateLanguage = asyncHandler(async (req, res) => {
  const result = await userService.updateLanguage(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Language Updated Successfully.', 200);
});

const getAssignedClients = asyncHandler(async (req, res) => {
  const result = await userService.getAssignedClients(
    Number(req.params.userId)
  );

  return sendSuccess(res, result, 'Request successful.', 200);
});

module.exports = {
  listUsers,
  getUserById,
  assignClients,
  getAssignedClients,
  updateLanguage,
  getAllContries,
  getAllCustomers
};