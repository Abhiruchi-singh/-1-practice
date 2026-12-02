/**
 * Campaign Draft Controller (Task #46)
 * REST endpoints and RPC aliases for Campaign Wizard draft auto-save, retrieval, listing, deletion, and cleanup.
 * Implements universal tenant/user resolution and dual REST + Grovit response envelopes.
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const configKeys = require('../config/configKeys');
const campaignDraftService = require('../services/Campaign/campaignDraftService');

/**
 * Universal User & Tenant ID resolver supporting headers, JWT Bearer tokens, request body, and query parameters.
 */
function resolveUserAndTenant(req) {
    if (!req.user) {
        const authHeader = req.headers['authorization'] || req.headers['Authorization'] || '';
        if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
            const token = authHeader.slice(7).trim();
            if (token && token !== 'null' && token !== 'undefined') {
                try {
                    const secret = configKeys.JWT_SECRET || process.env.JWT_SECRET || 'change_me';
                    req.user = jwt.verify(token, secret);
                } catch (_) {
                    try { req.user = jwt.decode(token); } catch (__) {}
                }
            }
        }
    }

    const explicitTenant = req.headers?.['x-client-id']
        || req.headers?.['client-id']
        || req.headers?.['x-tenant-id']
        || req.headers?.['tenant-id']
        || req.tenantId
        || req.clientId
        || req.user?.client_id
        || req.user?.clientId
        || req.user?.tenant_id
        || req.user?.tenantId
        || req.body?.clientId
        || req.body?.client_id
        || req.body?.tenantId
        || req.body?.tenant_id
        || req.query?.clientId
        || req.query?.client_id
        || req.query?.tenantId
        || req.query?.tenant_id
        || null;

    const explicitUser = req.user?.id
        || req.user?.sub
        || req.user?.userId
        || req.userId
        || req.body?.userId
        || req.body?.userid
        || req.body?.user_id
        || req.query?.userId
        || req.query?.userid
        || req.query?.user_id
        || req.body?.clientId
        || req.query?.clientId
        || req.headers?.['x-client-id']
        || req.headers?.['client-id']
        || null;

    const tenantId = explicitTenant || explicitUser || null;
    const userId = explicitUser || explicitTenant || null;

    return {
        userId: userId ? String(userId) : null,
        tenantId: tenantId ? String(tenantId) : null
    };
}

// POST or PUT / or /save or /:id - Save or update draft
const handleSave = async (req, res) => {
    try {
        const { userId, tenantId } = resolveUserAndTenant(req);
        if (!userId) {
            return res.status(400).json({
                status: false,
                code: 'UNAUTHORIZED',
                message: 'User ID is required',
                responseCode: '01',
                responseMessage: 'User ID is required',
                data: null
            });
        }

        let paramId = req.params?.id;
        if (paramId === 'save' || paramId === 'saveDraft' || paramId === 'v1.0' || paramId === 'getDraft') {
            paramId = null;
        }
        const draftId = paramId || req.body?.draftId || req.body?.id || req.query?.draftId || req.query?.id || null;
        const draftData = req.body?.draftPayload || req.body?.draftData || req.body?.data || req.body;
        const currentStep = req.body?.currentStep || req.body?.step || 1;

        const result = await campaignDraftService.saveDraft(userId, tenantId, draftData, currentStep, draftId);
        if (result.code === 'NOT_FOUND') {
            return res.status(404).json(result);
        }
        const statusCode = result.status ? 200 : 400;
        return res.status(statusCode).json(result);
    } catch (err) {
        return res.status(500).json({
            status: false,
            code: 'SERVER_ERROR',
            message: err.message,
            responseCode: '01',
            responseMessage: err.message,
            data: null
        });
    }
};

router.post(['/', '/save', '/v1.0/saveDraft'], handleSave);
router.put(['/', '/:id', '/save'], handleSave);

// GET /latest or GET /v1.0/latestDraft
router.get(['/latest', '/v1.0/latestDraft'], async (req, res) => {
    try {
        const { userId, tenantId } = resolveUserAndTenant(req);
        if (!userId) {
            return res.status(400).json({
                status: false,
                code: 'UNAUTHORIZED',
                message: 'User ID is required',
                responseCode: '01',
                responseMessage: 'User ID is required',
                draft: null,
                data: null
            });
        }

        const result = await campaignDraftService.getDraft(userId, tenantId, null);
        const statusCode = result.status ? 200 : (result.code === 'NOT_FOUND' ? 404 : 400);
        return res.status(statusCode).json(result);
    } catch (err) {
        return res.status(500).json({
            status: false,
            code: 'SERVER_ERROR',
            message: err.message,
            responseCode: '01',
            responseMessage: err.message,
            draft: null,
            data: null
        });
    }
});

// Stale draft cleanup endpoint
router.all(['/cleanup', '/v1.0/cleanup'], async (req, res) => {
    try {
        const daysOld = Number(req.body?.daysOld || req.query?.daysOld) || 30;
        const result = await campaignDraftService.cleanupExpiredDrafts(daysOld);
        return res.status(200).json(result);
    } catch (err) {
        return res.status(500).json({
            status: false,
            code: 'SERVER_ERROR',
            message: err.message,
            responseCode: '01',
            responseMessage: err.message,
            affectedRows: 0,
            deletedCount: 0
        });
    }
});

// GET /:id or RPC /getDraft
router.all(['/getDraft', '/v1.0/getDraft'], async (req, res) => {
    try {
        const { userId, tenantId } = resolveUserAndTenant(req);
        if (!userId) {
            return res.status(400).json({
                status: false,
                code: 'UNAUTHORIZED',
                message: 'User ID is required',
                responseCode: '01',
                responseMessage: 'User ID is required',
                draft: null,
                data: null
            });
        }

        let paramId = req.params?.id;
        if (paramId === 'save' || paramId === 'saveDraft' || paramId === 'v1.0' || paramId === 'getDraft') {
            paramId = null;
        }
        const draftId = paramId || req.body?.draftId || req.body?.id || req.query?.draftId || req.query?.id || null;
        const result = await campaignDraftService.getDraft(userId, tenantId, draftId);
        const statusCode = result.status ? 200 : (result.code === 'NOT_FOUND' ? 404 : 400);
        return res.status(statusCode).json(result);
    } catch (err) {
        return res.status(500).json({
            status: false,
            code: 'SERVER_ERROR',
            message: err.message,
            responseCode: '01',
            responseMessage: err.message,
            draft: null,
            data: null
        });
    }
});

// GET / or /list or /v1.0/listDrafts (also POST /list for RPC)
const handleList = async (req, res) => {
    try {
        const { userId, tenantId } = resolveUserAndTenant(req);
        if (!userId) {
            return res.status(400).json({
                status: false,
                code: 'UNAUTHORIZED',
                message: 'User ID is required',
                responseCode: '01',
                responseMessage: 'User ID is required',
                drafts: [],
                data: [],
                pagination: { page: 1, limit: 20, total: 0, totalPages: 0 }
            });
        }

        const options = { ...req.query, ...req.body };
        const result = await campaignDraftService.listDrafts(userId, tenantId, options);
        return res.status(200).json(result);
    } catch (err) {
        return res.status(500).json({
            status: false,
            code: 'SERVER_ERROR',
            message: err.message,
            responseCode: '01',
            responseMessage: err.message,
            drafts: [],
            data: [],
            pagination: { page: 1, limit: 20, total: 0, totalPages: 0 }
        });
    }
};

router.get(['/', '/list', '/v1.0/listDrafts'], handleList);
router.post(['/list', '/v1.0/listDrafts'], handleList);

// GET /:id (with special check if id === 'latest')
router.get('/:id', async (req, res) => {
    try {
        const { userId, tenantId } = resolveUserAndTenant(req);
        if (!userId) {
            return res.status(400).json({
                status: false,
                code: 'UNAUTHORIZED',
                message: 'User ID is required',
                responseCode: '01',
                responseMessage: 'User ID is required',
                draft: null,
                data: null
            });
        }

        const rawParam = req.params.id;
        if (rawParam === 'list' || rawParam === 'latestDraft') {
            return handleList(req, res);
        }

        const targetId = rawParam === 'latest' ? null : rawParam;
        const result = await campaignDraftService.getDraft(userId, tenantId, targetId);
        const statusCode = result.status ? 200 : (result.code === 'NOT_FOUND' ? 404 : 400);
        return res.status(statusCode).json(result);
    } catch (err) {
        return res.status(500).json({
            status: false,
            code: 'SERVER_ERROR',
            message: err.message,
            responseCode: '01',
            responseMessage: err.message,
            draft: null,
            data: null
        });
    }
});

// DELETE /:id or RPC POST /deleteDraft
const handleDelete = async (req, res) => {
    try {
        const { userId, tenantId } = resolveUserAndTenant(req);
        if (!userId) {
            return res.status(400).json({
                status: false,
                code: 'UNAUTHORIZED',
                message: 'User ID is required',
                responseCode: '01',
                responseMessage: 'User ID is required',
                data: null
            });
        }

        let rawId = req.params?.id;
        if (rawId === 'deleteDraft' || rawId === 'delete') {
            rawId = null;
        }

        const draftId = rawId || req.body?.draftId || req.body?.id || req.query?.draftId || req.query?.id || null;
        const result = await campaignDraftService.deleteDraft(userId, tenantId, draftId);
        const statusCode = result.status ? 200 : (result.code === 'NOT_FOUND' ? 404 : 400);
        return res.status(statusCode).json(result);
    } catch (err) {
        return res.status(500).json({
            status: false,
            code: 'SERVER_ERROR',
            message: err.message,
            responseCode: '01',
            responseMessage: err.message,
            data: null
        });
    }
};

router.delete(['/:id', '/delete/:id', '/deleteDraft/:id', '/v1.0/deleteDraft/:id'], handleDelete);
router.post(['/deleteDraft', '/v1.0/deleteDraft', '/delete/:id', '/deleteDraft/:id', '/v1.0/deleteDraft/:id'], handleDelete);
router.post('/:id', handleDelete);


router.resolveUserAndTenant = resolveUserAndTenant;
module.exports = router;
