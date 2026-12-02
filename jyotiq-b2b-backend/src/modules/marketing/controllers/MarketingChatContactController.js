/**
 * Marketing Chat Controller (Task #54)
 * Allows checking duplicate contacts and saving/linking unknown contacts directly from 1-to-1 chat.
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const configKeys = require('../config/configKeys');
const chatContactService = require('../services/Whatsapp/chatContactService');

function resolveTenantAndUser(req) {
    if (!req.user) {
        const authHeader = req.headers['authorization'] || '';
        if (authHeader.startsWith('Bearer ')) {
            const token = authHeader.slice(7).trim();
            try {
                const secret = configKeys.JWT_SECRET || process.env.JWT_SECRET || 'change_me';
                req.user = jwt.verify(token, secret);
            } catch (_) {
                try { req.user = jwt.decode(token); } catch (__) {}
            }
        }
    }

    let tenantId = null;
    let userId = null;
    let userName = null;
    let userRole = 'agent';

    if (req.user) {
        userId = Number(req.user.id || req.user.sub || req.user.userId) || null;
        userName = req.user.name || req.user.email || req.userName || null;
        userRole = req.user.role || (req.user.is_admin ? 'admin' : 'agent');
        tenantId = Number(req.user.tenant_id || req.user.client_id || req.clientId || req.user.id) || null;
    }
    if (!userId && req.userId) {
        userId = Number(req.userId);
    }
    if (!userName && req.userName) {
        userName = req.userName;
    }

    const rawTenant = req.body?.userid || req.query?.userid || 
                      req.body?.tenantId || req.query?.tenantId || 
                      req.body?.clientId || req.query?.clientId ||
                      req.body?.fk_client_id || req.query?.fk_client_id ||
                      req.headers['x-tenant-id'];
    if (rawTenant && !isNaN(Number(rawTenant))) {
        const parsed = Number(rawTenant);
        if (tenantId && tenantId !== parsed && userRole !== 'superadmin' && userRole !== 'admin') {
            return { forbidden: true, tenantId, userId, userName, userRole };
        }
        tenantId = parsed;
    }

    if (!userId && tenantId) {
        userId = tenantId;
    }

    return { forbidden: false, tenantId, userId, userName: userName || 'Agent', userRole };
}

// GET /contacts/check-duplicate & /v1.0/chat/contacts/check-duplicate
router.get(['/contacts/check-duplicate', '/v1.0/chat/contacts/check-duplicate'], async (req, res) => {
    try {
        const { forbidden, tenantId } = resolveTenantAndUser(req);
        if (forbidden) return res.status(403).json({ status: false, code: 'FORBIDDEN', message: 'Cross-tenant access forbidden' });
        if (!tenantId) return res.status(401).json({ status: false, code: 'UNAUTHORIZED', message: 'Authentication required' });

        const phone = req.query.phone || req.query.contact_no || req.query.mobile;
        const result = await chatContactService.checkDuplicateContact(tenantId, phone);
        return res.status(200).json({ status: true, ...result });
    } catch (err) {
        console.error('MarketingChatController checkDuplicate error:', err);
        return res.status(500).json({ status: false, code: 'SERVER_ERROR', message: err.message });
    }
});

// POST /contacts/save-from-chat & /v1.0/chat/contacts/save-from-chat
router.post(['/contacts/save-from-chat', '/v1.0/chat/contacts/save-from-chat'], async (req, res) => {
    try {
        const { forbidden, tenantId } = resolveTenantAndUser(req);
        if (forbidden) return res.status(403).json({ status: false, code: 'FORBIDDEN', message: 'Cross-tenant access forbidden' });
        if (!tenantId) return res.status(401).json({ status: false, code: 'UNAUTHORIZED', message: 'Authentication required' });

        const result = await chatContactService.saveContactFromChat(tenantId, req.body || {});
        let statusCode = 200;
        if (!result.status) {
            if (result.code === 'DUPLICATE_CONTACT') statusCode = 409;
            else statusCode = 400;
        } else if (result.code === 'CONTACT_CREATED') {
            statusCode = 201;
        }

        return res.status(statusCode).json(result);
    } catch (err) {
        console.error('MarketingChatController saveContactFromChat error:', err);
        return res.status(500).json({ status: false, code: 'SERVER_ERROR', message: err.message });
    }
});

module.exports = router;
