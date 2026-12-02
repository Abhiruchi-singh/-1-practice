const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const svc = require('./astrologer.service');

const createAstrologer = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.createAstrologer(req.body, req.user, { ipAddress: req.ip }), 'Astrologer created successfully.', 201));

const listAstrologers = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.listAstrologers(Number(req.params.tenantId), req.query), 'Request successful.', 200));

const getAstrologerById = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.getAstrologerById(Number(req.params.userId)), 'Request successful.', 200));

const updateAstrologer = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.updateAstrologer({ userId: Number(req.params.userId), ...req.body }, req.user, { ipAddress: req.ip }), 'Astrologer updated successfully.', 200));

const updateAstrologerStatus = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.updateAstrologerStatus(Number(req.params.userId), req.body.status, req.user, { ipAddress: req.ip }), 'Status updated successfully.', 200));

const deleteAstrologer = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.deleteAstrologer(Number(req.params.userId), req.user, { ipAddress: req.ip }), 'Astrologer deleted successfully.', 200));

const getAstrologerServices = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.getAstrologerServices(Number(req.params.userId)), 'Request successful.', 200));

module.exports = {
  createAstrologer, listAstrologers, getAstrologerById,
  updateAstrologer, updateAstrologerStatus, deleteAstrologer,
  getAstrologerServices
};