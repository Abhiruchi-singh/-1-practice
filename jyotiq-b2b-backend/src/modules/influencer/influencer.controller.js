// src/modules/influencer/influencer.controller.js
const svc = require('./influencer.service');

const createInfluencer = async (req, res, next) => {
  try {
    const result = await svc.createInfluencer(
      { ...req.body },
      req.currentUser,
      { ipAddress: req.ip }
    );
    res.json({ responseCode: '00', responseMessage: 'Influencer created.', data: result });
  } catch (err) { next(err); }
};

const assignTenant = async (req, res, next) => {
  try {
    const result = await svc.assignTenant(
      { influencerId: req.params.influencerId, ...req.body },
      req.currentUser,
      { ipAddress: req.ip }
    );
    res.json({ responseCode: '00', responseMessage: 'Tenant assigned.', data: result });
  } catch (err) { next(err); }
};

const listInfluencers = async (req, res, next) => {
  try {
    const result = await svc.listInfluencers(req.query.tenantId, req.query);
    res.json({ responseCode: '00', responseMessage: 'Success.', data: result });
  } catch (err) { next(err); }
};

const createReferralCode = async (req, res, next) => {
  try {
    const result = await svc.createReferralCode(
      { ...req.body },
      req.user,
      { ipAddress: req.ip }
    );
    res.json({ responseCode: '00', responseMessage: 'Referral code created.', data: result });
  } catch (err) { next(err); }
};

const resolveReferralLink = async (req, res, next) => {
  try {
    const result = await svc.resolveReferralLink(req.query.token);
    res.json({ responseCode: '00', responseMessage: 'Link resolved.', data: result });
  } catch (err) { next(err); }
};

const validateReferralCode = async (req, res, next) => {
  try {
    const result = await svc.validateReferralCode({
      code: req.query.code,
      tenantId: req.query.tenantId,
      clientMobile: req.query.clientMobile
    });
    res.json({ responseCode: '00', responseMessage: 'Validation result.', data: result });
  } catch (err) { next(err); }
};

const listReferralCodes = async (req, res, next) => {
  try {
    const result = await svc.listReferralCodes(
      req.query.tenantId,
      req.query,
      req.user
    );
    res.json({ responseCode: '00', responseMessage: 'Success.', data: result });
  } catch (err) { next(err); }
};

const getCommissionSummary = async (req, res, next) => {
  try {
    const result = await svc.getCommissionSummary(
      req.params.influencerId,
      req.query.tenantId || null
    );
    res.json({ responseCode: '00', responseMessage: 'Success.', data: result });
  } catch (err) { next(err); }
};

const getAssignedTenants = async (req, res, next) => {
  try {
    const result = await svc.getAssignedTenants(req.user);
    res.json({
      responseCode: '00',
      responseMessage: 'Assigned tenants fetched successfully.',
      data: result
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createInfluencer,
  assignTenant,
  listInfluencers,
  createReferralCode,
  resolveReferralLink,
  validateReferralCode,
  listReferralCodes,
  getCommissionSummary,
  getAssignedTenants
};