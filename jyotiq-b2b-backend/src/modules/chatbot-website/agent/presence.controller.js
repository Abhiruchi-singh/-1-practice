const asyncHandler = require('../../../common/utils/async-handler');
const { sendSuccess } = require('../../../common/utils/api-response');
const presenceService = require('./presence.service');

const getOnlineAgents = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const agents = await presenceService.getOnlineAgents(tenantId);
  return sendSuccess(res, agents, 'Online agents retrieved successfully.', 200);
});

module.exports = {
  getOnlineAgents
};
