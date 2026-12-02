// src/modules/influencer/influencer.repository.js
const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const createInfluencer = async (payload, connection) => {
    const result = await callProcedure('sp_influencer_create', [
        payload.userId,
        payload.bio || null,
        payload.socialHandle || null
    ], connection);
    return result[0][0] || null;
};

const assignTenant = async (payload, connection) => {
    const result = await callProcedure('sp_influencer_tenant_assign', [
        payload.influencerId,
        payload.tenantId,
        payload.commissionType || 'PERCENTAGE',
        payload.commissionValue || 0
    ], connection);
    return result[0][0] || null;
};

const listInfluencers = async (tenantId, status) => {
    const result = await callProcedure('sp_influencer_list', [
        tenantId,
        status || null
    ]);
    return result[0] || [];
};

const createReferralCode = async (payload, connection) => {
    const result = await callProcedure('sp_referral_code_create', [
        payload.influencerId,
        payload.tenantId,
        payload.code,
        payload.discountType,
        payload.discountValue,
        payload.maxDiscountCap || null,
        payload.usageLimit || null,
        payload.perCustomerLimit || 1,
        payload.validFrom || null,
        payload.validUntil || null,
        payload.createdByRole,
        payload.createdBy
    ], connection);
    return result[0][0] || null;
};

const createReferralLink = async (payload, connection) => {
    const result = await callProcedure('sp_referral_link_create', [
        payload.referralCodeId,
        payload.token,
        payload.expiresAt || null,
        payload.linkUrl || null,
        payload.qrUrl || null
    ], connection);
    return result[0][0] || null;
};

const resolveReferralLink = async (token) => {
    const result = await callProcedure('sp_referral_link_resolve', [token]);
    return result[0][0] || null;
};

const validateReferralCode = async (code, tenantId, clientMobile) => {
    const result = await callProcedure('sp_referral_code_validate', [
        code,
        tenantId,
        clientMobile
    ]);
    return result[0][0] || null;
};

const recordReferralUsage = async (payload, connection) => {
    console.log("3.1");
    const result = await callProcedure('sp_referral_usage_record', [
        payload.referralCodeId,
        payload.orderId,
        payload.tenantId,
        payload.clientMobile,
        payload.discountGiven,
        payload.commissionAmount
    ], connection);
    console.log("3.2");

    console.log(result[0]);

    return result[0][0] || null;
};

const listReferralCodes = async (tenantId, influencerId, status) => {
    const result = await callProcedure('sp_referral_code_list', [
        tenantId,
        influencerId || null,
        status || null
    ]);
    return result[0] || [];
};

const getCommissionSummary = async (influencerId, tenantId) => {
    const result = await callProcedure('sp_influencer_commission_summary', [
        influencerId,
        tenantId || null
    ]);
    return result[0] || [];
};

const getInfluencerByUserId = async (userId) => {
    const result = await callProcedure('sp_influencer_get_by_user', [userId]);
    return result[0][0] || null;
};

const getAssignedTenantsByUserId = async (userId) => {
  const result = await callProcedure('sp_influencer_assigned_tenants_by_user', [
    userId
  ]);
  return result[0] || [];
};

module.exports = {
    createInfluencer,
    assignTenant,
    listInfluencers,
    createReferralCode,
    createReferralLink,
    resolveReferralLink,
    validateReferralCode,
    recordReferralUsage,
    listReferralCodes,
    getCommissionSummary,
    getInfluencerByUserId,
    getAssignedTenantsByUserId
};