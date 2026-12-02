// src/modules/influencer/influencer.service.js
const crypto = require('crypto');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const repo = require('./influencer.repository');
const authRepository = require('../auth/auth.repository');
const cdnService = require('../../integrations/cdn/cdn.service');

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// ── Generate URL-safe token ───────────────────────────────────────────────
// const _generateToken = () => crypto.randomBytes(48).toString('hex'); // 96-char hex
const _generateToken = () => crypto.randomBytes(4).toString('hex'); // 8-character hex string

// ── Calculate referral discount ───────────────────────────────────────────
const _calcReferralDiscount = ({ discountType, discountValue, maxDiscountCap, orderAmount }) => {
    let discount = 0;

    if (discountType === 'PERCENTAGE') {
        discount = round2((Number(orderAmount) * Number(discountValue)) / 100);
        if (maxDiscountCap != null) {
            discount = Math.min(discount, Number(maxDiscountCap));
        }
    } else if (discountType === 'FLAT' || discountType === 'FIXED') {
        discount = round2(Math.min(Number(discountValue), Number(orderAmount)));
    }

    return round2(discount);
};

// ── Calculate commission earned by influencer ─────────────────────────────
const _calcCommission = ({ commissionType, commissionValue, orderAmount }) => {
    if (commissionType === 'PERCENTAGE') {
        return round2((Number(orderAmount) * Number(commissionValue)) / 100);
    }
    if (commissionType === 'FLAT' || commissionType === 'FIXED') {
        return round2(Number(commissionValue));
    }
    return 0;
};

// ── Create influencer ─────────────────────────────────────────────────────
const createInfluencer = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const influencer = await repo.createInfluencer(payload, connection);
        if (!influencer) throw new AppError('Failed to create influencer.', 500, '50');
        return influencer;
    });
};

// ── Assign influencer to tenant ───────────────────────────────────────────
const assignTenant = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const mapping = await repo.assignTenant(payload, connection);
        if (!mapping) throw new AppError('Failed to assign tenant.', 500, '50');
        return mapping;
    });
};

// ── List influencers for a tenant ─────────────────────────────────────────
const listInfluencers = async (tenantId, query) => {
    return repo.listInfluencers(tenantId, query.status || null);
};

// ── Create referral code + auto-generate link ─────────────────────────────
const createReferralCode = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {

        const influencer = await repo.getInfluencerByUserId(payload.influencerId);

        let influencerId = influencer.id;

        if (!influencerId) throw new AppError('influencerId is required.', 400, '40');

        const code = await repo.createReferralCode({
            ...payload,
            influencerId,
            code: payload.code || _generateCode(),
            createdByRole: 'influencer', // currentUser.role === 'influencer' ? 'INFLUENCER' : 'TENANT',
            createdBy: currentUser.userId
        }, connection);

        if (!code) throw new AppError('Failed to create referral code.', 500, '50');

        // Auto-generate one referral link per code
        const token = _generateToken();
        const expiresAt = payload.validUntil
            ? new Date(payload.validUntil + 'T23:59:59')
            : null;


        const baseUrl = process.env.CATALOG_BASE_URL || 'https://catalog.grovit.ai';
        const referralUrl = `${baseUrl}/generic?token=${token}`;

        const qrResponse = await cdnService.generateQr({ text: referralUrl });

        const link = await repo.createReferralLink({
            referralCodeId: code.id,
            token,
            expiresAt: expiresAt ? expiresAt.toISOString().slice(0, 19).replace('T', ' ') : null,
            linkUrl: referralUrl,
            qrUrl: qrResponse.url
        }, connection);


        return { ...code, link: { ...link, referral_url: referralUrl, qr_link: qrResponse.url } };
    });
};

// ── Generate short uppercase code if not provided ─────────────────────────
const _generateCode = () => {
    return crypto.randomBytes(4).toString('hex').toUpperCase();
};

// ── Resolve referral link (public endpoint, no auth) ─────────────────────
const resolveReferralLink = async (token) => {
    if (!token) throw new AppError('Token is required.', 400, '40');

    const resolved = await repo.resolveReferralLink(token);
    if (!resolved) throw new AppError('Referral link not found.', 404, '04');

    const isLinkExpired = resolved.link_status !== 'ACTIVE';
    const isCodeExpired = resolved.code_status !== 'ACTIVE';

    return {
        valid: !isLinkExpired && !isCodeExpired,
        linkStatus: resolved.link_status,
        codeStatus: resolved.code_status,
        expired: isLinkExpired || isCodeExpired,
        referralCodeId: resolved.referral_code_id,
        code: resolved.code,
        tenantId: resolved.tenant_id,
        discountType: resolved.discount_type,
        discountValue: resolved.discount_value,
        maxDiscountCap: resolved.max_discount_cap,
        validUntil: resolved.valid_until,
        expiresAt: resolved.expires_at,
        tenant: {
            tenantId: resolved.tenant_id,
            tenantName: resolved.tenant_name,
            tenantSlug: resolved.tenant_slug,
            tenantStatus: resolved.tenant_status
        }, influencer: {
            influencerId: resolved.influencer_id,
            influencerName: resolved.influencer_name
        }
    };
};

// ── Validate referral code before order ───────────────────────────────────
const validateReferralCode = async ({ code, tenantId, clientMobile }) => {
    if (!code || !tenantId || !clientMobile) {
        throw new AppError('code, tenantId and clientMobile are required.', 400, '40');
    }

    const result = await repo.validateReferralCode(code, tenantId, clientMobile);
    if (!result) throw new AppError('Validation failed.', 500, '50');

    return result;
};

// ── Record referral usage after successful order ──────────────────────────
// Called from catalog.service.js createOrder inside the same transaction
const recordReferralUsage = async ({
    referralCodeId,
    influencerId,
    tenantId,
    orderId,
    clientMobile,
    discountGiven,
    orderAmount
}, connection) => {
    // Fetch commission config for this influencer x tenant
    const commissionRows = await repo.listInfluencers(tenantId, 'ACTIVE');

    console.log("create order 2.1");
    console.log(commissionRows);
    const mapping = commissionRows.find(r => Number(r.influencer_id) === Number(influencerId));

    const commissionAmount = mapping
        ? _calcCommission({
            commissionType: mapping.commission_type,
            commissionValue: mapping.commission_value,
            orderAmount
        })
        : 0;

    console.log("create order 2.2");

    return repo.recordReferralUsage({
        referralCodeId,
        orderId,
        tenantId,
        clientMobile,
        discountGiven,
        commissionAmount
    }, connection);
};

// ── List referral codes ───────────────────────────────────────────────────
const listReferralCodes = async (tenantId, query, currentUser) => {

    console.log(currentUser);


    const influencer = await repo.getInfluencerByUserId(currentUser.userId);

    let influencerId = influencer.id;

    return repo.listReferralCodes(tenantId, influencerId, query.status || null);
};

// ── Commission summary ────────────────────────────────────────────────────
const getCommissionSummary = async (influencerId, tenantId) => {
    return repo.getCommissionSummary(influencerId, tenantId || null);
};

const getAssignedTenants = async (currentUser) => {

    const influencer = await repo.getInfluencerByUserId(currentUser.userId);
    if (!influencer) {
        throw new AppError('Influencer profile not found.', 404, '04');
    }

    const tenants = await repo.getAssignedTenantsByUserId(currentUser.userId);

    return {
        influencerId: influencer.id,
        userId: influencer.user_id,
        influencerName: influencer.full_name,
        tenants: tenants.map(t => ({
            influencerTenantId: t.influencer_tenant_id,
            tenantId: t.tenant_id,
            tenantName: t.tenant_name,
            tenantSlug: t.tenant_slug,
            tenantStatus: t.tenant_status,
            commissionType: t.commission_type,
            commissionValue: Number(t.commission_value || 0),
            mappingStatus: t.mapping_status
        }))
    };
};

module.exports = {
    createInfluencer,
    assignTenant,
    listInfluencers,
    createReferralCode,
    resolveReferralLink,
    validateReferralCode,
    recordReferralUsage,
    listReferralCodes,
    getCommissionSummary,
    getAssignedTenants
};