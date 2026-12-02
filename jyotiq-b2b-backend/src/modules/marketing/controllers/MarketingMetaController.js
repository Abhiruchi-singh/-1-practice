
const express = require('express');
const router = express.Router();
const axios = require('axios');
const { getClientIp } = require('../config/authMiddleware');
const requestLogger = require('../config/requestLogger');
const WhatsappServices = require('../services/Whatsapp/whatsappServices');

const CONTROLLER_NAME = 'MarketingMetaController';
const META_API_VERSION = process.env.WHATSAPP_API_VERSION || process.env.META_ADS_API_VERSION || 'v19.0';

/**
 * POST /v1.0/oauth/callback
 */
router.post('/v1.0/oauth/callback', async (req, res) => {
    let response = { responseCode: '00', responseMessage: 'Success', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(controllerName, '/v1.0/oauth/callback', userId, ipAddress, req.body);
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, '/v1.0/oauth/callback', userId, ipAddress, error);
        response.response = error;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Meta WhatsApp — Phone Numbers
// =============================================================================

/**
 * POST /api/Meta/v1.0/phoneNumbers
 * Body: { userid, secret?, wabaId?, fields? }
 *
 * Lists WhatsApp phone numbers for the user's WABA:
 *   GET https://graph.facebook.com/{version}/{wabaId}/phone_numbers
 *
 * Token + default WABA from aks_whatsapp_credentials.
 * Optional wabaId overrides business_acc_id from credentials.
 */
router.post('/v1.0/phoneNumbers', async (req, res) => {
    const response = {
        responseCode: '01',
        responseMessage: 'Phone numbers not found',
        response: null
    };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, '/v1.0/phoneNumbers', userId, ipAddress, {
            userid: req.body?.userid,
            wabaId: req.body?.wabaId || null
        });

        const userid = req.body?.userid || req.body?.us_code;
        const secret = req.body?.secret || '';
        const overrideWabaId = req.body?.wabaId || req.body?.businessAccId || null;

        if (!userid) {
            response.responseMessage = 'Missing required field: userid';
            return res.status(200).json(response);
        }

        const credRows = await WhatsappServices.getWhatsappCredentials(userid, secret);
        const cred = credRows?.[0];

        if (!cred || cred.Id !== 'Y' || !cred.token) {
            response.responseMessage = 'WhatsApp credentials not found for userid';
            return res.status(200).json(response);
        }

        const wabaId = String(overrideWabaId || cred.business_acc_id || '').trim();
        if (!wabaId) {
            response.responseMessage = 'WhatsApp Business Account ID (WABA) not found';
            return res.status(200).json(response);
        }

        const fields = req.body?.fields
            || 'verified_name,code_verification_status,display_phone_number,quality_rating,platform_type,throughput,webhook_configuration,id';

        const requestUrl = `https://graph.facebook.com/${META_API_VERSION}/${wabaId}/phone_numbers`;

        const metaRes = await axios.get(requestUrl, {
            headers: {
                Authorization: `Bearer ${cred.token}`,
                'Content-Type': 'application/json'
            },
            params: { fields },
            validateStatus: () => true
        });

        if (metaRes.status < 200 || metaRes.status >= 300 || metaRes.data?.error) {
            const err = metaRes.data?.error || {};
            response.responseMessage =
                err.error_user_msg || err.message || `Meta API error (HTTP ${metaRes.status})`;
            response.response = metaRes.data || null;
            return res.status(200).json(response);
        }

        const phoneNumbers = Array.isArray(metaRes.data?.data) ? metaRes.data.data : [];

        response.responseCode = '00';
        response.responseMessage = 'Phone numbers fetched successfully';
        response.response = {
            wabaId,
            phoneNumbers,
            paging: metaRes.data?.paging || null,
            defaultPhoneNumberId: cred.phone_no_id || null,
            defaultDisplayNumber: cred.phone_no || null
        };
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, '/v1.0/phoneNumbers', userId, ipAddress, error);
        response.responseMessage = error.message || 'Failed to fetch phone numbers';
        return res.status(200).json(response);
    }
});

// =============================================================================
// Meta Instagram Webhook V2
// =============================================================================

const VERIFY_TOKEN = 'R6a8HbTlP0uNk5wS9zG2fQ7jX3cVdY1mO4iEhFyDqWsZrCaBgVnMlOpJtHuIxKeL';

router.get('/v1.0/instagram/webhook', async (req, res) => {
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;

        const hubMode = req.query['hub.mode'];
        const hubVerifyToken = req.query['hub.verify_token'];
        const hubChallenge = req.query['hub.challenge'];

        requestLogger.logRequest(CONTROLLER_NAME, '/v1.0/instagram/webhook', userId, ipAddress, {
            hubMode,
            hubVerifyToken,
            hubChallenge
        });

        if (hubMode === 'subscribe' && hubVerifyToken === VERIFY_TOKEN) {
            return res.status(200).set('Content-Type', 'text/plain').send(hubChallenge);
        } else {
            return res.status(403).json({ message: 'Forbidden' });
        }
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'whatsappWebhookV2Get', userId, ipAddress, error);
        return res.status(200).set('Content-Type', 'text/plain').send(req.query['hub.challenge'] || '');
    }
});

router.post('/v1.0/instagram/webhook', async (req, res) => {
    let response = { responseCode: '00', responseMessage: 'Success', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(controllerName, '/v1.0/instagram/webhook', userId, ipAddress, req.body);
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, '/v1.0/instagram/webhook', userId, ipAddress, error);
        response.response = error;
        return res.status(200).json(response);
    }
});

module.exports = router;
