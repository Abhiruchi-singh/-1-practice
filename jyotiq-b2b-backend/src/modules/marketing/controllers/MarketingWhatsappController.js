
const express = require('express');
const router = express.Router();
const WhatsappServices = require('../services/Whatsapp/whatsappServices');
const whatsappApi = require('../services/Whatsapp/whatsappApi');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requireEntitlement = require('../config/requireEntitlement');
const requestLogger = require('../config/requestLogger');
const complianceGuidelines = require('../config/complianceGuidelines');
const emojiUtility = require('../utils/emojiUtility');
const whatsappUtils = require('../utils/whatsappUtils');
const utilFunction = require('../utils/utilFunction');
const doordashUtil = require('../utils/doordashUtil');
const commonFunction = require('../utils/commonFunction');
const OrderServices = require('../services/Orders/orderServices');
const { handleWebhook } = require('../services/chatbot/whatsappWebhook');
const SubscriptionAddonService = require('../services/Pricing/subscriptionAddonService');
const coreMessagingGuard = require('../../core-sso/core-messaging-guard');
const MessagingGovernance = require('../services/Campaign/messagingGovernance.service');
const CampaignServices = require('../services/Campaign/campaignServices');
const MessagingTierLimit = require('../services/Campaign/messagingTierLimit.service');
const { applySendPacing } = require('../utils/campaignPacing');
const whatsappWarmup = require('../services/Whatsapp/whatsappWarmup');
const wabaHealthGate = require('../utils/wabaHealthGate');

const TemplateVariableMapper = require('../utils/TemplateVariableMapper');
const { encodeEmojiInComponent, decodeTemplateEntities, encodeTemplateForStorage, decodeTemplateFromStorage } = require('../utils/templateConvertUtility');

const CONTROLLER_NAME = 'MarketingWhatsappController';
const LOG_LOCATION = './logs/';
const CHAAFO_API_KEY = process.env.CHAAFO_API_KEY || '788a0242c32bd3a6eb47b52bf9fe0f5c';
const CHAAFO_API_URL = process.env.CHAAFO_API_URL || 'https://chaafo.com/driver/api/insertTask';
const PAYMENT_API_AUTH = process.env.PAYMENT_API_AUTH || 'YW5sb29rQGdtYWlsLmNvbTpBbmxvb2tAMTIzNDU=';
const PACKKY_API_AUTH = process.env.PACKKY_API_AUTH || 'cGFja2t5QGdtYWlsLmNvbTpaOTBMVE8zNFJUTlFHVDQ5TENJWVJWVFhKRVJaVEtYOA==';
const WHATSAPP_API_VERSION = process.env.WHATSAPP_API_VERSION || 'v17.0';
const WHATSAPP_UPLOAD_API_VERSION = process.env.WHATSAPP_UPLOAD_API_VERSION || 'v20.0';

/**
 * Safely parse JSON, returning a default object on failure.
 * Fixes issue #12: JSON.parse without try/catch.
 */
function safeJsonParse(str, fallback = {}) {
    try {
        return JSON.parse(str || '{}');
    } catch (e) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `JSON parse error: ${e.message}, input: ${String(str).substring(0, 200)}`);
        return fallback;
    }
}

/**
 * Encode emoji characters in a template component's text fields.
 * Mirrors C# encodeEmoji extension method behavior —
 * ensures emoji sequences are stored safely in the DB.
 */
function encodeEmojiInComponentSave(component) {
    if (!component) return component;

    const encoded = { ...component };

    if (typeof encoded.text === 'string') {
        encoded.text = encoded.text.replace(
            /[\u{20B9}\u{20AC}\u{00A3}\u{00A5}\u{1F600}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F000}-\u{1FFFF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu,
            (char) => `&#${char.codePointAt(0)};`
        );
    }

    return encoded;
}

/**
 * Check if a string contains only digits
 * @param {string} str - Input string
 * @returns {boolean}
 */
function isDigitsOnly(str) {
    return /^\d+$/.test(str);
}


// =============================================================================
// WhatsApp Webhook V2
// =============================================================================

const VERIFY_TOKEN = 'R6a8HbTlP0uNk5wS9zG2fQ7jX3cVdY1mO4iEhFyDqWsZrCaBgVnMlOpJtHuIxKeL';

router.get('/v2/whatsappWebhook', async (req, res) => {
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;

        const hubMode = req.query['hub.mode'];
        const hubVerifyToken = req.query['hub.verify_token'];
        const hubChallenge = req.query['hub.challenge'];

        requestLogger.logRequest(CONTROLLER_NAME, 'whatsappWebhookV2Get', userId, ipAddress, {
            hubMode,
            hubVerifyToken,
            hubChallenge
        });

        if (hubMode === 'subscribe' && hubVerifyToken === VERIFY_TOKEN) {
            // ✅ Return plain text exactly like Meta expects
            return res.status(200).set('Content-Type', 'text/plain').send(hubChallenge);
        } else {
            return res.status(403).json({ message: 'Forbidden' });
        }
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'whatsappWebhookV2Get', userId, ipAddress, error);
        return res.status(200).set('Content-Type', 'text/plain').send(req.query['hub.challenge'] || '');
    }
});

/**
 * POST /v2/whatsappWebhook
 * Receives incoming WhatsApp webhook events from Meta.
 * Handles: text, order, location, interactive (nfm_reply, button_reply),
 * image, document, reaction, sticker, and status updates.
 *
 * Converted from C# whatsappWebhookV2 controller method.
 */
router.post('/v2/whatsappWebhook', handleWebhook); // ✅ BEFORE router.use()

// =============================================================================
// Compliance Guidelines
// =============================================================================

/**
 * GET /v1/complianceGuidelines
 * Returns WhatsApp messaging compliance guidelines to display during
 * template creation and campaign launch.
 * Public informational endpoint — no auth required.
 */
router.get('/v1/complianceGuidelines', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(controllerName, 'complianceGuidelines', userId, ipAddress, {});

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.data = complianceGuidelines;
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'complianceGuidelines', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// WABA Health
// =============================================================================

/**
 * GET /v1/wabaHealth
 * Fetches live WhatsApp Business Account health straight from Meta Graph API:
 * phone number quality rating, messaging limit tier, name/verification status,
 * and account-level review status. Read-only — nothing is stored.
 * Query params: userid (required), secret (optional).
 */
router.get('/v1/wabaHealth', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.query.userid || 0;
        const secret = req.query.secret || '';
        requestLogger.logRequest(controllerName, 'wabaHealth', userId, ipAddress, { userid: userId });

        if (!userId) {
            response.responseMessage = 'Missing required parameter: userid';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userId, secret);

        if (!spResObj || spResObj.length === 0 || spResObj[0].Id !== 'Y') {
            response.responseMessage = 'WhatsApp credentials not found';
            return res.status(200).json(response);
        }

        const cred = spResObj[0];

        const phoneUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.phone_no_id}?fields=quality_rating,messaging_limit_tier,name_status,status,code_verification_status,display_phone_number,verified_name`;
        const phoneData = safeJsonParse(
            await whatsappUtils.whatsappApiGet(phoneUrl, cred.token), {}
        );

        if (phoneData.error) {
            response.responseCode = '02';
            response.responseMessage = phoneData.error.message || 'Meta API error';
            response.response = { error: phoneData.error };
            return res.status(200).json(response);
        }

        // Meta phone-number responses always include 'id' — an empty/unparseable
        // body (e.g. 'N' from the HTTP helper) must not masquerade as success.
        if (!phoneData.id) {
            response.responseCode = '02';
            response.responseMessage = 'Unable to fetch WhatsApp health from Meta';
            return res.status(200).json(response);
        }

        const wabaUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}?fields=account_review_status`;
        const wabaData = safeJsonParse(
            await whatsappUtils.whatsappApiGet(wabaUrl, cred.token), {}
        );

        const messagingLimit = await WhatsappServices.fetchWabaMessagingLimit(
            cred.business_acc_id,
            cred.token,
            { version: WHATSAPP_API_VERSION }
        );

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.response = {
            phoneNumber: {
                id: cred.phone_no_id,
                displayPhoneNumber: phoneData.display_phone_number || null,
                verifiedName: phoneData.verified_name || null,
                qualityRating: phoneData.quality_rating || null,
                messagingLimitTier: phoneData.messaging_limit_tier || null,
                nameStatus: phoneData.name_status || null,
                status: phoneData.status || null,
                codeVerificationStatus: phoneData.code_verification_status || null
            },
            account: {
                wabaId: cred.business_acc_id,
                accountReviewStatus: wabaData.account_review_status || null,
                accountError: wabaData.error || null,
                messagingLimit: messagingLimit
            },
            messagingLimit: messagingLimit,
            fetchedAt: new Date().toISOString()
        };
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'wabaHealth', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * GET /v1/wabaMessagingLimit
 * Read-only retrieval of the current Meta WhatsApp messaging limit for an
 * authorized WhatsApp Business Account (WABA).
 * Query params: userid (required), secret (optional), wabaId (optional override).
 */
router.get('/v1/wabaMessagingLimit', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.query.userid || 0;
        const secret = req.query.secret || '';
        requestLogger.logRequest(controllerName, 'wabaMessagingLimit', userId, ipAddress, { userid: userId });

        if (!userId) {
            response.responseMessage = 'Missing required parameter: userid';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userId, secret);

        if (!spResObj || spResObj.length === 0 || spResObj[0].Id !== 'Y') {
            response.responseMessage = 'WhatsApp credentials not found';
            return res.status(200).json(response);
        }

        const cred = spResObj[0];
        const targetWabaId = String(req.query.wabaId || cred.business_acc_id || '').trim();

        if (!targetWabaId) {
            response.responseMessage = 'WABA ID not found in credentials';
            return res.status(200).json(response);
        }

        const limitResult = await WhatsappServices.fetchWabaMessagingLimit(
            targetWabaId,
            cred.token,
            { version: WHATSAPP_API_VERSION }
        );

        if (limitResult.status !== 'SUCCESS' && limitResult.status !== 'UNRECOGNIZED_VALUE') {
            response.responseCode = '02';
            response.responseMessage = limitResult.error?.message || `Failed to retrieve messaging limit: ${limitResult.status}`;
            response.response = limitResult;
            return res.status(200).json(response);
        }

        let usedRecipients = 0;
        let remainingAllowance = null;

        // Task #11: Calculate effective limit taking into account warmup curve
        let ageInDays = 999;
        try {
            ageInDays = await whatsappWarmup.getNumberAgeInDays(cred);
        } catch (_) { }
        const warmupInfo = whatsappWarmup.calculateEffectiveLimit(limitResult.dailyLimit, ageInDays);

        if (cred.phone_no_id) {
            try {
                usedRecipients = await whatsappApi.countUsedRecipients24h(cred.phone_no_id, {
                    businessAccountId: cred.business_acc_id,
                    windowHours: 24,
                    dbClient: db
                });
                const effectiveLimit = warmupInfo.effectiveDailyLimit;
                if (effectiveLimit !== null && typeof effectiveLimit === 'number') {
                    remainingAllowance = Math.max(0, effectiveLimit - usedRecipients);
                } else if (limitResult.dailyLimit !== null && typeof limitResult.dailyLimit === 'number') {
                    remainingAllowance = Math.max(0, limitResult.dailyLimit - usedRecipients);
                }
            } catch (uErr) {
                // Table error fallback
            }
        }

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.response = {
            ...limitResult,
            phoneNumberId: cred.phone_no_id || null,
            usedRecipients,
            remainingAllowance,
            warmup: warmupInfo,
            effectiveDailyLimit: warmupInfo.effectiveDailyLimit,
            windowHours: 24,
            scope: {
                limitLevel: 'BUSINESS_PORTFOLIO',
                usageTracking: 'PLATFORM_RECORDS',
                isExact: false,
                note: 'Meta daily messaging limits apply across the entire Meta Business Portfolio. Usage and remaining allowance reflect business-initiated messages tracked in this platform and cannot account for external traffic from other phone numbers or accounts sharing this Meta Portfolio.'
            }
        };
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'wabaMessagingLimit', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// No RBAC middleware — routes are unprotected during frontend integration phase
// =============================================================================


router.post('/addWhatsappCredentials', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Credentials Not Added', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addWhatsappCredentials', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;

        // Task #1: health gate — verify Meta phone-number health before saving.
        const healthGate = await wabaHealthGate.checkOnboardingHealth({
            phoneNoId: b.phoneNoId,
            token: b.token,
            userid: b.userid,
            context: 'addWhatsappCredentials'
        });
        if (!healthGate.allow) {
            response.responseMessage = healthGate.message;
            response.response = { healthGate };
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.addWhatsappCredentials(b.userid, b.secret, b.appId, b.businessAccId, b.token, b.phoneNoId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addWhatsappCredentials', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/getWhatsappCredentials', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Credentials Not Added', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getWhatsappCredentials', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await WhatsappServices.getWhatsappCredentials(b.userid, b.secret);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'Template Created Successfully';
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getWhatsappCredentials', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/v1.0/getWhatsappNumbers', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Credentials Not Added', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getWhatsappNumbers', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await WhatsappServices.getWhatsappCredentialsV1(b.userid, b.secret);
        if (spResObj.length > 0) {
            const mobileNumbers = spResObj.map(m => ({
                phone_no_id: m.phone_no_id,
                status: m.status,
                phone_no: m.phone_no
            }));
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = mobileNumbers;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getWhatsappNumbers', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/getCatalogOrders', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getCatalogOrders', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const commaSeparatedStatuses = (b.status || []).join(',');
        const spResObj = await WhatsappServices.getCatalogOrders(b.userid, b.secret, commaSeparatedStatuses, b.fromdate, b.todate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Orders Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCatalogOrders', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});


router.post('/getCatalogOrdersByMerchant', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getCatalogOrdersByMerchant', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await WhatsappServices.getCatalogOrdersByPartner(b.userid, b.partner, b.fromdate, b.todate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Orders Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCatalogOrdersByMerchant', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});


router.post('/getWhatsappConversation', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getWhatsappConversation', userId, ipAddress, req.body);

        if (!req.body) {
            response.responseMessage = 'Invalid request';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappConversation(req.body);
        if (spResObj.length > 0) {
            const list = spResObj.map(con => {
                let message = con.message;
                if (con.message_type === 'order_review' || con.message_type === 'template') {
                    try { message = JSON.parse(con.message); } catch (e) { /* keep as-is */ }
                }
                return {
                    contact_email: con.contact_email,
                    contact_name: con.contact_name,
                    contact_number: con.contact_number,
                    datetime: con.datetime,
                    Id: con.Id,
                    message: message,
                    message_id: con.message_id,
                    message_type: con.message_type,
                    reply_to: con.reply_to,
                    sender: con.sender,
                    update_on: con.update_on
                };
            });
            response.responseCode = '00';
            response.responseMessage = 'Plans Fetched Successfully';
            response.data = list;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getWhatsappConversation', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

function decodeHtmlEntities(text) {
    if (typeof text !== 'string') return text;

    return text.replace(/&#(\d+);/g, (_, code) =>
        String.fromCodePoint(parseInt(code, 10))
    );
}

function decodeTemplateEntitiesSave(obj) {
    if (typeof obj === 'string') {
        return decodeHtmlEntities(obj);
    }

    if (Array.isArray(obj)) {
        return obj.map(item => decodeTemplateEntities(item));
    }

    if (obj && typeof obj === 'object') {
        const decoded = {};

        for (const key in obj) {
            decoded[key] = decodeTemplateEntities(obj[key]);
        }

        return decoded;
    }

    return obj;
}


router.post('/v1.0/getWhatsappConversation', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getWhatsappConversationV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await WhatsappServices.getWhatsappConversationV1(b.userid, b.contact, b.pageIndex, b.recordPerPage);
        if (spResObj.length > 0) {
            const list = spResObj.map(con => {
                let message = con.message;
                let interactive_message_template = con.interactive_message_template
                if (con.message_type === 'order_review' || con.message_type === 'template') {
                    try {
                        message = JSON.parse(con.message);

                        // Decode emoji & currency entities
                        message = decodeTemplateFromStorage(message);

                        requestLogger.logError(controllerName, 'getWhatsappConversation', userId, ipAddress, message);


                    } catch (e) {
                        // keep as-is
                    }
                } else {
                    message = emojiUtility.restoreEmoji(con.message);
                    interactive_message_template = emojiUtility.restoreEmoji(con.interactive_message_template);
                    requestLogger.logRequest(controllerName, 'emoji', userId, ipAddress, message);

                }


                return {
                    ...con,
                    contact_email: con.contact_email,
                    contact_name: con.contact_name,
                    contact_number: con.contact_number,
                    datetime: con.datetime,
                    Id: con.Id,
                    message: message,
                    message_id: con.message_id,
                    message_type: con.message_type,
                    reply_to: con.reply_to,
                    sender: con.sender,
                    update_on: con.update_on,
                    interactive_message_template: (interactive_message_template && interactive_message_template != '') ? JSON.parse(interactive_message_template) : interactive_message_template,
                    template_header: (con.template_header && con.template_header != '') ? JSON.parse(con.template_header) : con.template_header
                };
            });
            response.responseCode = '00';
            response.responseMessage = 'Plans Fetched Successfully';
            response.data = list;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getWhatsappConversationV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getAllWhatsappConversations
 * Body: { userid, pageIndex?, recordPerPage? }
 *
 * Same payload shape as /v1.0/getWhatsappConversation, but returns
 * conversations for all contacts (no mobile/contact filter).
 */
router.post('/v1.0/getAllWhatsappConversations', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(controllerName, 'getAllWhatsappConversations', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, pageIndex, recordPerPage } = req.body;
        const result = await WhatsappServices.getAllWhatsappConversations(
            userid,
            pageIndex,
            recordPerPage
        );

        if (!result.userFound) {
            response.responseMessage = 'User not found';
            return res.status(200).json(response);
        }

        const list = (result.rows || []).map(con => {
            let message = con.message;
            let interactive_message_template = con.interactive_message_template;

            if (con.message_type === 'order_review' || con.message_type === 'template') {
                try {
                    message = JSON.parse(con.message);
                    message = decodeTemplateFromStorage(message);
                } catch (e) {
                    // keep as-is
                }
            } else {
                message = emojiUtility.restoreEmoji(con.message);
                interactive_message_template = emojiUtility.restoreEmoji(con.interactive_message_template);
            }

            let parsedInteractive = interactive_message_template;
            try {
                parsedInteractive = (interactive_message_template && interactive_message_template !== '')
                    ? JSON.parse(interactive_message_template)
                    : interactive_message_template;
            } catch (e) {
                parsedInteractive = interactive_message_template;
            }

            let parsedHeader = con.template_header;
            try {
                parsedHeader = (con.template_header && con.template_header !== '')
                    ? JSON.parse(con.template_header)
                    : con.template_header;
            } catch (e) {
                parsedHeader = con.template_header;
            }

            return {
                ...con,
                contact_email: con.contact_email,
                contact_name: con.contact_name,
                contact_number: con.contact_number,
                datetime: con.datetime,
                Id: con.Id,
                message,
                message_id: con.message_id,
                message_type: con.message_type,
                reply_to: con.reply_to,
                sender: con.sender,
                update_on: con.update_on,
                interactive_message_template: parsedInteractive,
                template_header: parsedHeader
            };
        });

        response.responseCode = '00';
        response.responseMessage = list.length > 0
            ? 'Conversations fetched successfully'
            : 'No conversations found';
        response.data = list;
        response.pagination = {
            pageIndex: result.pageIndex,
            recordPerPage: result.recordPerPage,
            total: result.total
        };
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAllWhatsappConversations', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});


router.post('/getDashboardData', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Data Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getDashboardData', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await WhatsappServices.getDashboardData(b.userid, b.secret);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Data Fetched Successfully';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getDashboardData', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getWhatsappAnalytics
 * Body: { userid, secret }
 */
router.post('/getWhatsappAnalytics', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Data Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getWhatsappAnalytics', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await WhatsappServices.getWhatsappAnalytics(b.userid, b.secret);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Data Fetched Successfully';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getWhatsappAnalytics', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getWhastappMessageAnalytics (legacy misspelled route)
 * POST /getWhatsappMessageAnalytics (correctly-spelled route alias)
 * Body: { userid }
 */
router.post(['/getWhastappMessageAnalytics', '/getWhatsappMessageAnalytics'], async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Data not found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getWhatsappMessageAnalytics', userId, ipAddress, req.body);

        const spResObj = await WhatsappServices.getWhatsappMessageAnalytics(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getWhatsappMessageAnalytics', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message || 'Internal server error';
        return res.status(500).json(response);
    }
});

/**
 * POST /getDashboardAnalytics
 * Body: { userid, interval }
 */
router.post('/getDashboardAnalytics', async (req, res) => {
    let response = {
        responseCode: '00',
        responseMessage: 'Success',
        data: {
            interested: 0,
            notInterested: 0,
            sentOnNetwork: 0,
            totalAmoutSpent: 0,
            totalAmountSpent: 0,
            totalDelivered: 0,
            totalFailed: 0,
            totalRead: 0,
            totalReplied: 0,
            totalSent: 0,
            totalQuote: 0
        }
    };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getDashboardAnalytics', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await WhatsappServices.getDashboardAnalytics(b.userid, b.interval);
        if (spResObj.length > 0) {
            let totalSent = 0, totalDelivered = 0, totalRead = 0, totalReplied = 0, totalFailed = 0, sentOnNetwork = 0, interested = 0;
            let totalAmountSpent = 0;

            spResObj.forEach(dp => {
                const count = parseInt(dp.total, 10) || 0;
                if (dp.charges != null) {
                    totalAmountSpent += (parseFloat(dp.charges) || 0) * count;
                }
                const st = String(dp.status || '').toLowerCase().trim();
                if (st === 'responded') {
                    sentOnNetwork += count;
                    totalSent += count;
                    totalDelivered += count;
                    totalRead += count;
                    totalReplied += count;
                    interested += count;
                } else if (st === 'read') {
                    sentOnNetwork += count;
                    totalSent += count;
                    totalDelivered += count;
                    totalRead += count;
                } else if (st === 'delivered') {
                    sentOnNetwork += count;
                    totalSent += count;
                    totalDelivered += count;
                } else if (st === 'sent') {
                    sentOnNetwork += count;
                    totalSent += count;
                } else if (st === 'failed') {
                    totalFailed += count;
                }
            });

            // If the SP does not return charges, compute spend based on standard message delivery rate (0.84/msg)
            // totalDelivered cumulatively includes 'delivered', 'read', and 'responded'
            if (totalAmountSpent === 0 && totalDelivered > 0) {
                totalAmountSpent = Number((totalDelivered * 0.84).toFixed(2));
            } else {
                totalAmountSpent = Number(totalAmountSpent.toFixed(2));
            }

            response.responseCode = '00';
            response.responseMessage = 'Data Fetched Successfully';
            response.data = {
                interested,
                notInterested: Math.max(sentOnNetwork - interested, 0),
                sentOnNetwork,
                totalAmoutSpent: totalAmountSpent,
                totalAmountSpent: totalAmountSpent,
                totalDelivered,
                totalFailed,
                totalRead,
                totalReplied,
                totalSent,
                totalQuote: parseInt(spResObj[0]?.totalMessageQuate) || 0
            };
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getDashboardAnalytics', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message || 'Internal server error';
        return res.status(500).json(response);
    }
});

// =============================================================================
// Catalog Item Upload Endpoints
// =============================================================================

/**
 * POST /addCatalogItemUpload
 * Body: { userid, ... } (passes entire req.body to service)
 */
router.post('/addCatalogItemUpload', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Item Not Inserted', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addCatalogItemUpload', userId, ipAddress, req.body);

        if (!req.body) {
            response.responseMessage = 'Invalid request';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.insertCatalogItemUpload(req.body);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') response.responseCode = '00';
            response.responseMessage = first.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addCatalogItemUpload', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteCatalogItemUpload
 * Body: { userid, ... } (passes entire req.body to service)
 */
router.post('/deleteCatalogItemUpload', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Item Not Deleted', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'deleteCatalogItemUpload', userId, ipAddress, req.body);

        if (!req.body) {
            response.responseMessage = 'Invalid request';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.deleteCatalogItemUpload(req.body);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') response.responseCode = '00';
            response.responseMessage = first.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deleteCatalogItemUpload', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getAllCatalogItemUpload
 * Body: { userid, ... } (passes entire req.body to service)
 */
router.post('/getAllCatalogItemUpload', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Item Not Deleted', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAllCatalogItemUpload', userId, ipAddress, req.body);

        if (!req.body) {
            response.responseMessage = 'Invalid request';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getAllCatalogItemUpload(req.body);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Success';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAllCatalogItemUpload', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Logs Endpoints
// =============================================================================

/**
 * POST /getAllWhatsappLogs
 * Body: { userid, fromDate, toDate, page, offset }
 */
router.post('/getAllWhatsappLogs', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Logs Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAllWhatsappLogs', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await WhatsappServices.getAllWhatsappLogs(b.userid, b.fromDate, b.toDate, b.page, b.offset);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Logs Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAllWhatsappLogs', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getWhatsappLogs
 * Body: { userid, campaignId, status }
 */
router.post('/v1.0/getWhatsappLogs', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Logs Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getWhatsappLogsV1', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await WhatsappServices.getAllWhatsappLogsV1(b.userid, b.campaignId, b.status);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Logs Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getWhatsappLogsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Templates Endpoints
// =============================================================================

/**
 * POST /getLibraryTemplates
 * Body: { userid }
 */
router.post('/getLibraryTemplates', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Data not found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getLibraryTemplates', userId, ipAddress, req.body);

        const spResObj = await WhatsappServices.getLibraryTemplates(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getLibraryTemplates', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1/getLibraryTemplates
 * Body: { userid }
 */
router.post('/v1/getLibraryTemplates', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getLibraryTemplatesV1', userId, ipAddress, req.body);

        const spResObj = await WhatsappServices.getLibraryTemplatesV1(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getLibraryTemplatesV1', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1/getLibraryTemplates
 * Body: { userid }
 */
router.post('/v1/createLibraryTemplates', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'createLibraryTemplates', userId, ipAddress, req.body);

        const { userid, templateBody, templateImage, templateType, language, category } = req.body;

        const spResObj = await WhatsappServices.createLibraryTemplatesV1(userid, templateBody, templateImage, templateType, language, category);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getLibraryTemplatesV1', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Catalogue Status Endpoints
// =============================================================================

/**
 * POST /getCatalogueStatus
 * Body: { userid }
 */
router.post('/getCatalogueStatus', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Message Not Sent', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getCatalogueStatus', userId, ipAddress, req.body);

        const spResObj = await WhatsappServices.getCatelogueStatus(req.body.userid);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'Catelogue Status Fetched Successfully';
                response.response = { catalogueStatus: first.Extra };
                return res.status(200).json(response);
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCatalogueStatus', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Chat Labels & Team Endpoints
// =============================================================================

/**
 * POST /v1/assignLabelToChat
 * Body: { userid, contactId, contactNumber, label }
 */
router.post('/v1/assignLabelToChat', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'assignLabelToChat', userId, ipAddress, req.body);

        const b = req.body;
        if (b.label) {
            b.label.icon = 'https://bumppy.in/anlook/api/v1/uploads/svg/tag.svg';
        } else {
            b.label = { icon: 'https://bumppy.in/anlook/api/v1/uploads/svg/tag.svg' };
        }

        const spResObj = await WhatsappServices.assignLabelToChat(b.userid, b.contactId, b.contactNumber, JSON.stringify(b.label));
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            }
            response.data = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'assignLabelToChat', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1/getChatLabels
 * Body: { userid }
 */
router.post('/v1/getChatLabels', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getChatLabelsV1', userId, ipAddress, req.body);

        const spResObj = await WhatsappServices.getChatLabelsV1(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getChatLabelsV1', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1/assignTeamMemberToChat
 * Body: { userid, contactId, teamMemberId }
 */
router.post('/v1/assignTeamMemberToChat', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'assignTeamMemberToChat', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await WhatsappServices.assignTeamMemberToChat(b.userid, b.contactId, b.teamMemberId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            }
            response.data = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'assignTeamMemberToChat', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Media Endpoints
// =============================================================================

/**
 * POST /getUploadedMedia
 * Body: { userid, page, offset }
 */
router.post('/getUploadedMedia', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getUploadedMedia', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await WhatsappServices.getUploadedMedia(b.userid, b.page, b.offset);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getUploadedMedia', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getUploadedMediaDetails
 * Body: { userid, mediaId }
 */
router.post('/getUploadedMediaDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getUploadedMediaDetails', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await WhatsappServices.getUploadedMediaById(b.userid, b.mediaId);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getUploadedMediaDetails', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Wallet & Billing Endpoints
// =============================================================================

/**
 * POST /v1.0/getParentWallet
 * Body: { userid }
 */
router.post('/v1.0/getParentWallet', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getParentWallet', userId, ipAddress, req.body);

        const spResObj = await WhatsappServices.getParentWallet(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getParentWallet', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getBillingLedger
 * Body: { userid, fromDate, toDate }
 */
router.post('/getBillingLedger', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getBillingLedger', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await WhatsappServices.getBillingLedgerV1(b.userid, b.fromDate, b.toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Ledger Fetched Successfully';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getBillingLedger', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Languages Endpoint
// =============================================================================

/**
 * POST /v1.0/getLanguages
 * Body: { userid, secret }
 */
router.post('/v1.0/getLanguages', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'FAILED', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getLanguagesV1', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await WhatsappServices.getLanguagesV1(b.userid, b.secret);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getLanguagesV1', userId, ipAddress, error);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Create Template (C# v1.0/createTemplate — lines 407-483)
// =============================================================================

/**
 * POST /v1.0/createTemplate
 * Creates a WhatsApp message template via Meta Graph API.
 * Requires: userid, phoneNumberId, category, components, language, name
 */
router.post('/v1.0/createTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Template Not Created', response: null };
    try {
        const { userid, phoneNumberId, category, components, language, name } = req.body;

        if (!userid || !phoneNumberId || !category || !components || !language || !name) {
            response.responseMessage = 'Missing required fields: userid, phoneNumberId, category, components, language, name';
            return res.status(200).json(response);
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createTemplate request: ${JSON.stringify(req.body)}`);

        const spResObj = await WhatsappServices.getWhatsappCredentialsV2(userid, phoneNumberId);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                const token = cred.token;

                const { components: metaComponents, variableOrder, originalBody } =
                    TemplateVariableMapper.toMetaComponents(components);

                commonFunction.writeLog(
                    LOG_LOCATION,
                    CONTROLLER_NAME,
                    `createTemplate variableOrder: ${JSON.stringify(variableOrder)}`
                );

                const apiRequest = { category, components: metaComponents, language, name };

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE TEMPLATE URL: ${requestUrl}`);
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createTemplate payload: ${JSON.stringify(apiRequest)}`);

                const apiResponse = await whatsappUtils.createWhatsappTemplate(requestUrl, token, JSON.stringify(apiRequest));
                const apiResponseDecoded = safeJsonParse(apiResponse);

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createTemplate response: ${JSON.stringify(apiResponseDecoded)}`);

                if (apiResponseDecoded.error) {
                    response.responseCode = '01';
                    response.responseMessage = apiResponseDecoded.error.error_user_msg || apiResponseDecoded.error.message || 'Template creation failed';
                } else {
                    response.responseCode = '00';
                    response.responseMessage = 'Template Created Successfully';
                    response.response = apiResponseDecoded;

                    // 🔹 Save mapping only if we have at least one variable
                    if (originalBody && Array.isArray(variableOrder) && variableOrder.length > 0) {
                        WhatsappServices.saveWhatsappTemplateVariableMap(
                            userid,
                            phoneNumberId,
                            name,
                            originalBody,
                            variableOrder
                        ).catch(err =>
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `saveTemplateVariableMap error: ${err.message}`)
                        );
                    }

                    // existing billing logic...
                    const billingUserid = req.clientId || userid;
                    SubscriptionAddonService.incrementUsage(billingUserid, 'templates', 1)
                        .catch(err => commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `[templates v1.0] incrementUsage failed: ${err.message}`));
                    SubscriptionAddonService.checkServiceAccess(billingUserid, 'templates', 1)
                        .then(result => {
                            if (result.status === 'EXCEEDED') {
                                SubscriptionAddonService.autoRecordOverage(billingUserid, 'templates', 1)
                                    .catch(err => commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `[templates v1.0] autoRecordOverage failed: ${err.message}`));
                            }
                        })
                        .catch(err => commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `[templates v1.0] checkServiceAccess failed: ${err.message}`));
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createTemplate error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

// =============================================================================
// Create Template — basic (C# createTemplate — lines 330-405)
// Uses getWhatsappCredentials(userid, secret) instead of V2
// =============================================================================

/**
 * POST /createTemplate
 * Creates a WhatsApp message template via Meta Graph API (non-V1).
 * Requires: userid, secret, category, components, language, name
 */
router.post('/createTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Template Not Created', response: null };
    try {
        const { userid, secret, category, components, language, name } = req.body;

        if (!userid || !secret || !category || !components || !language || !name) {
            response.responseMessage = 'Missing required fields: userid, secret, category, components, language, name';
            return res.status(200).json(response);
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createTemplate request: ${JSON.stringify(req.body)}`);

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                const token = cred.token;

                const apiRequest = { category, components, language, name };

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE TEMPLATE URL: ${requestUrl}`);
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createTemplate payload: ${JSON.stringify(apiRequest)}`);

                const apiResponse = await whatsappUtils.createWhatsappTemplate(requestUrl, token, JSON.stringify(apiRequest));
                const apiResponseDecoded = safeJsonParse(apiResponse);

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createTemplate response: ${JSON.stringify(apiResponseDecoded)}`);

                if (apiResponseDecoded.error) {
                    response.responseCode = '01';
                    response.responseMessage = apiResponseDecoded.error.error_user_msg || apiResponseDecoded.error.message || 'Template creation failed';
                } else {
                    response.responseCode = '00';
                    response.responseMessage = 'Template Created Successfully';
                    response.response = apiResponseDecoded;

                    // Postpaid billing: track template creation (fire-and-forget)
                    const billingUserid = req.clientId || userid;
                    SubscriptionAddonService.incrementUsage(billingUserid, 'templates', 1)
                        .catch(err => commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `[templates basic] incrementUsage failed: ${err.message}`));
                    SubscriptionAddonService.checkServiceAccess(billingUserid, 'templates', 1)
                        .then(result => {
                            if (result.status === 'EXCEEDED') {
                                SubscriptionAddonService.autoRecordOverage(billingUserid, 'templates', 1)
                                    .catch(err => commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `[templates basic] autoRecordOverage failed: ${err.message}`));
                            }
                        })
                        .catch(err => commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `[templates basic] checkServiceAccess failed: ${err.message}`));
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createTemplate error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

// =============================================================================
// Create Image Template — basic (C# createImageTemplate — lines 485-591)
// Uses getWhatsappCredentials(userid, secret) — 3-step upload process
// =============================================================================

/**
 * POST /createImageTemplate
 * Creates a WhatsApp image template via Meta Graph API.
 * Step 1: Create upload session → Step 2: Upload binary → Step 3: Create template
 * Requires: userid, secret, category, components, language, name, image
 */
router.post('/createImageTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Template Not Created', response: null };
    try {
        const { userid, secret, category, components, language, name, image } = req.body;

        if (!userid || !secret || !category || !components || !language || !name || !image) {
            response.responseMessage = 'Missing required fields: userid, secret, category, components, language, name, image';
            return res.status(200).json(response);
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createImageTemplate request: ${JSON.stringify(req.body)}`);

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                // Step 1: Create upload session
                const requestUrl1 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.app_id}/uploads?file_type=image/png&file_name=image&access_token=${cred.token}`;
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CreateImageTemplate1 URL: ${requestUrl1}`);

                const apiStep1Response = await whatsappUtils.createWhatsappImageTemplate1(requestUrl1, cred.token);
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CreateImageTemplate1 Response: ${apiStep1Response}`);

                const decodedStep1 = safeJsonParse(apiStep1Response);

                if (decodedStep1.id) {
                    // Step 2: Upload binary
                    const requestUrl2 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${decodedStep1.id}`;
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CreateImageTemplate2 URL: ${requestUrl2}`);

                    const apiStep2Response = await whatsappUtils.createWhatsappImageTemplate2(requestUrl2, cred.token, image);
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CreateImageTemplate2 Response: ${apiStep2Response}`);

                    const decodedStep2 = safeJsonParse(apiStep2Response);

                    if (decodedStep2.h && String(decodedStep2.h).length > 0) {
                        // Step 3: Create template with header handle (spread, don't mutate)
                        const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                        const finalComponents = [
                            ...components.filter(c => c.type !== 'header'),
                            {
                                example: { header_handle: [decodedStep2.h] },
                                format: 'image',
                                type: 'header'
                            }
                        ];
                        const apiRequest = { category, components: finalComponents, language, name };

                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE Image TEMPLATE URL: ${requestUrl}`);
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createImageTemplate payload: ${JSON.stringify(apiRequest)}`);

                        const apiResponse = await whatsappUtils.createWhatsappTemplate(requestUrl, cred.token, JSON.stringify(apiRequest));
                        const apiResponseDecoded = safeJsonParse(apiResponse);
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createImageTemplate response: ${JSON.stringify(apiResponseDecoded)}`);

                        if (apiResponse === 'N' || apiResponseDecoded.error) {
                            response.responseCode = '01';
                            response.responseMessage = apiResponseDecoded.error?.error_user_msg || apiResponseDecoded.error?.message || 'Image template creation failed';
                        } else {
                            response.responseCode = '00';
                            response.responseMessage = 'Image Template Created Successfully';
                            response.response = apiResponseDecoded;
                        }
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createImageTemplate error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

// =============================================================================
// V1 Create Image Template (C# v1.0/createImageTemplate — lines 593-699)
// Uses getWhatsappCredentialsV2(userid, phoneNumberId) — 3-step upload
// =============================================================================

/**
 * POST /v1.0/createImageTemplate
 * V1 image template creation with phoneNumberId-based credentials.
 * Requires: userid, phoneNumberId, category, components, language, name, image
 */
router.post('/v1.0/createImageTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Template Not Created', response: null };
    try {
        const { userid, phoneNumberId, category, components, language, name, image } = req.body;

        if (!userid || !phoneNumberId || !category || !components || !language || !name || !image) {
            response.responseMessage = 'Missing required fields: userid, phoneNumberId, category, components, language, name, image';
            return res.status(200).json(response);
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `v1.0/createImageTemplate request: ${JSON.stringify(req.body)}`);

        const spResObj = await WhatsappServices.getWhatsappCredentialsV2(userid, phoneNumberId);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                // 🔹 Step 1: Create upload session
                const requestUrl1 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.app_id}/uploads?file_type=image/png&file_name=image&access_token=${cred.token}`;
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CreateImageTemplateV1 step1 URL: ${requestUrl1}`);

                const apiStep1Response = await whatsappUtils.createWhatsappImageTemplate1(requestUrl1, cred.token);
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CreateImageTemplateV1 step1 Response: ${apiStep1Response}`);

                const decodedStep1 = safeJsonParse(apiStep1Response);

                if (decodedStep1.id) {
                    // 🔹 Step 2: Upload binary
                    const requestUrl2 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${decodedStep1.id}`;
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CreateImageTemplateV1 step2 URL: ${requestUrl2}`);

                    const apiStep2Response = await whatsappUtils.createWhatsappImageTemplate2(requestUrl2, cred.token, image);
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CreateImageTemplateV1 step2 Response: ${apiStep2Response}`);

                    const decodedStep2 = safeJsonParse(apiStep2Response);

                    if (decodedStep2.h && String(decodedStep2.h).length > 0) {
                        // 🔹 Step 3: Map named BODY → numeric and build final components

                        // components from frontend should include BODY (with named vars) and optionally FOOTER, etc.
                        const { components: metaBodyComponents, variableOrder, originalBody } =
                            TemplateVariableMapper.toMetaComponents(components);

                        commonFunction.writeLog(
                            LOG_LOCATION,
                            CONTROLLER_NAME,
                            `createImageTemplate variableOrder: ${JSON.stringify(variableOrder)}, originalBody: ${originalBody}`
                        );

                        // Build header component from uploaded image handle
                        const headerComponent = {
                            type: 'HEADER',           // Meta expects uppercase here
                            format: 'IMAGE',          // uppercase IMAGE per docs
                            example: {
                                header_handle: [decodedStep2.h]
                            }
                        };

                        // Take all non-header components (BODY, FOOTER, BUTTONS, etc.) from mapped components
                        const nonHeaderComponents = metaBodyComponents.filter(c => c.type !== 'HEADER');

                        const finalComponents = [
                            headerComponent,
                            ...nonHeaderComponents
                        ];

                        const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                        const apiRequest = { category, components: finalComponents, language, name };

                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE Image TEMPLATE URL: ${requestUrl}`);
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createImageTemplateV1 payload: ${JSON.stringify(apiRequest)}`);

                        const apiResponse = await whatsappUtils.createWhatsappTemplate(requestUrl, cred.token, JSON.stringify(apiRequest));
                        const apiResponseDecoded = safeJsonParse(apiResponse);
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createImageTemplateV1 response: ${JSON.stringify(apiResponseDecoded)}`);

                        if (apiResponse === 'N' || apiResponseDecoded.error) {
                            response.responseCode = '01';
                            response.responseMessage =
                                apiResponseDecoded.error?.error_user_msg ||
                                apiResponseDecoded.error?.message ||
                                'Image template creation failed';
                        } else {
                            response.responseCode = '00';
                            response.responseMessage = 'Image Template Created Successfully';
                            response.response = apiResponseDecoded;

                            // 🔹 Save variable mapping, same as text templates
                            if (originalBody && Array.isArray(variableOrder) && variableOrder.length > 0) {
                                WhatsappServices.saveWhatsappTemplateVariableMap(
                                    userid,
                                    phoneNumberId,
                                    name,
                                    originalBody,
                                    variableOrder
                                ).catch(err =>
                                    commonFunction.writeLog(
                                        LOG_LOCATION,
                                        CONTROLLER_NAME,
                                        `saveImageTemplateVariableMap error: ${err.message}`
                                    )
                                );
                            }
                        }
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `v1.0/createImageTemplate error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

// =============================================================================
// V1 Create Video Template (C# v1.0/createVideoTemplate — lines 701-819)
// Uses getWhatsappCredentialsV2 — 3-step upload with video/mp4
// =============================================================================

/**
 * POST /v1.0/createVideoTemplate
 * V1 video template creation. Same 3-step process, video/mp4 content type.
 * Requires: userid, phoneNumberId, category, components, language, name, video
 */
router.post('/v1.0/createVideoTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Template Not Created', response: null };
    try {
        const { userid, phoneNumberId, category, components, language, name, video } = req.body;

        if (!userid || !phoneNumberId || !category || !components || !language || !name || !video) {
            response.responseMessage = 'Missing required fields: userid, phoneNumberId, category, components, language, name, video';
            return res.status(200).json(response);
        }

        commonFunction.writeLog(
            LOG_LOCATION,
            CONTROLLER_NAME,
            `v1.0/createVideoTemplate request: ${JSON.stringify(req.body)}`
        );

        const spResObj = await WhatsappServices.getWhatsappCredentialsV2(userid, phoneNumberId);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                // Step 1: Create upload session for video
                const requestUrl1 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.app_id}/uploads?file_type=video/mp4&file_name=video&access_token=${cred.token}`;
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE VIDEO TEMPLATE step1 URL: ${requestUrl1}`);

                const apiStep1Response = await whatsappUtils.createWhatsappImageTemplate1(requestUrl1, cred.token);
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE VIDEO TEMPLATE step1 Response: ${apiStep1Response}`);

                const decodedStep1 = safeJsonParse(apiStep1Response);

                if (decodedStep1.id) {
                    // Step 2: Upload video binary
                    const requestUrl2 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${decodedStep1.id}`;
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE VIDEO TEMPLATE step2 URL: ${requestUrl2}`);

                    const apiStep2Response = await whatsappUtils.createWhatsappImageTemplate2(
                        requestUrl2,
                        cred.token,
                        video,
                        'video/mp4'
                    );
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE VIDEO TEMPLATE step2 Response: ${apiStep2Response}`);

                    const decodedStep2 = safeJsonParse(apiStep2Response);

                    if (decodedStep2.h && String(decodedStep2.h).length > 0) {
                        // Step 3: Map BODY named → numeric and build final components

                        const {
                            components: metaBodyComponents,
                            variableOrder,
                            originalBody
                        } = TemplateVariableMapper.toMetaComponents(components);

                        commonFunction.writeLog(
                            LOG_LOCATION,
                            CONTROLLER_NAME,
                            `createVideoTemplate variableOrder: ${JSON.stringify(variableOrder)}, originalBody: ${originalBody}`
                        );

                        const headerComponent = {
                            type: 'HEADER',
                            format: 'VIDEO',
                            example: {
                                header_handle: [decodedStep2.h]
                            }
                        };

                        const nonHeaderComponents = metaBodyComponents.filter(c => c.type !== 'HEADER');

                        const finalComponents = [
                            headerComponent,
                            ...nonHeaderComponents
                        ];

                        const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                        const apiRequest = { category, components: finalComponents, language, name };

                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE VIDEO TEMPLATE URL: ${requestUrl}`);
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE VIDEO TEMPLATE payload: ${JSON.stringify(apiRequest)}`);

                        const apiResponse = await whatsappUtils.createWhatsappTemplate(
                            requestUrl,
                            cred.token,
                            JSON.stringify(apiRequest)
                        );
                        const apiResponseDecoded = safeJsonParse(apiResponse);
                        commonFunction.writeLog(
                            LOG_LOCATION,
                            CONTROLLER_NAME,
                            `CREATE VIDEO TEMPLATE response: ${JSON.stringify(apiResponseDecoded)}`
                        );

                        if (apiResponse === 'N' || apiResponseDecoded.error) {
                            response.responseCode = '01';
                            response.responseMessage =
                                apiResponseDecoded.error?.error_user_msg ||
                                apiResponseDecoded.error?.message ||
                                'Video template creation failed';
                        } else {
                            response.responseCode = '00';
                            response.responseMessage = 'Video Template Created Successfully';
                            response.response = apiResponseDecoded;

                            // Save mapping for named placeholders
                            if (originalBody && Array.isArray(variableOrder) && variableOrder.length > 0) {
                                WhatsappServices.saveWhatsappTemplateVariableMap(
                                    userid,
                                    phoneNumberId,
                                    name,
                                    originalBody,
                                    variableOrder
                                ).catch(err =>
                                    commonFunction.writeLog(
                                        LOG_LOCATION,
                                        CONTROLLER_NAME,
                                        `saveVideoTemplateVariableMap error: ${err.message}`
                                    )
                                );
                            }
                        }
                    } else if (decodedStep2.debug_info) {
                        response.responseMessage = decodedStep2.debug_info.message || 'Issue While Uploading File';
                        response.response = decodedStep2.debug_info;
                    }
                } else if (decodedStep1.debug_info) {
                    response.responseMessage = decodedStep1.debug_info.message || 'Issue While Uploading File';
                    response.response = decodedStep1.debug_info;
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(
            LOG_LOCATION,
            CONTROLLER_NAME,
            `v1.0/createVideoTemplate error: ${ex.toString()}`
        );
        return res.status(500).json(response);
    }
});

// =============================================================================
// V1 Create Media Template (C# v1.0/createMediaTemplate — lines 821-946)
// Generic: handles image, video, document via mediaType param
// =============================================================================

/**
 * POST /v1.0/createMediaTemplate
 * Generic media template creation. Determines MIME type from mediaType field.
 * Requires: userid, phoneNumberId, category, components, language, name, media, mediaType
 */
router.post('/v1.0/createMediaTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Template Not Created', response: null };
    try {
        const { userid, phoneNumberId, category, components, language, name, media, mediaType } = req.body;

        if (!userid || !phoneNumberId || !category || !components || !language || !name || !media || !mediaType) {
            response.responseMessage = 'Missing required fields: userid, phoneNumberId, category, components, language, name, media, mediaType';
            return res.status(200).json(response);
        }

        // Issue #8: Validate mediaType before proceeding
        const MEDIA_TYPE_MAP = {
            image: { mimeType: 'image/png', format: 'image', fileLength: '250000' },
            video: { mimeType: 'video/mp4', format: 'video', fileLength: '2500000' },
            document: { mimeType: 'application/pdf', format: 'document', fileLength: '1000000' }
        };
        const mediaConfig = MEDIA_TYPE_MAP[mediaType];
        if (!mediaConfig) {
            response.responseMessage = `Invalid mediaType: ${mediaType}. Must be one of: image, video, document`;
            return res.status(200).json(response);
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `v1.0/createMediaTemplate request: ${JSON.stringify(req.body)}`);

        const spResObj = await WhatsappServices.getWhatsappCredentialsV2(userid, phoneNumberId);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const { mimeType, format, fileLength } = mediaConfig;

                // Step 1: Create upload session
                const requestUrl1 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.app_id}/uploads?file_length=${fileLength}&file_type=${mimeType}&file_name=${mediaType}&access_token=${cred.token}`;
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE MEDIA TEMPLATE step1 URL: ${requestUrl1}`);

                const apiStep1Response = await whatsappUtils.createWhatsappImageTemplate1(requestUrl1, cred.token);
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE MEDIA TEMPLATE step1 Response: ${apiStep1Response}`);

                const decodedStep1 = safeJsonParse(apiStep1Response);

                if (decodedStep1.id) {
                    // Step 2: Upload binary
                    const requestUrl2 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${decodedStep1.id}`;
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE MEDIA TEMPLATE step2 URL: ${requestUrl2}`);

                    const apiStep2Response = await whatsappUtils.createWhatsappImageTemplate2(requestUrl2, cred.token, media, mimeType);
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE MEDIA TEMPLATE step2 Response: ${apiStep2Response}`);

                    const decodedStep2 = safeJsonParse(apiStep2Response);

                    if (decodedStep2.h && String(decodedStep2.h).length > 0) {
                        // Step 3: Create template
                        const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                        const finalComponents = [
                            ...components.filter(c => c.type !== 'header'),
                            {
                                example: { header_handle: [decodedStep2.h] },
                                format: format,
                                type: 'header'
                            }
                        ];
                        const apiRequest = { category, components: finalComponents, language, name };

                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE MEDIA TEMPLATE URL: ${requestUrl}`);
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE MEDIA TEMPLATE payload: ${JSON.stringify(apiRequest)}`);

                        const apiResponse = await whatsappUtils.createWhatsappTemplate(requestUrl, cred.token, JSON.stringify(apiRequest));
                        const apiResponseDecoded = safeJsonParse(apiResponse);
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE MEDIA TEMPLATE response: ${JSON.stringify(apiResponseDecoded)}`);

                        if (apiResponse === 'N' || apiResponseDecoded.error) {
                            response.responseCode = '01';
                            response.responseMessage = apiResponseDecoded.error?.error_user_msg || apiResponseDecoded.error?.message || 'Media template creation failed';
                        } else {
                            response.responseCode = '00';
                            response.responseMessage = 'Media Template Created Successfully';
                            response.response = apiResponseDecoded;
                        }
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `v1.0/createMediaTemplate error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

// =============================================================================
// V1 Create Document Template (C# v1.0/createDocumentTemplate — lines 948-1060)
// Fixed to application/pdf — 3-step upload
// =============================================================================

/**
 * POST /v1.0/createDocumentTemplate
 * Document template creation (PDF only). Same 3-step upload process.
 * Requires: userid, phoneNumberId, category, components, language, name, document
 */
router.post('/v1.0/createDocumentTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Template Not Created', response: null };
    try {
        const { userid, phoneNumberId, category, components, language, name, document: docData } = req.body;

        if (!userid || !phoneNumberId || !category || !components || !language || !name || !docData) {
            response.responseMessage = 'Missing required fields: userid, phoneNumberId, category, components, language, name, document';
            return res.status(200).json(response);
        }

        commonFunction.writeLog(
            LOG_LOCATION,
            CONTROLLER_NAME,
            `v1.0/createDocumentTemplate request: ${JSON.stringify(req.body)}`
        );

        const spResObj = await WhatsappServices.getWhatsappCredentialsV2(userid, phoneNumberId);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const mediaType = 'application/pdf';
                const format = 'DOCUMENT';

                // Step 1: Create upload session
                const requestUrl1 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.app_id}/uploads?file_type=${mediaType}&file_name=document&access_token=${cred.token}`;
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE DOCUMENT TEMPLATE step1 URL: ${requestUrl1}`);

                const apiStep1Response = await whatsappUtils.createWhatsappImageTemplate1(requestUrl1, cred.token);
                commonFunction.writeLog(
                    LOG_LOCATION,
                    CONTROLLER_NAME,
                    `CREATE DOCUMENT TEMPLATE step1 Response: ${apiStep1Response}`
                );

                const decodedStep1 = safeJsonParse(apiStep1Response);

                if (decodedStep1.id) {
                    // Step 2: Upload document binary
                    const requestUrl2 = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${decodedStep1.id}`;
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE DOCUMENT TEMPLATE step2 URL: ${requestUrl2}`);

                    const apiStep2Response = await whatsappUtils.createWhatsappImageTemplate2(
                        requestUrl2,
                        cred.token,
                        docData,
                        mediaType
                    );
                    commonFunction.writeLog(
                        LOG_LOCATION,
                        CONTROLLER_NAME,
                        `CREATE DOCUMENT TEMPLATE step2 Response: ${apiStep2Response}`
                    );

                    const decodedStep2 = safeJsonParse(apiStep2Response);

                    if (decodedStep2.h && String(decodedStep2.h).length > 0) {
                        // Step 3: Map BODY named → numeric and build final components

                        const {
                            components: metaBodyComponents,
                            variableOrder,
                            originalBody
                        } = TemplateVariableMapper.toMetaComponents(components);

                        commonFunction.writeLog(
                            LOG_LOCATION,
                            CONTROLLER_NAME,
                            `createDocumentTemplate variableOrder: ${JSON.stringify(variableOrder)}, originalBody: ${originalBody}`
                        );

                        const headerComponent = {
                            type: 'HEADER',
                            format: format,
                            example: {
                                header_handle: [decodedStep2.h]
                            }
                        };

                        const nonHeaderComponents = metaBodyComponents.filter(c => c.type !== 'HEADER');

                        const finalComponents = [
                            headerComponent,
                            ...nonHeaderComponents
                        ];

                        const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                        const apiRequest = { category, components: finalComponents, language, name };

                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREATE DOCUMENT TEMPLATE URL: ${requestUrl}`);
                        commonFunction.writeLog(
                            LOG_LOCATION,
                            CONTROLLER_NAME,
                            `CREATE DOCUMENT TEMPLATE payload: ${JSON.stringify(apiRequest)}`
                        );

                        const apiResponse = await whatsappUtils.createWhatsappTemplate(
                            requestUrl,
                            cred.token,
                            JSON.stringify(apiRequest)
                        );
                        const apiResponseDecoded = safeJsonParse(apiResponse);
                        commonFunction.writeLog(
                            LOG_LOCATION,
                            CONTROLLER_NAME,
                            `CREATE DOCUMENT TEMPLATE response: ${JSON.stringify(apiResponseDecoded)}`
                        );

                        if (apiResponse === 'N' || apiResponseDecoded.error) {
                            response.responseCode = '01';
                            response.responseMessage =
                                apiResponseDecoded.error?.error_user_msg ||
                                apiResponseDecoded.error?.message ||
                                'Document template creation failed';
                        } else {
                            response.responseCode = '00';
                            response.responseMessage = 'Document Template Created Successfully';
                            response.response = apiResponseDecoded;

                            // Save mapping for named placeholders
                            if (originalBody && Array.isArray(variableOrder) && variableOrder.length > 0) {
                                WhatsappServices.saveWhatsappTemplateVariableMap(
                                    userid,
                                    phoneNumberId,
                                    name,
                                    originalBody,
                                    variableOrder
                                ).catch(err =>
                                    commonFunction.writeLog(
                                        LOG_LOCATION,
                                        CONTROLLER_NAME,
                                        `saveDocumentTemplateVariableMap error: ${err.message}`
                                    )
                                );
                            }
                        }
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(
            LOG_LOCATION,
            CONTROLLER_NAME,
            `v1.0/createDocumentTemplate error: ${ex.toString()}`
        );
        return res.status(500).json(response);
    }
});

// =============================================================================
// Get Templates (C# getTemplates — lines 1118-1193)
// Fetches templates from Meta and saves each with encodeEmoji processing
// =============================================================================

/**
 * POST /getTemplates
 * Fetches WhatsApp message templates from Meta Graph API and saves them locally.
 * Requires: userid, secret
 */
router.post('/getTemplates', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Templates Not Found', response: null };
    try {
        const { userid, secret } = req.body;

        if (!userid || !secret) {
            response.responseMessage = 'Missing required fields: userid, secret';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappTemplates(requestUrl, token);
                const templatesResponse = safeJsonParse(apiResponse);

                // load mapping rows: one per template created via your API
                const mapRows = await WhatsappServices.getWhatsappTemplateVariableMap(userid, cred.phone_no_id);

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `GET TEMPLATES: ${JSON.stringify(mapRows)}`);


                const dbVariableMap = {};
                for (const row of mapRows) {
                    const tplName = row.template_name;
                    if (!tplName) continue;

                    let order = [];

                    if (Array.isArray(row.variable_order_json)) {
                        order = row.variable_order_json;
                    } else if (typeof row.variable_order_json === 'string' && row.variable_order_json.length > 0) {
                        try {
                            order = JSON.parse(row.variable_order_json);
                        } catch (e) {
                            order = [];
                        }
                    }

                    dbVariableMap[tplName] = {
                        originalBody: row.original_body,
                        variableOrder: order
                    };
                }

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `GET TEMPLATES DERIVED MAP: ${JSON.stringify(dbVariableMap)}`);


                if (templatesResponse.data && Array.isArray(templatesResponse.data)) {
                    templatesResponse.data = TemplateVariableMapper.mapMetaTemplatesForFrontend(
                        templatesResponse.data,
                        dbVariableMap
                    );
                }

                response.responseCode = '00';
                response.responseMessage = 'Templates Fetched Successfully';
                response.response = templatesResponse;

                if (templatesResponse.data && templatesResponse.data.length > 0) {
                    for (const template of templatesResponse.data) {
                        try {
                            // AFTER — encodes every string field in the entire template object
                            // const encodedTemplate = encodeTemplateForStorage(template);
                            const encodedTemplate = encodeTemplateForStorage(template);

                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, ` encoded template : ${JSON.stringify(encodedTemplate)}`);


                            await WhatsappServices.saveWhatsappTemplate(
                                userid,
                                cred.phone_no_id,
                                template.name,
                                JSON.stringify(encodedTemplate)
                            );
                        } catch (ex2) {
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getTemplates save error: ${ex2.toString()}`);
                        }
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getTemplates error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

router.post('/v2.0/getTemplates', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Templates Not Found', response: null };
    try {
        const { userid, secret, includeSystemTemplates = false, onlyConsentTemplates = false } = req.body;
        const onlyConsent = onlyConsentTemplates === true || ['true', '1'].includes(String(onlyConsentTemplates).trim().toLowerCase());

        if (!userid || !secret) {
            response.responseMessage = 'Missing required fields: userid, secret';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappTemplates(requestUrl, token);
                const templatesResponse = safeJsonParse(apiResponse);

                // Load variable order map
                const mapRows = await WhatsappServices.getWhatsappTemplateVariableMap(userid, cred.phone_no_id);
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `GET TEMPLATES: ${JSON.stringify(mapRows)}`);

                const dbVariableMap = {};
                for (const row of mapRows) {
                    const tplName = row.template_name;
                    if (!tplName) continue;

                    let order = [];
                    if (Array.isArray(row.variable_order_json)) {
                        order = row.variable_order_json;
                    } else if (typeof row.variable_order_json === 'string' && row.variable_order_json.length > 0) {
                        try { order = JSON.parse(row.variable_order_json); } catch (e) { order = []; }
                    }

                    dbVariableMap[tplName] = {
                        originalBody: row.original_body,
                        variableOrder: order
                    };
                }

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `GET TEMPLATES DERIVED MAP: ${JSON.stringify(dbVariableMap)}`);

                // 🔹 Load system template names
                const systemTemplateRows = await WhatsappServices.getWhatsappSystemTemplates(userid, cred.phone_no_id);
                const systemTemplateSet = new Set(systemTemplateRows.map(r => r.template_name));

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `SYSTEM TEMPLATES: ${JSON.stringify([...systemTemplateSet])}`);

                // 🔹 Load consent template names (DB-flagged). If the SP/table is
                // not deployed yet, fall back to name-based matching only.
                const isConsentTemplateName = (name) =>
                    typeof name === 'string' && name.toLowerCase().includes('consent');

                let consentTemplateSet = new Set();
                try {
                    const consentTemplateRows = await WhatsappServices.getWhatsappConsentTemplates(userid, cred.phone_no_id);
                    consentTemplateSet = new Set(consentTemplateRows.map(r => r.template_name));
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CONSENT TEMPLATES: ${JSON.stringify([...consentTemplateSet])}`);
                } catch (consentErr) {
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CONSENT TEMPLATES LOAD WARN: ${consentErr.message}`);
                }

                if (templatesResponse.data && Array.isArray(templatesResponse.data)) {
                    // 🔹 Enrich each template with variable mapping + is_system_template/is_consent_template flags
                    templatesResponse.data = TemplateVariableMapper.mapMetaTemplatesForFrontend(
                        templatesResponse.data,
                        dbVariableMap
                    ).map(tpl => ({
                        ...tpl,
                        is_system_template: systemTemplateSet.has(tpl.name),
                        is_consent_template: consentTemplateSet.has(tpl.name) || isConsentTemplateName(tpl.name)
                    }));

                    // 🔹 Filter out system templates unless caller explicitly asks for them
                    if (!includeSystemTemplates) {
                        templatesResponse.data = templatesResponse.data.filter(
                            tpl => !tpl.is_system_template
                        );
                    }

                    // 🔹 Keep only consent templates when explicitly requested
                    if (onlyConsent) {
                        templatesResponse.data = templatesResponse.data.filter(
                            tpl => tpl.is_consent_template
                        );
                    }
                }

                response.responseCode = '00';
                response.responseMessage = 'Templates Fetched Successfully';
                response.response = templatesResponse;

                // Save each template to DB (existing emoji encoding, unchanged)
                const allTemplates = safeJsonParse(apiResponse); // re-use original unfiltered for DB save
                if (allTemplates.data && allTemplates.data.length > 0) {
                    for (const template of allTemplates.data) {
                        try {
                            // AFTER — encodes every string field in the entire template object
                            // const encodedTemplate = encodeTemplateForStorage(template);
                            const encodedTemplate = encodeTemplateForStorage(template);
                            // const encodedTemplate = JSON.stringify(encodedTemplate1);

                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, ` encoded template : ${JSON.stringify(encodedTemplate)}`);


                            await WhatsappServices.saveWhatsappTemplate(
                                userid,
                                cred.phone_no_id,
                                template.name,
                                JSON.stringify(encodedTemplate)
                            );
                        } catch (ex2) {
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getTemplates save error: ${ex2.toString()}`);
                        }
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getTemplates error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});


// =============================================================================
// Templates Attributes
// =============================================================================

router.post('/v1.0/templateAttributes/group', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Group not saved', response: null };

    try {
        const { groupKey, groupName, description } = req.body;

        if (!groupKey || !groupName) {
            response.responseMessage = 'Missing required fields: groupKey, groupName';
            return res.status(200).json(response);
        }

        const result = await WhatsappServices.saveTemplateAttributeGroup(
            groupKey,
            groupName,
            description || null
        );

        response.responseCode = '00';
        response.responseMessage = 'Group saved successfully';
        response.response = result;
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, 'TemplateAttributes', `saveGroup error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

router.post('/v1.0/templateAttributes/attribute', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Attribute not saved', response: null };

    try {
        const { groupKey, attrKey, attrLabel, description, sortOrder } = req.body;

        if (!groupKey || !attrKey || !attrLabel) {
            response.responseMessage = 'Missing required fields: groupKey, attrKey, attrLabel';
            return res.status(200).json(response);
        }

        const result = await WhatsappServices.saveTemplateAttribute(
            groupKey,
            attrKey,
            attrLabel,
            description || null,
            Number.isInteger(sortOrder) ? sortOrder : 0
        );

        response.responseCode = '00';
        response.responseMessage = 'Attribute saved successfully';
        response.response = result;
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, 'TemplateAttributes', `saveAttribute error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

router.get('/v1.0/templateAttributes/groups', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Groups not found', response: null };

    try {
        const groups = await WhatsappServices.getTemplateAttributeGroups();

        response.responseCode = '00';
        response.responseMessage = 'Groups fetched successfully';
        response.response = groups;
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, 'TemplateAttributes', `getGroups error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

router.get('/v1.0/templateAttributes', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Attributes not found', response: null };

    try {
        const { groupKey } = req.query;

        const attrs = await WhatsappServices.getTemplateAttributes(
            groupKey && groupKey.trim() !== '' ? groupKey : null
        );

        response.responseCode = '00';
        response.responseMessage = 'Attributes fetched successfully';
        response.response = attrs;
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, 'TemplateAttributes', `getAttributes error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

// Mark a template as system
router.post('/v1.0/markSystemTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed to mark system template', response: null };
    try {
        const { userid, phoneNumberId, templateName, description } = req.body;

        if (!userid || !phoneNumberId || !templateName) {
            response.responseMessage = 'Missing required fields: userid, phoneNumberId, templateName';
            return res.status(200).json(response);
        }

        await WhatsappServices.saveWhatsappSystemTemplate(userid, phoneNumberId, templateName, description || null);

        response.responseCode = '00';
        response.responseMessage = 'Template marked as system template';
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `markSystemTemplate error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

// Unmark a template as system
router.post('/v1.0/unmarkSystemTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed to unmark system template', response: null };
    try {
        const { userid, phoneNumberId, templateName } = req.body;

        if (!userid || !phoneNumberId || !templateName) {
            response.responseMessage = 'Missing required fields: userid, phoneNumberId, templateName';
            return res.status(200).json(response);
        }

        await WhatsappServices.removeWhatsappSystemTemplate(userid, phoneNumberId, templateName);

        response.responseCode = '00';
        response.responseMessage = 'Template unmarked as system template';
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `unmarkSystemTemplate error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

// Get all system templates for a user
router.post('/v1.0/getSystemTemplates', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'System templates not found', response: null };
    try {
        const { userid, phoneNumberId } = req.body;

        if (!userid || !phoneNumberId) {
            response.responseMessage = 'Missing required fields: userid, phoneNumberId';
            return res.status(200).json(response);
        }

        const rows = await WhatsappServices.getWhatsappSystemTemplates(userid, phoneNumberId);

        response.responseCode = '00';
        response.responseMessage = 'System templates fetched successfully';
        response.response = rows;
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getSystemTemplates error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

// =============================================================================
// Pricing Plans
// =============================================================================

/**
 * POST /getPricingPlans
 * Fetches pricing plans from DB and groups by plan_type.
 * Converted from C# getPricingPlans (lines 1323–1374).
 */
router.post('/getPricingPlans', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    try {
        const spResObj = await WhatsappServices.getPricingPlans(req.body);

        if (spResObj && spResObj.length > 0) {
            // Group by plan_type (mirrors C# GroupBy logic)
            const grouped = {};
            for (const item of spResObj) {
                if (!grouped[item.plan_type]) {
                    grouped[item.plan_type] = {
                        id: item.id,
                        duration: item.duration,
                        indate: item.indate,
                        plan_type: item.plan_type,
                        status: item.status,
                        trial_available: item.trial_available,
                        features: []
                    };
                }
                grouped[item.plan_type].features.push({
                    available: item.available,
                    description: item.description,
                    duration: item.duration,
                    feature_name: item.feature_name,
                    feature_status: item.feature_status,
                    id: item.id,
                    indate: item.indate,
                    remark: item.remark,
                    status: item.status,
                    trial_available: item.trial_available
                });
            }

            response.responseCode = '00';
            response.responseMessage = 'Plans Fetched Successfully';
            response.data = Object.values(grouped);
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getPricingPlans error: ${ex.toString()}`);
        response.responseMessage = ex.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Test Endpoint
// =============================================================================

/**
 * Remove emoji characters from a string.
 * Mirrors C# WhatsappUtils.RemoveEmojis.
 */
function removeEmojis(str) {
    if (!str) return str;
    return str.replace(
        /[\u{1F600}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F000}-\u{1FFFF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu,
        ''
    );
}

/**
 * POST /test
 * Test endpoint — runs RemoveEmojis on the userid field.
 * Converted from C# testV1 (lines 10203–10228).
 */
router.post('/test', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };
    try {
        response.response = removeEmojis(req.body.userid);
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `test error: ${ex.toString()}`);
        response.responseMessage = ex.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// WhatsApp Message Cron
// =============================================================================

/**
 * GET /whatsappMessageCron
 * Processes queued WhatsApp messages: sends each via Meta API,
 * saves conversation, and marks as sent in DB.
 * Converted from C# whatsappMessageCron (lines 12482–12556).
 */
router.get('/whatsappMessageCron', async (req, res) => {
    const response = { responseCode: '00', responseMessage: 'Success' };
    try {
        const spResObj = await WhatsappServices.getQueuedWhatsappMessages();

        if (spResObj && spResObj.length > 0) {
            let queuedSendsCount = 0;
            for (const datapoint of spResObj) {
                // Task #12: Apply rate limiting and random jitter between consecutive queued sends
                if (queuedSendsCount > 0) {
                    await applySendPacing({
                        channelKey: datapoint.phone_no_id || datapoint.business_acc_id
                    });
                }
                queuedSendsCount++;

                // Task #23: Dispatch-Time Final Gate for queued messages
                const consentStatus = await CampaignServices.getContactConsentStatus(datapoint.fk_user_id, datapoint.mobile);
                if (consentStatus && consentStatus.opt_in === 0) {
                    await WhatsappServices.updateQueuedWhatsappMessages(datapoint.id, 'F');
                    continue;
                }

                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${datapoint.phone_no_id}/messages`;
                const token = datapoint.token;

                const apiRequest = {
                    messaging_product: 'whatsapp',
                    recipient_type: 'individual',
                    text: {
                        body: datapoint.message,
                        preview_url: true
                    },
                    to: datapoint.mobile,
                    type: 'text'
                };

                const payload = JSON.stringify(apiRequest);
                let apiResponse = null;
                try {
                    apiResponse = await whatsappUtils.sendMessage(requestUrl, token, payload);
                } catch (sendErr) {
                    apiResponse = { error: { message: sendErr.message } };
                }

                let parsedMeta = null;
                try {
                    parsedMeta = typeof apiResponse === 'string' ? JSON.parse(apiResponse) : apiResponse;
                } catch (_) { }

                // Task #14 & #11: Only mark sent ('Y') on confirmed Meta acceptance (messages[0].id exists)
                const isConfirmedSent = parsedMeta &&
                                      Array.isArray(parsedMeta.messages) &&
                                      parsedMeta.messages.length > 0 &&
                                      Boolean(parsedMeta.messages[0].id);

                if (isConfirmedSent) {
                    const messageId = parsedMeta.messages[0].id;
                    try {
                        await WhatsappServices.insertWhatsappConversationV3(
                            datapoint.phone_no_id, datapoint.mobile, datapoint.message, messageId, '1', 'text', ''
                        );
                    } catch (error) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `whatsappMessageCron conversation save error: ${error.message}`);
                    }

                    // Task #11: On Meta acceptance, insert aks_whatsapp_logs row with category='MESSAGE' and wamid
                    try {
                        const recipientMobile = parsedMeta?.contacts?.[0]?.wa_id || datapoint.mobile;
                        const businessId = datapoint.business_acc_id || '';
                        const phoneNumberId = datapoint.phone_no_id || '';
                        const userId = datapoint.fk_user_id || businessId || '';
                        await WhatsappServices.insertWhatsappLogs(
                            userId,
                            recipientMobile,
                            'accepted',
                            messageId,
                            parsedMeta?.messaging_product || 'whatsapp',
                            'MESSAGE',
                            '', // campaign_id
                            '', // template_name
                            'accepted',
                            '', // error
                            '', // error_code
                            businessId,
                            phoneNumberId
                        );
                    } catch (logErr) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `whatsappMessageCron log error: ${logErr.message}`);
                    }

                    await WhatsappServices.updateQueuedWhatsappMessages(datapoint.id, 'Y');
                } else {
                    const errorDetail = parsedMeta?.error?.message || parsedMeta?.error?.error_data?.details || (typeof apiResponse === 'string' ? apiResponse : 'Meta dispatch failed');
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `whatsappMessageCron send FAILED: datapoint.id=${datapoint.id} mobile=${datapoint.mobile} error="${errorDetail}"`);
                    await WhatsappServices.updateQueuedWhatsappMessages(datapoint.id, 'F');
                }
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `whatsappMessageCron response: ${apiResponse}`);
            }

            response.responseCode = '00';
            response.responseMessage = 'Message Send Successfully';
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `whatsappMessageCron error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Template Management — Edit, Delete, Details, Analytics
// =============================================================================

/**
 * POST /editTemplate
 * Edits an existing template via Meta Graph API.
 * Converted from C# editTemplate (lines 1062–1116).
 */
router.post('/editTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Template Not Created', response: null };
    try {
        const { userid, secret, category, components, language, name, templateId } = req.body;

        if (!userid || !secret || !templateId) {
            response.responseMessage = 'Missing required fields: userid, secret, templateId';
            return res.status(200).json(response);
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `editTemplate request: ${JSON.stringify(req.body)}`);

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const apiRequest = { components, category, language, name };
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${templateId}`;
                const token = cred.token;

                const payload = JSON.stringify(apiRequest);
                const apiResponse = await whatsappUtils.editWhatsappTemplate(requestUrl, token, payload);

                response.responseCode = '00';
                response.responseMessage = 'Template Edited Successfully';
                response.response = apiResponse;
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `editTemplate error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getTemplateAnalytics
 * Fetches all templates from Meta and counts approved/pending/rejected.
 * Converted from C# getTemplateAnalyticsV1 (lines 1195–1274).
 */
router.post('/v1.0/getTemplateAnalytics', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Templates Not Found', response: null };
    try {
        const { userid } = req.body;

        if (!userid) {
            response.responseMessage = 'Missing required field: userid';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, '');

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappTemplates(requestUrl, token);
                const templatesResponse = safeJsonParse(apiResponse);

                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
                response.response = templatesResponse;

                if (templatesResponse.data && templatesResponse.data.length > 0) {
                    let approved = 0, pending = 0, rejected = 0, total = 0;
                    for (const template of templatesResponse.data) {
                        if (template.status === 'APPROVED') { approved++; total++; }
                        else if (template.status === 'PENDING') { pending++; total++; }
                        else if (template.status === 'REJECTED') { rejected++; total++; }
                    }

                    // Note: C# has a bug where it sets rejected/total to pending value.
                    // Faithfully replicating that bug here.
                    response.response = {
                        approved: String(approved),
                        pending: String(pending),
                        rejected: String(pending),
                        total: String(pending),
                        lastTemplate: templatesResponse.data[0].name
                    };
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `v1.0/getTemplateAnalytics error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getTemplates
 * Fetches templates from Meta using V2 credentials (phoneNumberId).
 * Converted from C# getTemplatesV1 (lines 1276–1321).
 */
router.post('/v1.0/getTemplates', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Templates Not Found', response: null };
    try {
        const { userid, phoneNumberId } = req.body;

        if (!userid || !phoneNumberId) {
            response.responseMessage = 'Missing required fields: userid, phoneNumberId';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentialsV2(userid, phoneNumberId);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappTemplates(requestUrl, token);
                const templatesResponse = safeJsonParse(apiResponse);

                response.responseCode = '00';
                response.responseMessage = 'Templates Fetched Successfully';
                response.response = templatesResponse;
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `v1.0/getTemplates error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /getTemplateDetails
 * Fetches a single template by name from Meta Graph API.
 * Converted from C# getTemplateDetails (lines 1376–1435).
 */
router.post('/getTemplateDetails', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Templates Not Found', response: null };
    try {
        const { userid, secret, templateId } = req.body;

        if (!userid || !secret || !templateId) {
            response.responseMessage = 'Missing required fields: userid, secret, templateId';
            return res.status(200).json(response);
        }

        // Authorization check (matches C# authHeader + IP validation)
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates?name=${templateId}`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappPerticularTemplates(requestUrl, token);
                const templatesResponse = safeJsonParse(apiResponse);

                if (templatesResponse.data && templatesResponse.data.length > 0) {
                    response.responseCode = '00';
                    response.responseMessage = 'Template Details Fetched Successfully';
                    response.response = templatesResponse.data[0];
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getTemplateDetails error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteTemplate
 * Deletes a template by name via Meta Graph API.
 * Converted from C# deleteTemplate (lines 1437–1507).
 */
router.post('/deleteTemplate', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Template Deletetion Failed', response: null };
    try {
        const { userid, secret, templateId } = req.body;

        if (!userid || !secret || !templateId) {
            response.responseMessage = 'Missing required fields: userid, secret, templateId';
            return res.status(200).json(response);
        }

        // Authorization check (matches C# authHeader + IP validation)
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates?name=${templateId}`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappDeleteTemplate(requestUrl, token);
                const templatesResponse = safeJsonParse(apiResponse);

                if (templatesResponse.success) {
                    response.responseCode = '00';
                    response.responseMessage = 'Template Deleted Successfully';
                } else if (templatesResponse.error) {
                    response.responseCode = '02';
                    response.responseMessage = templatesResponse.error.error_user_title;
                } else {
                    response.responseCode = '02';
                    response.responseMessage = 'Template Deletetion Failed';
                }

                response.response = templatesResponse;
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.response = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `deleteTemplate error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

// =============================================================================
// QR Code Endpoints
// =============================================================================

/**
 * POST /getQRCode
 * Fetches QR code data from DB (no Meta API call).
 * Converted from C# getQRCode (lines 10677–10720).
 */
router.post('/getQRCode', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        const { userid, secret } = req.body;

        if (!userid || !secret) {
            response.responseMessage = 'Missing required fields: userid, secret';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappQrCode(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'QR Code generated Successfully';
                response.response = {
                    qr_image_url: cred.Extra,
                    deep_link_url: cred.Message,
                    code: '00',
                    prefilled_message: 'Hii'
                };
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getQRCode error: ${ex.toString()}`);
        response.responseMessage = ex.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getWhatsappQRCode
 * Generates QR code via Meta Graph API.
 * Converted from C# getWhatsappQRCode (lines 10722–10778).
 */
router.post('/getWhatsappQRCode', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        const { userid, secret, message } = req.body;

        if (!userid || !secret) {
            response.responseMessage = 'Missing required fields: userid, secret';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.phone_no_id}/message_qrdls`;
                const token = cred.token;
                const apiRequest = {
                    prefilled_message: message,
                    generate_qr_image: 'PNG'
                };

                const payload = JSON.stringify(apiRequest);
                const apiResponse = await whatsappUtils.sendMessage(requestUrl, token, payload);

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getWhatsappQRCode response: ${apiResponse}`);

                const templatesResponse = safeJsonParse(apiResponse);

                response.responseCode = '00';
                response.responseMessage = 'QR Code generated Successfully';
                response.response = templatesResponse;
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getWhatsappQRCode error: ${ex.toString()}`);
        response.responseMessage = ex.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/generateWhatsappQRCode
 * Generates QR code via Meta API and saves to DB.
 * Converted from C# getWhatsappQRCodeV1 (lines 10780–10842).
 */
router.post('/v1.0/generateWhatsappQRCode', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        const { userid, secret, message } = req.body;

        if (!userid || !secret) {
            response.responseMessage = 'Missing required fields: userid, secret';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.phone_no_id}/message_qrdls`;
                const token = cred.token;
                const apiRequest = {
                    prefilled_message: message,
                    generate_qr_image: 'PNG'
                };

                const payload = JSON.stringify(apiRequest);
                const apiResponse = await whatsappUtils.sendMessage(requestUrl, token, payload);

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `v1.0/generateWhatsappQRCode response: ${apiResponse}`);

                const templatesResponse = safeJsonParse(apiResponse);

                // Save QR to DB if code is present
                if (templatesResponse.code && String(templatesResponse.code).length > 0) {
                    await WhatsappServices.generateWhatsappQrCode(
                        userid, templatesResponse.qr_image_url, templatesResponse.deep_link_url
                    );
                }

                response.responseCode = '00';
                response.responseMessage = 'QR Code generated Successfully';
                response.response = templatesResponse;
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `v1.0/generateWhatsappQRCode error: ${ex.toString()}`);
        response.responseMessage = ex.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Catalog Endpoints
// =============================================================================

/**
 * POST /getCatalogItems
 * Fetches product catalogs then items from Meta Graph API (two-step).
 * Converted from C# getCatalogItems (lines 11297–11368).
 */
router.post('/getCatalogItems', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Items Not Found', response: null };
    try {
        const { userid, secret } = req.body;

        if (!userid || !secret) {
            response.responseMessage = 'Missing required fields: userid, secret';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                // Step 1: Get product catalogs
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/product_catalogs`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappTemplates(requestUrl, token);
                const catalogResponse = safeJsonParse(apiResponse);

                if (catalogResponse.data && catalogResponse.data.length > 0) {
                    const catalogId = catalogResponse.data[0].id;

                    // Step 2: Get products from first catalog
                    const requestUrl2 = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${catalogId}/products`;
                    const apiResponse2 = await whatsappUtils.whatsappTemplates(requestUrl2, token);
                    const catalogItemsResponse = safeJsonParse(apiResponse2);

                    response.response = {
                        catalog: catalogResponse.data[0],
                        items: catalogItemsResponse.data
                    };
                    response.responseCode = '00';
                    response.responseMessage = 'Catalog items Fetched Successfully';
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getCatalogItems error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /getCatalogues
 * Fetches product catalogs from Meta Graph API.
 * Converted from C# getCatalogues (lines 11548–11612).
 * Note: C# uses v20.0 for this endpoint.
 */
router.post('/getCatalogues', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'User Invitation Failed', response: null };
    try {
        const { userid, secret } = req.body;

        if (!userid || !secret) {
            response.responseMessage = 'Missing required fields: userid, secret';
            return res.status(200).json(response);
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getCatalogues request: ${JSON.stringify(req.body)}`);

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                // C# uses v20.0 for product_catalogs
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.business_acc_id}/product_catalogs`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappTemplates(requestUrl, token);
                const catalogResponse = safeJsonParse(apiResponse);

                if (catalogResponse.data && catalogResponse.data.length > 0) {
                    response.responseCode = '00';
                    response.responseMessage = 'Catalogues Fetched Successfully';
                    response.response = catalogResponse.data;
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getCatalogues error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Hybrid Endpoints (Meta API + DB save/read)
// =============================================================================

/**
 * POST /executeTemplate
 * Sends template via Meta API → saves log + conversation to DB.
 * Converted from C# executeTemplate (lines 216–328).
 * NOTE: C# hardcodes v17.0; we use WHATSAPP_API_VERSION.
 */
async function executeTemplate(body) {
    const response = { responseCode: '01', responseMessage: 'Message Not Sent', response: null };
    try {
        const { userid, secret, templateName, contacts, bodyParams, headerParams, languageCode, format, execute_type, consentAsk } = body;

        if (!userid || !secret || !templateName || !contacts || !contacts.length) {
            response.responseMessage = 'Missing required fields';
            return response;
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate request: ${JSON.stringify(body)}`);

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.phone_no_id}/messages`;
                const token = cred.token;
                const phoneNumberId = cred.phone_no_id;
                const whatsappBusinessId = cred.business_acc_id;

                // Core billing guard: CORE-sourced tenants obey Core's rules —
                // suspended businesses and exhausted plan message caps are
                // blocked here. DIRECT tenants pass through untouched.
                try {
                    const msgGuard = await coreMessagingGuard.checkMessagingAllowed({ prmotoId: userid });
                    if (!msgGuard.allowed) {
                        response.responseCode = msgGuard.code;
                        response.responseMessage = msgGuard.message;
                        response.response = { blocked: true, reason: msgGuard.reason, used: msgGuard.used, limit: msgGuard.limit };
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate core-guard blocked ${userid}: ${msgGuard.reason}`);
                        return response;
                    }
                } catch (guardErr) {
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate core-guard error: ${guardErr.message}`);
                }

                const templateFormat = (format && format !== '') ? format : '';

                const buttonParameters = [];

                if (templateName == "world_cup_win") {
                    buttonParameters.push({
                        index: 0,
                        sub_type: 'url',
                        parameters: [
                            contacts[0]
                        ]
                    });
                };

                // 'CAMPAIGN' when execute_type carries a campaign id
                let execType = 'MESSAGE';
                let campaignId = '';
                if (execute_type && execute_type !== '') {
                    execType = 'CAMPAIGN';
                    campaignId = execute_type;
                }

                // Consent gate — never send a template to an opted-out contact
                // (opt_in = 0), on any path. Runs before the Meta call so a
                // suppressed send costs no quota. Fail-closed on lookup
                // errors — except ER_BAD_FIELD_ERROR, which means migrations-011
                // never ran on this DB: there is no opt-out data to enforce.
                const contactDigits = String(contacts[0] || '').replace(/\D/g, '');
                let optedOutMobiles;
                try {
                    optedOutMobiles = await CampaignServices.getOptedOutMobiles(userid);
                } catch (consentErr) {
                    if (consentErr.code !== 'ER_BAD_FIELD_ERROR') throw consentErr;
                    optedOutMobiles = new Set();
                }
                if (contactDigits && optedOutMobiles.has(contactDigits)) {
                    // '07' = suppressed by consent (not failed, not billable).
                    response.responseCode = '07';
                    response.responseMessage = 'Contact has opted out of WhatsApp messages';
                    response.response = { skipped: true, reason: 'opted_out' };
                    try {
                        await WhatsappServices.insertWhatsappLogs(
                            userid, contacts[0], 'skipped', '', 'whatsapp', execType, campaignId,
                            templateName, 'skipped', 'opted_out', '', whatsappBusinessId, phoneNumberId
                        );
                    } catch (logErr) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate optedout-log error: ${logErr.message}`);
                    }
                    if (campaignId) {
                        MessagingGovernance.markCampaignContactSkipped(campaignId, contactDigits, 'opted_out').catch(() => { });
                    }
                    return response;
                }

                // Marketing frequency cap — evaluated at dispatch time,
                // immediately before the Meta call. Fail-open: any governance
                // error is logged and the send proceeds, so a governance bug
                // can never block legitimate sends.
                // Consent asks carry execute_type only for log attribution and
                // the tier gate — they must NEVER reach the frequency send
                // log. A consent 'sent' row would make the runner's
                // sentContacts dedup skip the contact forever, even after
                // they opt in.
                let govDecision = null;
                if (!consentAsk) {
                    try {
                        govDecision = await MessagingGovernance.evaluateSend({
                            userid, campaignId: execute_type, templateName, contacts
                        });
                    } catch (govErr) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate governance error: ${govErr.message}`);
                    }
                }

                if (govDecision && govDecision.skip) {
                    // Do not call Meta — no quota burn, no 131049/131056 risk.
                    // '06' = skipped by frequency cap (not failed, not billable).
                    // NOTE: '04' is the global "route not found" code — do not reuse.
                    response.responseCode = '06';
                    response.responseMessage = govDecision.message;
                    response.response = { skipped: true, reason: govDecision.reason };
                    try {
                        await WhatsappServices.insertWhatsappLogs(
                            userid, contacts[0], 'skipped', '', 'whatsapp', execType, campaignId,
                            templateName, 'skipped', govDecision.reason, '', whatsappBusinessId, phoneNumberId
                        );
                    } catch (logErr) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate skipped-log error: ${logErr.message}`);
                    }
                    try { await MessagingGovernance.recordSkipped(govDecision); } catch (_) { }
                    if (campaignId) {
                        MessagingGovernance.markCampaignContactSkipped(campaignId, govDecision.contactDigits, govDecision.reason).catch(() => { });
                    }
                    return response;
                }

                // Meta messaging-tier gate — portfolio daily unique-recipient
                // limit (rolling 24h, outside-window sends only). Fail-open
                // like governance: errors are logged and the send proceeds.
                let tierDecision = null;
                try {
                    tierDecision = await MessagingTierLimit.evaluateGate({
                        userid, contacts,
                        businessAccId: whatsappBusinessId, phoneNumberId, token,
                        isCampaignSend: !!campaignId, govDecision
                    });
                    if (tierDecision && tierDecision.wouldHold && !tierDecision.hold) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME,
                            `executeTemplate tier-limit would-hold: consumed=${tierDecision.consumed} effective=${tierDecision.effectiveLimit} mode=${MessagingTierLimit.getMode()}`);
                    }
                } catch (tierErr) {
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate tier-limit error: ${tierErr.message}`);
                }

                if (tierDecision && tierDecision.hold) {
                    // '07' = held by daily messaging limit — NOT a failure and
                    // NOT a permanent skip: the campaign stays active and the
                    // runner resumes these contacts on the next tick.
                    response.responseCode = '07';
                    response.responseMessage = 'Daily messaging limit reached — deferred to next window';
                    response.response = { limitReached: true, consumed: tierDecision.consumed, limit: tierDecision.limit };
                    return response;
                }

                // Task #9: Pre-send template validation (APPROVED status, language, category)
                let tplCheck;
                try {
                    tplCheck = await WhatsappServices.fetchTemplateStatus(
                        whatsappBusinessId,
                        token,
                        templateName,
                        {
                            languageCode: languageCode,
                            expectedCategory: body.templateCategory || body.category || (campaignId ? 'MARKETING' : null)
                        }
                    );
                } catch (tplErr) {
                    tplCheck = { status: 'ERROR', error: { message: tplErr.message } };
                }

                if (tplCheck.status !== 'APPROVED') {
                    const failReason = `Template validation failed (${tplCheck.status}): ${tplCheck.error?.message || 'Template is not approved'}`;
                    response.responseCode = '02';
                    response.responseMessage = failReason;
                    response.response = { status: tplCheck.status, error: tplCheck.error };

                    try {
                        await WhatsappServices.insertWhatsappLogs(
                            userid, contacts[0], 'failed', '', 'whatsapp', execType, campaignId,
                            templateName, 'failed', failReason, tplCheck.status, whatsappBusinessId, phoneNumberId
                        );
                    } catch (_) { }

                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate rejected for non-approved template "${templateName}": ${tplCheck.status}`);
                    return response;
                }

                const apiResponse = await whatsappUtils.executeWhatsappTemplateV1(
                    requestUrl, token, templateName, contacts, bodyParams, headerParams, languageCode, templateFormat, buttonParameters
                );

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate Meta response: ${apiResponse}`);

                const responseObj = safeJsonParse(apiResponse);

                if (responseObj.messages && responseObj.messages.length > 0 && responseObj.messages[0].message_status === 'accepted') {
                    response.responseCode = '00';
                    response.responseMessage = 'Message Sent Successfully';

                    await WhatsappServices.insertWhatsappLogs(
                        userid, responseObj.contacts[0].wa_id, responseObj.messages[0].message_status,
                        responseObj.messages[0].id, responseObj.messaging_product, execType, campaignId,
                        templateName, responseObj.messages[0].message_status, '', '', whatsappBusinessId, phoneNumberId
                    );

                    // Frequency-cap counter — only recorded after Meta accepts
                    // (govDecision is null for non-marketing templates).
                    if (govDecision) {
                        try { await MessagingGovernance.recordSent(govDecision, responseObj.messages[0].id); } catch (_) { }
                    }

                    // Tier-usage ledger — only counted sends (accepted,
                    // outside the CS window). Fail-open like governance.
                    if (tierDecision && !tierDecision.windowExempt) {
                        try {
                            await MessagingTierLimit.recordCountedSend({
                                businessAccId: whatsappBusinessId, phoneNumberId,
                                pkUserId: govDecision ? govDecision.pkUserId : null,
                                contact: responseObj.contacts[0].wa_id,
                                metaMessageId: responseObj.messages[0].id
                            });
                        } catch (recErr) {
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate tier-record error: ${recErr.message}`);
                        }
                    }

                    // Save template conversation with merchant client/userid linkage
                    try {
                        const conversationUserid = userid || cred.userid;
                        const interactivePayload = JSON.stringify({
                            template_name: templateName,
                            name: templateName,
                            body: (bodyParams && bodyParams.length > 0 && typeof bodyParams[0] === 'string') ? bodyParams[0] : templateName
                        });
                        await WhatsappServices.insertWhatsappConversationV3(
                            conversationUserid, contacts[0], templateName, responseObj.messages[0].id, '1', 'template', '', JSON.stringify(headerParams || []), '', interactivePayload
                        );
                    } catch (ex2) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate conversation save error: ${ex2.toString()}`);
                    }
                } else if (responseObj.error) {
                    const errorMessage = responseObj.error.message || '';
                    const errorCode = String(responseObj.error.code || '');
                    response.responseCode = '02';
                    response.responseMessage = errorMessage;
                    if (MessagingTierLimit.getMode() !== 'off' && MessagingTierLimit.isLimitErrorCode(errorCode)) {
                        // Meta-side cap hit — signal the runner to hold the
                        // rest of the campaign even if our counter drifted.
                        response.limitReached = true;
                    }

                    await WhatsappServices.insertWhatsappLogs(
                        userid, contacts[0], 'failed', '', 'whatsapp', execType, campaignId,
                        templateName, 'failed', errorMessage, errorCode, whatsappBusinessId, phoneNumberId
                    );
                }
                response.response = responseObj;
            }
        }

        return response;
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `executeTemplate error: ${ex.toString()}`);
        response.responseMessage = ex.message;
        response.responseCode = '03';
        return response;
    }
}

router.post('/executeTemplate', async (req, res) => res.status(200).json(await executeTemplate(req.body)));

/**
 * POST /v1.0/getTemplateAnalytics
 * Fetches templates from Meta → counts approved/pending/rejected.
 * Converted from C# getTemplateAnalyticsV1 (lines 1195–1274).
 * NOTE: C# has a bug — assigns `pending` to both `rejected` and `total` fields.
 * We replicate that bug here for parity (see comment below).
 */
router.post('/v1.0/getTemplateAnalytics', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Templates Not Found', response: null };
    try {
        const { userid } = req.body;

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, '');

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/message_templates`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappTemplates(requestUrl, token);
                const templatesResponse = safeJsonParse(apiResponse);

                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
                response.response = templatesResponse;

                if (templatesResponse.data && templatesResponse.data.length > 0) {
                    const templates = templatesResponse.data;
                    let approved = 0, pending = 0, rejected = 0, total = 0;

                    for (const template of templates) {
                        if (template.status === 'APPROVED') {
                            approved++; total++;
                        } else if (template.status === 'PENDING') {
                            pending++; total++;
                        } else if (template.status === 'REJECTED') {
                            rejected++; total++;
                        }
                    }

                    // NOTE: C# bug — lines 1256-1257 assign `pending` to rejected and total fields.
                    // Replicated here for exact parity.
                    response.response = {
                        approved: String(approved),
                        pending: String(pending),
                        rejected: String(pending),   // C# bug: uses pending instead of rejected
                        total: String(pending),       // C# bug: uses pending instead of total
                        lastTemplate: templates[0].name
                    };
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getTemplateAnalyticsV1 error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /sendMessage
 * Sends a template message ("chat_template_brand") via Meta → saves conversation V2.
 * Converted from C# sendMessage (lines 1510–1613).
 */
router.post('/sendMessage', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Templates Not Found', response: null };
    try {
        const { userid, secret, message, contact } = req.body;

        if (!userid || !secret || !contact) {
            response.responseMessage = 'Missing required fields: userid, secret, contact';
            return res.status(200).json(response);
        }

        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                // Core billing guard — CORE tenants obey suspension/caps; DIRECT unaffected.
                try {
                    const msgGuard = await coreMessagingGuard.checkMessagingAllowed({ prmotoId: userid });
                    if (!msgGuard.allowed) {
                        response.responseCode = msgGuard.code;
                        response.responseMessage = msgGuard.message;
                        response.response = { blocked: true, reason: msgGuard.reason };
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMessage core-guard blocked ${userid}: ${msgGuard.reason}`);
                        return res.status(200).json(response);
                    }
                } catch (guardErr) {
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMessage core-guard error: ${guardErr.message}`);
                }

                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.phone_no_id}/messages`;
                const token = cred.token;

                const apiRequest = {
                    messaging_product: 'whatsapp',
                    template: {
                        name: 'chat_template_brand',
                        language: { code: 'en_US' },
                        components: [
                            {
                                type: 'HEADER',
                                parameters: [{ text: 'Chaafo', type: 'text' }]
                            },
                            {
                                type: 'BODY',
                                parameters: [{ text: message, type: 'text' }]
                            }
                        ]
                    },
                    to: contact,
                    type: 'template'
                };

                const payload = JSON.stringify(apiRequest);
                const apiResponse = await whatsappUtils.sendMessage(requestUrl, token, payload);

                const spResObj2 = await WhatsappServices.insertWhatsappConversationV2(userid, contact, message, '', '1');

                if (spResObj2 && spResObj2.length > 0) {
                    response.responseCode = '00';
                    response.responseMessage = 'Plans Fetched Successfully';
                    response.response = spResObj2;
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMessage error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /sendInstantMessage
 * Sends an instant text message via Meta → saves conversation V3 with emoji encoding.
 * Converted from C# sendInstantMessage (lines 1615–1701).
 */
async function sendInstantMessage(body) {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        const { userid, secret, message, contact } = body;

        if (!userid || !secret || !contact || !message) {
            response.responseMessage = 'Missing required fields: userid, secret, contact, message';
            return response;
        }
        /*
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return response;
        }

        */

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.phone_no_id}/messages`;
                const token = cred.token;

                const apiRequest = {
                    messaging_product: 'whatsapp',
                    recipient_type: 'individual',
                    text: { body: message, preview_url: true },
                    to: contact,
                    type: 'text'
                };

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendInstantMessage payload: ${JSON.stringify(apiRequest)}`);

                const payload = JSON.stringify(apiRequest);
                let apiResponse = null;
                try {
                    apiResponse = await whatsappUtils.sendMessage(requestUrl, token, payload);
                } catch (sendErr) {
                    apiResponse = { error: { message: sendErr.message } };
                }
                const templatesResponse = safeJsonParse(apiResponse);

                // Task #11: Validate Meta acceptance before returning '00' or saving conversation
                const wamid = templatesResponse?.messages?.[0]?.id;
                const isAccepted = Boolean(wamid);

                if (isAccepted) {
                    response.responseCode = '00';
                    response.responseMessage = 'Message Sent Successfully';

                    // Task #11: Insert aks_whatsapp_logs row with category='MESSAGE' and wamid
                    try {
                        const recipientWaId = templatesResponse?.contacts?.[0]?.wa_id || contact;
                        const whatsappBusinessId = cred.business_acc_id || '';
                        const phoneNumberId = cred.phone_no_id || '';
                        await WhatsappServices.insertWhatsappLogs(
                            userid,
                            recipientWaId,
                            'accepted',
                            wamid,
                            templatesResponse?.messaging_product || 'whatsapp',
                            'MESSAGE',
                            '', // campaign_id
                            '', // template_name
                            'accepted',
                            '', // error
                            '', // error_code
                            whatsappBusinessId,
                            phoneNumberId
                        );
                    } catch (logErr) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendInstantMessage log error: ${logErr.message}`);
                    }

                    // Emoji-encode the message before saving to DB (matches C# EmojiUtility.replaceemoji)
                    const messageText = emojiUtility.replaceEmoji(message);
                    try {
                        const spResObj2 = await WhatsappServices.insertWhatsappConversationV3(
                            userid, contact, messageText, wamid, '1', 'text', ''
                        );

                        if (spResObj2 && spResObj2.length > 0) {
                            response.response = spResObj2;
                        }
                    } catch (convErr) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendInstantMessage conversation error: ${convErr.message}`);
                    }
                } else {
                    const errorDetail = templatesResponse?.error?.message || (typeof apiResponse === 'string' ? apiResponse : 'Meta dispatch failed');
                    const errorCode = String(templatesResponse?.error?.code || '02');
                    response.responseCode = '02';
                    response.responseMessage = errorDetail;
                    response.response = templatesResponse || { error: { message: errorDetail, code: errorCode } };
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendInstantMessage send FAILED: contact=${contact} error="${errorDetail}"`);
                }
            }
        }

        return response;
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendInstantMessage error: ${ex.toString()}`);
        return response;
    }
}

router.post('/sendInstantMessage', async (req, res) => res.status(200).json(await sendInstantMessage(req.body)));

/**
 * POST /sendCatalogue
 * Sends a catalogue template message via Meta API.
 * Converted from C# sendCatalogue (lines 10518–10636).
 * NOTE: DB conversation save is commented out in C# original.
 */
router.post('/sendCatalogue', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Message Not Sent', response: null };
    try {
        const { userid, secret, templateName, contacts, bodyParams } = req.body;

        if (!userid || !secret || !templateName || !contacts || !contacts.length) {
            response.responseMessage = 'Missing required fields';
            return res.status(200).json(response);
        }

        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.phone_no_id}/messages`;
                const token = cred.token;

                const parameters = (bodyParams || []).map(param => ({ type: 'text', text: param }));

                const apiRequest = {
                    messaging_product: 'whatsapp',
                    recipient_type: 'individual',
                    to: contacts[0],
                    type: 'template',
                    template: {
                        name: templateName,
                        language: { code: 'en_US' },
                        components: [
                            { type: 'body', parameters },
                            { type: 'button', sub_type: 'CATALOG', index: '0' }
                        ]
                    }
                };

                const payload = JSON.stringify(apiRequest);
                const apiResponse = await whatsappUtils.sendMessage(requestUrl, token, payload);

                response.responseCode = '00';
                response.responseMessage = 'Message Sent Successfully';
                response.response = apiResponse;

                return res.status(200).json(response);
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendCatalogue error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /changeCatelogOrderStatus
 * Updates catalog order status in DB → sends WhatsApp notification for reject/ready_for_takeaway.
 * For reject: sends rejection message + triggers Payin refund + cancels Packky delivery task.
 * For ready_for_takeaway: sends ready message + generates/sends receipt image.
 * Converted from C# changeCatelogOrderStatus (lines 10845–11078).
 */
router.post('/changeCatelogOrderStatus', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed' };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, orderid, productid, status, time, payment, remark } = req.body;

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `changeCatelogOrderStatus request: ${JSON.stringify(req.body)}`);

        const spResObj = await WhatsappServices.changeCatelogOrderStatus(userid, orderid, productid, status, time, payment, remark);

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `changeCatelogOrderStatus DB response: ${JSON.stringify(spResObj)}`);

        if (spResObj && spResObj.length > 0) {
            const spResObj1 = spResObj[0];

            if (spResObj1.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = spResObj1.Message;

                const paramArr = spResObj1.Extra.split('|');
                const customerNumber = paramArr[0];
                const phoneNumberId = paramArr[1];
                const metaToken = paramArr[2];
                const payuId = paramArr[3];
                const custName = paramArr[4];

                if (status === 'reject' || status === 'rejected') {
                    // Send rejection WhatsApp message
                    const requestWaUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;
                    const rejectMessage = {
                        messaging_product: 'whatsapp',
                        recipient_type: 'individual',
                        text: {
                            body: `Dear Customer, we regret to inform you that your order ${orderid} has been rejected due to reason ${remark}. Please contact our support team for further assistance. Thank you for your understanding.`,
                            preview_url: true
                        },
                        to: customerNumber,
                        type: 'text'
                    };
                    await whatsappUtils.sendMessage(requestWaUrl, metaToken, JSON.stringify(rejectMessage));

                    // REFUND PROCESS
                    const refundRequest = {
                        amount: '0',
                        intentId: payuId,
                        refId: payuId,
                        merchantId: '1033'
                    };
                    const refundResponse = await utilFunction.postMethod2(
                        'https://payin.prmoto.com/api/Intent/payinTransactionRefund',
                        PAYMENT_API_AUTH,
                        JSON.stringify(refundRequest)
                    );
                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `changeCatelogOrderStatus refund response: ${refundResponse}`);

                    // Cancel Packky delivery task
                    const cancelTaskRequest = {
                        driverId: '',
                        status: 'cancelled',
                        taskId: orderid
                    };
                    await utilFunction.postMethod(
                        'https://api.packky.com/api/Task/v1.0/changeTaskStatus',
                        PACKKY_API_AUTH,
                        JSON.stringify(cancelTaskRequest)
                    );

                } else if (status === 'ready_for_takeway') {
                    // Send ready for takeaway message
                    const requestWaUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;
                    const readyMessage = {
                        messaging_product: 'whatsapp',
                        recipient_type: 'individual',
                        text: {
                            body: `Hi ${custName} 👋,\nYour food is ready! 🎉🍲\nPlease pick up your takeaway order anytime now.`,
                            preview_url: true
                        },
                        to: customerNumber,
                        type: 'text'
                    };
                    await whatsappUtils.sendMessage(requestWaUrl, metaToken, JSON.stringify(readyMessage));

                    // SEND RECEIPT
                    const data = await OrderServices.getReceiptDetailsV1(orderid, 'whatsapp');
                    if (data && data.length > 0) {
                        const receiptDetail = data[0];
                        const data2 = await OrderServices.getReceiptDetailsItemsV1(orderid, 'whatsapp');
                        const items = data2 || [];

                        // Generate receipt image via external API
                        const receiptApiRequest = { ...receiptDetail, items };
                        const receiptPayload = JSON.stringify(receiptApiRequest);
                        const receiptImageResponse = await utilFunction.postMethod(
                            'https://bumppy.in/anlook/api/v1/generateReceiptImage.php', '', receiptPayload
                        );

                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `changeCatelogOrderStatus receipt image response: ${receiptImageResponse}`);

                        const receiptDecoded = safeJsonParse(receiptImageResponse);

                        if (receiptDecoded.image_url && receiptDecoded.image_url !== '') {
                            const mobile = receiptDetail.custMobile;

                            // Send receipt image to customer
                            const sendImageRequest = {
                                image: { caption: 'Order Receipt', link: receiptDecoded.image_url },
                                messaging_product: 'whatsapp',
                                recipient_type: 'individual',
                                to: mobile,
                                type: 'image'
                            };
                            const metaUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;
                            await whatsappUtils.sendMessage(metaUrl, metaToken, JSON.stringify(sendImageRequest));

                            await WhatsappServices.orderMessagesCountV1(phoneNumberId, receiptDetail.custMobile);

                            try {
                                await WhatsappServices.insertWhatsappConversationV3(
                                    phoneNumberId, mobile, receiptDecoded.image_url, '', '1', 'image', ''
                                );
                            } catch (ex2) {
                                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `changeCatelogOrderStatus conversation save error: ${ex2.toString()}`);
                            }

                            response.responseCode = '00';
                            response.responseMessage = 'Receipt Sent Successfully';
                        }
                    }
                }
            } else {
                response.responseCode = '01';
                response.responseMessage = spResObj1.Message;
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `changeCatelogOrderStatus error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /generatePaymentLink
 * Generates payment link by fetching catalogs & products.
 * Converted from C# generatePaymentLink (lines 11473–11545).
 * NOTE: C# has same bug as getCatalogItems (uses requestUrl instead of requestUrl2).
 * We replicate that bug here for parity.
 */
router.post('/generatePaymentLink', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Items Not Found', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, secret } = req.body;

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const requestUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${cred.business_acc_id}/product_catalogs`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.whatsappTemplates(requestUrl, token);
                const catalogResponse = safeJsonParse(apiResponse);

                if (catalogResponse.data && catalogResponse.data.length > 0) {
                    const catalogId = catalogResponse.data[0].id;
                    // Note: C# bug — uses requestUrl instead of requestUrl2 here
                    const requestUrl2 = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${catalogId}/products`;
                    const apiResponse2 = await whatsappUtils.whatsappTemplates(requestUrl, token);
                    const catalogItemsResponse = safeJsonParse(apiResponse2);

                    response.response = {
                        catalog: catalogResponse.data[0],
                        items: catalogItemsResponse.data
                    };
                    response.responseCode = '00';
                    response.responseMessage = 'Catalog items Fetched Successfully';
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `generatePaymentLink error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /uploadCatalogue
 * Uploads catalogue via Meta Graph API (product_feeds → uploads).
 * Converted from C# uploadCatalogue (lines 11614–11692).
 */
router.post('/uploadCatalogue', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'User Invitation Failed', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, secret, catalogueId, catalogueName, catalogueUrl } = req.body;

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                // Step 1: Create product feed
                const apiResponse = await utilFunction.postMethodFormData(
                    `https://graph.facebook.com/${catalogueId}/product_feeds`, cred.token, catalogueName
                );

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `uploadCatalogue product_feeds response: ${apiResponse}`);

                const apiResponseDecoded = safeJsonParse(apiResponse);

                if (apiResponseDecoded.id && apiResponseDecoded.id.length > 0) {
                    // Step 2: Upload catalogue data
                    const apiResponse2 = await utilFunction.postMethodFormData2(
                        `https://graph.facebook.com/${apiResponseDecoded.id}/uploads`, cred.token, catalogueUrl
                    );

                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `uploadCatalogue uploads response: ${apiResponse2}`);

                    const apiResponseDecoded2 = safeJsonParse(apiResponse2);

                    if (apiResponseDecoded2.id && apiResponseDecoded2.id.length > 0) {
                        response.responseCode = '00';
                        response.responseMessage = 'Catalogue Updated Successfully';
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `uploadCatalogue error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /changeCatalogueStatusV1
 * Changes catalogue visibility via Meta API + updates DB.
 * Converted from C# changeCatalogueStatusV1 (lines 12267–12337).
 * Uses v20.0 for commerce settings (matches C#).
 */
router.post('/changeCatalogueStatusV1', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Message Not Sent', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, secret, status } = req.body;

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const catalogueStatus = (status === 'hide') ? 'false' : 'true';

                const requestUrl = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.phone_no_id}/whatsapp_commerce_settings?is_catalog_visible=${catalogueStatus}`;
                const token = cred.token;

                const apiResponse = await whatsappUtils.sendMessage(requestUrl, token, '');
                const apiResponseDecoded = safeJsonParse(apiResponse);

                if (apiResponseDecoded.success === 'true' || apiResponseDecoded.success === true) {
                    await WhatsappServices.updateCatelogueStatus(userid, catalogueStatus === 'true' ? 'show' : 'hide');
                }

                response.responseCode = '00';
                response.responseMessage = 'Catelogue Status Updated Successfully';
                response.response = requestUrl;

                return res.status(200).json(response);
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `changeCatalogueStatusV1 error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /changeCatalogueStatus
 * Changes catalogue status in DB only (no Meta API call).
 * Converted from C# changeCatalogueStatus (lines 12339–12390).
 */
router.post('/changeCatalogueStatus', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Message Not Sent', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, status } = req.body;

        const catalogueStatus = (status === 'hide') ? 'false' : 'true';

        await WhatsappServices.updateCatelogueStatus(userid, catalogueStatus === 'true' ? 'show' : 'hide');

        response.responseCode = '00';
        response.responseMessage = 'Catelogue Status Updated Successfully';
        response.response = '';

        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `changeCatalogueStatus error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /sendReceipt
 * Uploads receipt image via uploadOrderReceipt.php → sends image to customer + delivery person via Meta.
 * Converted from C# sendReceipt (lines 11694–11896).
 * Uses v17.0 for Meta messages (matches C#).
 */
router.post('/sendReceipt', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Receipt Not Sent', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, secret, image_data, order_id, type } = req.body;

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const phoneNumberId = cred.phone_no_id;
                const token = cred.token;

                // Step 1: Upload receipt image via external API
                const apiRequest = {
                    image_data: image_data,
                    order_id: order_id,
                    type: type,
                    userid: userid
                };
                const apiPayload = JSON.stringify(apiRequest);
                const apiResponse = await utilFunction.postMethod(
                    'https://bumppy.in/anlook/api/v1/uploadOrderReceipt.php', '', apiPayload
                );

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendReceipt receipt upload response: ${apiResponse}`);

                const apiResponseDecoded = safeJsonParse(apiResponse);

                // Step 2: Gate on status == "0"
                if (apiResponseDecoded.status === '0') {
                    // Step 3: Get customer + delivery mobiles from DB
                    const spOrderObj = await WhatsappServices.setReceiptDetailsV1(order_id);

                    if (spOrderObj && spOrderObj.length > 0) {
                        const orderDetail = spOrderObj[0];
                        const mobile = orderDetail.customer_mobile;
                        const delivery_mobile = orderDetail.delivery_contact_number;

                        const metaUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;

                        // RECEIPT ON CUSTOMER (unconditional)
                        const sendImageRequest = {
                            messaging_product: 'whatsapp',
                            recipient_type: 'individual',
                            to: mobile,
                            type: 'image',
                            image: { caption: 'Order Receipt', link: apiResponseDecoded.image_url }
                        };
                        await whatsappUtils.sendMessage(metaUrl, token, JSON.stringify(sendImageRequest));

                        // RECEIPT ON DELIVERY PERSON (unconditional — mobile from DB)
                        const sendImageRequest2 = {
                            messaging_product: 'whatsapp',
                            recipient_type: 'individual',
                            to: delivery_mobile,
                            type: 'image',
                            image: { caption: 'Order Receipt', link: apiResponseDecoded.image_url }
                        };
                        await whatsappUtils.sendMessage(metaUrl, token, JSON.stringify(sendImageRequest2));

                        await WhatsappServices.orderMessagesCountV1(phoneNumberId, orderDetail.customer_mobile);

                        // Save conversation (customer only)
                        try {
                            await WhatsappServices.insertWhatsappConversationV3(
                                phoneNumberId, mobile, apiResponseDecoded.image_url, '', '1', 'image', ''
                            );
                        } catch (ex2) {
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendReceipt conversation save error: ${ex2.toString()}`);
                        }

                        response.responseCode = '00';
                        response.responseMessage = 'Receipt Sent Successfully';
                        response.response = apiResponse;
                    }
                }
            }
            return res.status(200).json(response);
        }
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendReceipt error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/sendReceipt
 * V1 receipt sending — identical flow to sendReceipt.
 * Converted from C# sendReceiptV1 (lines 11898–12104).
 * Uses v17.0 for Meta messages (matches C#).
 */
router.post('/v1.0/sendReceipt', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Receipt Not Sent', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, secret, image_data, order_id, type } = req.body;

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, secret);

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const phoneNumberId = cred.phone_no_id;
                const token = cred.token;

                // Step 1: Upload receipt image via external API
                const apiRequest = {
                    image_data: image_data,
                    order_id: order_id,
                    type: type,
                    userid: userid
                };
                const apiPayload = JSON.stringify(apiRequest);
                const apiResponse = await utilFunction.postMethod(
                    'https://bumppy.in/anlook/api/v1/uploadOrderReceipt.php', '', apiPayload
                );

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendReceiptV1 receipt upload response: ${apiResponse}`);

                const apiResponseDecoded = safeJsonParse(apiResponse);

                // Step 2: Gate on status == "0"
                if (apiResponseDecoded.status === '0') {
                    // Step 3: Get customer + delivery mobiles from DB
                    const spOrderObj = await WhatsappServices.setReceiptDetailsV1(order_id);

                    if (spOrderObj && spOrderObj.length > 0) {
                        const orderDetail = spOrderObj[0];
                        const mobile = orderDetail.customer_mobile;
                        const delivery_mobile = orderDetail.delivery_contact_number;

                        const metaUrl = `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`;

                        // RECEIPT ON CUSTOMER (unconditional)
                        const sendImageRequest = {
                            messaging_product: 'whatsapp',
                            recipient_type: 'individual',
                            to: mobile,
                            type: 'image',
                            image: { caption: 'Order Receipt', link: apiResponseDecoded.image_url }
                        };
                        await whatsappUtils.sendMessage(metaUrl, token, JSON.stringify(sendImageRequest));

                        // RECEIPT ON DELIVERY PERSON (unconditional — mobile from DB)
                        const sendImageRequest2 = {
                            messaging_product: 'whatsapp',
                            recipient_type: 'individual',
                            to: delivery_mobile,
                            type: 'image',
                            image: { caption: 'Order Receipt', link: apiResponseDecoded.image_url }
                        };
                        await whatsappUtils.sendMessage(metaUrl, token, JSON.stringify(sendImageRequest2));

                        await WhatsappServices.orderMessagesCountV1(phoneNumberId, orderDetail.customer_mobile);

                        // Save conversation (customer only)
                        try {
                            await WhatsappServices.insertWhatsappConversationV3(
                                phoneNumberId, mobile, apiResponseDecoded.image_url, '', '1', 'image', ''
                            );
                        } catch (ex2) {
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendReceiptV1 conversation save error: ${ex2.toString()}`);
                        }

                        response.responseCode = '00';
                        response.responseMessage = 'Receipt Sent Successfully';
                        response.response = apiResponse;
                    }
                }
            }
            return res.status(200).json(response);
        }
        return res.status(200).json(response);
    } catch (ex) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendReceiptV1 error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /uploadMedia
 * Uploads media to external storage → then to Meta (video/pdf branching).
 * Converted from C# uploadMedia (lines 12778–12945).
 * Uses v20.0 for media upload (matches C#).
 */
router.post('/uploadMedia', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, mediaData, mediaType } = req.body;

        // Step 1: Upload to external storage
        const apiRequest = {
            media_data: mediaData,
            type: mediaType,
            userid: userid
        };
        const apiPayload = JSON.stringify(apiRequest);
        const apiResponse = await utilFunction.postMethod(
            'https://bumppy.in/anlook/api/v1/uploadMedia.php', '', apiPayload
        );

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `uploadMedia storage response: ${apiResponse}`);

        const apiResponseDecoded = safeJsonParse(apiResponse);

        if (apiResponseDecoded.responseCode === '00') {
            // Insert media record (step 1)
            const spInsertObj = await WhatsappServices.insertMedia(
                userid, apiResponseDecoded.mediaUrl, apiResponseDecoded.mediaName, mediaType, '', '1'
            );

            if (spInsertObj && spInsertObj.length > 0) {
                const spResObj = await WhatsappServices.getWhatsappCredentials(userid, '');

                if (spResObj && spResObj.length > 0) {
                    const cred = spResObj[0];

                    if (cred.Id === 'Y') {
                        const token = cred.token;

                        if (mediaType === 'video') {
                            // Upload video to Meta
                            const requestUrl = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.phone_no_id}/media`;
                            const apiResponse2 = await whatsappUtils.uploadMediaAsync(requestUrl, token, apiResponseDecoded.mediaUrl, 'video');

                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `uploadMedia video Meta response: ${JSON.stringify(apiResponse2)}`);

                            if (apiResponse2.id) {
                                response.responseCode = '00';
                                response.responseMessage = 'SUCCESS';
                                response.data = {
                                    mediaUrl: apiResponseDecoded.mediaUrl,
                                    mediaId: apiResponse2.id
                                };

                                // Update media record with Meta ID (step 2)
                                await WhatsappServices.insertMedia(
                                    userid, apiResponseDecoded.mediaUrl, spInsertObj[0].Extra, mediaType, apiResponse2.id, '2'
                                );
                                return res.status(200).json(response);
                            }
                        } else if (mediaType === 'pdf') {
                            // PDF: upload to Meta as "document" (C# line 12892-12916)
                            // NOTE: C# checks `req.mediaType == "Video"` (capital V) which never matches for pdf,
                            // so mediaType always resolves to "document" here.
                            const requestUrl = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.phone_no_id}/media`;
                            const apiResponse2 = await whatsappUtils.uploadMediaAsync(requestUrl, token, apiResponseDecoded.mediaUrl, 'document');

                            if (apiResponse2.id) {
                                await WhatsappServices.insertMedia(
                                    userid, apiResponseDecoded.mediaUrl, spInsertObj[0].Extra, mediaType, apiResponse2.id, '2'
                                );

                                response.responseCode = '00';
                                response.responseMessage = 'SUCCESS';
                                response.data = {
                                    mediaUrl: apiResponseDecoded.mediaUrl,
                                    mediaId: apiResponse2.id
                                };
                            }
                        } else {
                            // Default: image or other — no Meta upload
                            response.responseCode = '00';
                            response.responseMessage = 'SUCCESS';
                            response.data = {
                                mediaUrl: apiResponseDecoded.mediaUrl,
                                mediaId: ''
                            };
                        }
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `uploadMedia error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /sendMedia
 * Uploads media to storage → sends via Meta (video/pdf/img branching).
 * Converted from C# sendMedia (lines 13049–13249).
 * Uses v20.0 for media endpoints (matches C#).
 */
router.post('/sendMedia', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, mediaData, mediaType, mobile, message } = req.body;

        // Step 1: Upload to external storage
        const apiRequest = {
            media_data: mediaData,
            type: mediaType,
            userid: userid
        };
        const apiPayload = JSON.stringify(apiRequest);
        const apiResponse = await utilFunction.postMethod(
            'https://bumppy.in/anlook/api/v1/uploadMedia.php', '', apiPayload
        );

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMedia upload response: ${apiResponse}`);

        const apiResponseDecoded = safeJsonParse(apiResponse);

        if (apiResponseDecoded.responseCode === '00') {
            // Insert media record (step 1)
            const spInsertObj = await WhatsappServices.insertMedia(
                userid, apiResponseDecoded.mediaUrl, apiResponseDecoded.mediaName, mediaType, '', '1'
            );

            if (spInsertObj && spInsertObj.length > 0) {
                const spResObj = await WhatsappServices.getWhatsappCredentials(userid, '');

                if (spResObj && spResObj.length > 0) {
                    const cred = spResObj[0];

                    if (cred.Id === 'Y') {
                        const token = cred.token;

                        if (mediaType === 'video') {
                            // Upload video to Meta first
                            const requestUrl = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.phone_no_id}/media`;
                            const apiResponse2 = await whatsappUtils.uploadMediaAsync(requestUrl, token, apiResponseDecoded.mediaUrl, 'video');

                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMedia video Meta upload response: ${JSON.stringify(apiResponse2)}`);

                            if (apiResponse2.id) {
                                // Send video message
                                const requestUrlMeta = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.phone_no_id}/messages`;
                                const metaRequest = {
                                    messaging_product: 'whatsapp',
                                    recipient_type: 'individual',
                                    to: mobile,
                                    type: 'video',
                                    video: { caption: message, id: apiResponse2.id }
                                };
                                const payload = JSON.stringify(metaRequest);
                                const apiResponseMeta = await whatsappUtils.sendMessage(requestUrlMeta, token, payload);

                                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMedia video send response: ${apiResponseMeta}`);

                                response.responseCode = '00';
                                response.responseMessage = 'Video Sent Successfully';
                                response.response = apiResponseMeta;

                                // Update media record with Meta ID (step 2)
                                await WhatsappServices.insertMedia(
                                    userid, apiResponseDecoded.mediaUrl, spInsertObj[0].Extra, mediaType, apiResponse2.id, '2'
                                );

                                // Save conversation
                                try {
                                    await WhatsappServices.insertWhatsappConversationV3(
                                        cred.phone_no_id, mobile, apiResponseDecoded.mediaUrl, '', '1', 'video', ''
                                    );
                                } catch (ex2) {
                                    commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMedia video conversation save error: ${ex2.toString()}`);
                                }
                            }
                        } else if (mediaType === 'pdf') {
                            // Send document directly (no Meta upload needed)
                            const requestUrlMeta = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.phone_no_id}/messages`;
                            const metaRequest = {
                                messaging_product: 'whatsapp',
                                recipient_type: 'individual',
                                to: mobile,
                                type: 'document',
                                document: { filename: message, link: apiResponseDecoded.mediaUrl }
                            };
                            const payload = JSON.stringify(metaRequest);
                            const apiResponseMeta = await whatsappUtils.sendMessage(requestUrlMeta, token, payload);

                            response.responseCode = '00';
                            response.responseMessage = 'Document Sent Successfully';
                            response.response = apiResponse;

                            try {
                                await WhatsappServices.insertWhatsappConversationV3(
                                    cred.phone_no_id, mobile, apiResponseDecoded.mediaUrl, '', '1', 'document', ''
                                );
                            } catch (ex2) {
                                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMedia pdf conversation save error: ${ex2.toString()}`);
                            }
                        } else if (mediaType === 'img') {
                            // Send image directly
                            const requestUrlMeta = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.phone_no_id}/messages`;
                            const metaRequest = {
                                messaging_product: 'whatsapp',
                                recipient_type: 'individual',
                                to: mobile,
                                type: 'image',
                                image: { link: apiResponseDecoded.mediaUrl, caption: message }
                            };
                            const payload = JSON.stringify(metaRequest);
                            const apiResponseMeta = await whatsappUtils.sendMessage(requestUrlMeta, token, payload);

                            response.responseCode = '00';
                            response.responseMessage = 'Document Sent Successfully';
                            response.response = apiResponse;

                            try {
                                await WhatsappServices.insertWhatsappConversationV3(
                                    cred.phone_no_id, mobile, apiResponseDecoded.mediaUrl, '', '1', 'image', ''
                                );
                            } catch (ex2) {
                                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMedia img conversation save error: ${ex2.toString()}`);
                            }
                        }

                        return res.status(200).json(response);
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMedia error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /sendMediaFromLibrary
 * Fetches media from DB library → sends via Meta (video/pdf/png branching by file extension).
 * Converted from C# sendMediaFromLibrary (lines 13251–13420).
 * Uses v20.0 for media endpoints (matches C#).
 */
router.post('/sendMediaFromLibrary', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, mediaId, mobile, message } = req.body;

        // Fetch media from library
        const spMediaObj = await WhatsappServices.getUploadedMediaById(userid, mediaId);

        if (spMediaObj && spMediaObj.length > 0) {
            const mediaItem = spMediaObj[0];

            const spResObj = await WhatsappServices.getWhatsappCredentials(userid, '');

            if (spResObj && spResObj.length > 0) {
                const cred = spResObj[0];

                if (cred.Id === 'Y') {
                    const token = cred.token;
                    const requestUrlMeta = `https://graph.facebook.com/${WHATSAPP_UPLOAD_API_VERSION}/${cred.phone_no_id}/messages`;

                    if (mediaItem.media_url.endsWith('.mp4')) {
                        // Send video using Meta ID
                        const metaRequest = {
                            messaging_product: 'whatsapp',
                            recipient_type: 'individual',
                            to: mobile,
                            type: 'video',
                            video: { caption: message, id: mediaItem.meta_id }
                        };
                        const payload = JSON.stringify(metaRequest);
                        const apiResponseMeta = await whatsappUtils.sendMessage(requestUrlMeta, token, payload);

                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMediaFromLibrary video response: ${apiResponseMeta}`);

                        response.responseCode = '00';
                        response.responseMessage = 'Video Sent Successfully';
                        response.response = apiResponseMeta;

                        try {
                            await WhatsappServices.insertWhatsappConversationV3(
                                cred.phone_no_id, mobile, mediaItem.media_url, '', '1', 'video', ''
                            );
                        } catch (ex2) {
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMediaFromLibrary video conversation save error: ${ex2.toString()}`);
                        }
                    } else if (mediaItem.media_url.endsWith('.pdf')) {
                        // Send document
                        const metaRequest = {
                            messaging_product: 'whatsapp',
                            recipient_type: 'individual',
                            to: mobile,
                            type: 'document',
                            document: { filename: message, link: mediaItem.media_url }
                        };
                        const payload = JSON.stringify(metaRequest);
                        const apiResponseMeta = await whatsappUtils.sendMessage(requestUrlMeta, token, payload);

                        response.responseCode = '00';
                        response.responseMessage = 'Document Sent Successfully';
                        response.response = apiResponseMeta;

                        try {
                            await WhatsappServices.insertWhatsappConversationV3(
                                cred.phone_no_id, mobile, mediaItem.media_url, '', '1', 'document', ''
                            );
                        } catch (ex2) {
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMediaFromLibrary pdf conversation save error: ${ex2.toString()}`);
                        }
                    } else if (mediaItem.media_url.endsWith('.png')) {
                        // Send image
                        const metaRequest = {
                            messaging_product: 'whatsapp',
                            recipient_type: 'individual',
                            to: mobile,
                            type: 'image',
                            image: { link: mediaItem.media_url, caption: message }
                        };
                        const payload = JSON.stringify(metaRequest);
                        const apiResponseMeta = await whatsappUtils.sendMessage(requestUrlMeta, token, payload);

                        response.responseCode = '00';
                        response.responseMessage = 'Document Sent Successfully';
                        response.response = apiResponseMeta;

                        try {
                            await WhatsappServices.insertWhatsappConversationV3(
                                cred.phone_no_id, mobile, mediaItem.media_url, '', '1', 'image', ''
                            );
                        } catch (ex2) {
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMediaFromLibrary png conversation save error: ${ex2.toString()}`);
                        }
                    }

                    return res.status(200).json(response);
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `sendMediaFromLibrary error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /whatsappInsights
 * Returns hardcoded dummy insight data (auth only — no real Meta API call).
 * Converted from C# whatsappInsights (lines 13518–13620).
 * NOTE: C# returns static data — this is intentionally replicated.
 */
router.post('/whatsappInsights', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        let insights = {
            amountSpent: '0.00',
            costPerMessageDelivered: '0.84',
            messagesSent: '1',
            messagesDelivered: '1',
            messagesRead: '0',
            replies: '0',
            chartData: [
                { date: '11 May', messagesSent: '0', messagesDelivered: '0', messagesRead: '0', replies: '0' },
                { date: '12th May', messagesSent: '0', messagesDelivered: '0', messagesRead: '0', replies: '0' },
                { date: '13th May', messagesSent: '0', messagesDelivered: '0', messagesRead: '0', replies: '0' },
                { date: '14th May', messagesSent: '1', messagesDelivered: '1', messagesRead: '0', replies: '0' }
            ]
        };

        if (req.userid == "A1001") {
            insights = {
                amountSpent: '0.00',
                costPerMessageDelivered: '0.84',
                messagesSent: '308',
                messagesDelivered: '291',
                messagesRead: '250',
                replies: '27',
                chartData: [
                    { date: '9th Feb', messagesSent: '0', messagesDelivered: '0', messagesRead: '0', replies: '0' },
                    { date: '10th Feb', messagesSent: '0', messagesDelivered: '0', messagesRead: '0', replies: '0' },
                    { date: '4th Feb', messagesSent: '98', messagesDelivered: '0', messagesRead: '0', replies: '0' },
                    { date: '19th March', messagesSent: '94', messagesDelivered: '88', messagesRead: '82', replies: '0' }
                ]
            };
        }

        response.responseCode = '00';
        response.responseMessage = 'Media Uploaded Successfully';
        response.response = insights;

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `whatsappInsights error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

/**
 * POST /getBillingData
 * Fetches conversation analytics from Meta → DB message status logs → aggregates billing data.
 * Converted from C# getBillingData (lines 13622–13849).
 * Uses v18.0 for conversation_analytics (matches C#).
 */
router.post('/getBillingData', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, interval } = req.body;

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, '');

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const token = cred.token;

                const unixTimestamp = Math.floor(Date.now() / 1000);

                // C# hardcodes v18.0 and start=1709534103
                const requestUrl = `https://graph.facebook.com/v18.0/${cred.business_acc_id}/conversation_analytics?metric=conversation_cost_by_category&start=1709534103&end=${unixTimestamp}&access_token=${token}&granularity=DAILY`;

                const analytics = await whatsappUtils.whatsappTemplates(requestUrl, token);
                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getBillingData analytics: ${analytics}`);

                const analyticsData = safeJsonParse(analytics);
                let cost = 0;
                if (analyticsData.data && analyticsData.data.length > 0 && analyticsData.data[0].data_points && analyticsData.data[0].data_points.length > 0) {
                    for (const d of analyticsData.data[0].data_points) {
                        cost += (d.cost || 0);
                    }
                }

                cost = cost * 1.2;

                const spInsertObj = await WhatsappServices.getWhatsappMessagesStatusLogs(userid, interval);

                if (spInsertObj && spInsertObj.length > 0) {
                    const whatsappLogs = spInsertObj;

                    let totalSent = 0, totalDelivered = 0, totalRead = 0, totalReplied = 0,
                        sentOnNetwork = 0, interested = 0, failed = 0, totalMessagesShoot = 0;
                    let totalAmoutSpent = 0;

                    for (const datapoint of whatsappLogs) {
                        const st = String(datapoint.status || '').toLowerCase().trim();
                        if (st === 'responded') {
                            sentOnNetwork++; totalSent++; totalDelivered++; totalRead++; totalReplied++; interested++; totalAmoutSpent += 0.84;
                        } else if (st === 'read') {
                            sentOnNetwork++; totalSent++; totalDelivered++; totalRead++; totalAmoutSpent += 0.84;
                        } else if (st === 'delivered') {
                            sentOnNetwork++; totalSent++; totalDelivered++; totalAmoutSpent += 0.84;
                        } else if (st === 'sent') {
                            sentOnNetwork++; totalSent++; totalAmoutSpent += 0.84;
                        } else if (st === 'failed') {
                            failed++; totalAmoutSpent += 0.84;
                        }
                    }
                    totalMessagesShoot = sentOnNetwork + failed;

                    let successRate = 0;
                    if (totalMessagesShoot > 0) {
                        const rawRate = ((totalMessagesShoot - failed) / totalMessagesShoot) * 100;
                        const clampedRate = Math.max(0, Math.min(100, rawRate));
                        successRate = Number.isFinite(clampedRate) ? clampedRate : 0;
                    }
                    const successRateString = String(successRate) + '%';

                    // Group by campaign_id (fallback to template_name for non-campaign / free-form sends)
                    const grouped = {};
                    for (const log of whatsappLogs) {
                        const rawCampId = (log.campaign_id !== undefined && log.campaign_id !== null && String(log.campaign_id).trim() !== '')
                            ? (Number.isInteger(Number(log.campaign_id)) && Number(log.campaign_id) > 0 ? Number(log.campaign_id) : String(log.campaign_id).trim())
                            : null;
                        const tplName = log.template_name || '';
                        const groupKey = rawCampId !== null ? `camp_${rawCampId}` : `tpl_${tplName || 'unknown'}`;

                        if (!grouped[groupKey]) {
                            grouped[groupKey] = {
                                id: log.id,
                                category: log.category,
                                campaignId: rawCampId,
                                campaignName: log.campaign_name || tplName,
                                templateName: tplName,
                                template_name: tplName,
                                logs: []
                            };
                        } else {
                            if (!grouped[groupKey].campaignName || grouped[groupKey].campaignName === tplName) {
                                if (log.campaign_name) {
                                    grouped[groupKey].campaignName = log.campaign_name;
                                }
                            }
                        }
                        grouped[groupKey].logs.push(log);
                    }

                    const campaignWise = [];
                    for (const key of Object.keys(grouped)) {
                        const template = grouped[key];
                        let ts1 = 0, td1 = 0, tr1 = 0, trp1 = 0, son1 = 0, int1 = 0, f1 = 0, tms1 = 0;
                        let tas1 = 0;

                        for (const dp of template.logs) {
                            const st1 = String(dp.status || '').toLowerCase().trim();
                            if (st1 === 'responded') {
                                son1++; ts1++; td1++; tr1++; trp1++; int1++; tas1 += 0.84;
                            } else if (st1 === 'read') {
                                son1++; ts1++; td1++; tr1++; tas1 += 0.84;
                            } else if (st1 === 'delivered') {
                                son1++; ts1++; td1++; tas1 += 0.84;
                            } else if (st1 === 'sent') {
                                son1++; ts1++; tas1 += 0.84;
                            } else if (st1 === 'failed') {
                                f1++; tas1 += 0.84;
                            }
                        }
                        tms1 = son1 + f1;

                        let sr1 = 0;
                        if (tms1 > 0) {
                            const rawSr1 = ((tms1 - f1) / tms1) * 100;
                            const clampedSr1 = Math.max(0, Math.min(100, rawSr1));
                            sr1 = Number.isFinite(clampedSr1) ? clampedSr1 : 0;
                        }
                        const srStr1 = String(sr1) + '%';

                        campaignWise.push({
                            id: template.id,
                            campaignId: template.campaignId !== undefined ? template.campaignId : null,
                            campaignName: template.campaignName || template.templateName || '',
                            templateName: template.templateName || '',
                            failed: String(f1),
                            interested: String(int1),
                            sentOnNetwork: String(son1),
                            successRate: srStr1,
                            totalAmoutSpent: String(tas1),
                            totalDelivered: String(td1),
                            totalFailed: String(f1),
                            totalMessagesShoot: String(tms1),
                            totalRead: String(tr1),
                            totalReplied: String(trp1),
                            totalSent: String(ts1)
                        });
                    }

                    let averageCost = 0;
                    if (totalMessagesShoot > 0) {
                        const rawAvg = cost / totalMessagesShoot;
                        averageCost = Number.isFinite(rawAvg) ? rawAvg : 0;
                    }

                    const billingInsights = {
                        totalCost: String(cost),
                        totalMessages: String(totalMessagesShoot),
                        activeCampaigns: String(Object.keys(grouped).length),
                        averageCost: String(averageCost),
                        successRate: successRateString,
                        campaignWise: campaignWise
                    };

                    response.responseCode = '00';
                    response.responseMessage = 'Billing Data Fetched Successfully';
                    response.response = billingInsights;
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message || 'Internal server error';
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getBillingData error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

/**
 * POST /v1/getBillingData
 * V1 variant of getBillingData — same logic but with divide-by-zero guard on successRate.
 * Converted from C# getBillingDataV1 (lines 13851–14097).
 * Uses v18.0 for conversation_analytics (matches C#).
 */
router.post('/v1/getBillingData', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', response: null };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await WhatsappServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const { userid, interval } = req.body;

        const spResObj = await WhatsappServices.getWhatsappCredentials(userid, '');

        if (spResObj && spResObj.length > 0) {
            const cred = spResObj[0];

            if (cred.Id === 'Y') {
                const token = cred.token;

                const unixTimestamp = Math.floor(Date.now() / 1000);

                const requestUrl = `https://graph.facebook.com/v18.0/${cred.business_acc_id}/conversation_analytics?metric=conversation_cost_by_category&start=1709534103&end=${unixTimestamp}&access_token=${token}&granularity=DAILY`;

                const analytics = await whatsappUtils.whatsappTemplates(requestUrl, token);

                const analyticsData = safeJsonParse(analytics);
                let cost = 0;
                if (analyticsData.data && analyticsData.data.length > 0 && analyticsData.data[0].data_points && analyticsData.data[0].data_points.length > 0) {
                    for (const d of analyticsData.data[0].data_points) {
                        cost += (d.cost || 0);
                    }
                }

                cost = cost * 1.2;

                const spInsertObj = await WhatsappServices.getWhatsappMessagesStatusLogs(userid, interval);

                if (spInsertObj && spInsertObj.length > 0) {
                    const whatsappLogs = spInsertObj;

                    let totalSent = 0, totalDelivered = 0, totalRead = 0, totalReplied = 0,
                        sentOnNetwork = 0, interested = 0, failed = 0, totalMessagesShoot = 0;
                    let totalAmoutSpent = 0;

                    for (const datapoint of whatsappLogs) {
                        const st = String(datapoint.status || '').toLowerCase().trim();
                        if (st === 'responded') {
                            sentOnNetwork++; totalSent++; totalDelivered++; totalRead++; totalReplied++; interested++; totalAmoutSpent += 0.84;
                        } else if (st === 'read') {
                            sentOnNetwork++; totalSent++; totalDelivered++; totalRead++; totalAmoutSpent += 0.84;
                        } else if (st === 'delivered') {
                            sentOnNetwork++; totalSent++; totalDelivered++; totalAmoutSpent += 0.84;
                        } else if (st === 'sent') {
                            sentOnNetwork++; totalSent++; totalAmoutSpent += 0.84;
                        } else if (st === 'failed') {
                            failed++; totalAmoutSpent += 0.84;
                        }
                    }
                    totalMessagesShoot = sentOnNetwork + failed;

                    let successRate = 0;
                    if (totalMessagesShoot > 0) {
                        const rawRate = ((totalMessagesShoot - failed) / totalMessagesShoot) * 100;
                        const clampedRate = Math.max(0, Math.min(100, rawRate));
                        successRate = Number.isFinite(clampedRate) ? clampedRate : 0;
                    }
                    const successRateString = String(successRate) + '%';

                    // Group by campaign_id (fallback to template_name for non-campaign / free-form sends)
                    const grouped = {};
                    for (const log of whatsappLogs) {
                        const rawCampId = (log.campaign_id !== undefined && log.campaign_id !== null && String(log.campaign_id).trim() !== '')
                            ? (Number.isInteger(Number(log.campaign_id)) && Number(log.campaign_id) > 0 ? Number(log.campaign_id) : String(log.campaign_id).trim())
                            : null;
                        const tplName = log.template_name || '';
                        const groupKey = rawCampId !== null ? `camp_${rawCampId}` : `tpl_${tplName || 'unknown'}`;

                        if (!grouped[groupKey]) {
                            grouped[groupKey] = {
                                id: log.id,
                                category: log.category,
                                campaignId: rawCampId,
                                campaignName: log.campaign_name || tplName,
                                templateName: tplName,
                                template_name: tplName,
                                logs: []
                            };
                        } else {
                            if (!grouped[groupKey].campaignName || grouped[groupKey].campaignName === tplName) {
                                if (log.campaign_name) {
                                    grouped[groupKey].campaignName = log.campaign_name;
                                }
                            }
                        }
                        grouped[groupKey].logs.push(log);
                    }

                    const campaignWise = [];
                    for (const key of Object.keys(grouped)) {
                        const template = grouped[key];
                        let ts1 = 0, td1 = 0, tr1 = 0, trp1 = 0, son1 = 0, int1 = 0, f1 = 0, tms1 = 0;
                        let tas1 = 0;

                        for (const dp of template.logs) {
                            const st1 = String(dp.status || '').toLowerCase().trim();
                            if (st1 === 'responded') {
                                son1++; ts1++; td1++; tr1++; trp1++; int1++; tas1 += 0.84;
                            } else if (st1 === 'read') {
                                son1++; ts1++; td1++; tr1++; tas1 += 0.84;
                            } else if (st1 === 'delivered') {
                                son1++; ts1++; td1++; tas1 += 0.84;
                            } else if (st1 === 'sent') {
                                son1++; ts1++; tas1 += 0.84;
                            } else if (st1 === 'failed') {
                                f1++; tas1 += 0.84;
                            }
                        }
                        tms1 = son1 + f1;

                        let sr1 = 0;
                        if (tms1 > 0) {
                            const rawSr1 = ((tms1 - f1) / tms1) * 100;
                            const clampedSr1 = Math.max(0, Math.min(100, rawSr1));
                            sr1 = Number.isFinite(clampedSr1) ? clampedSr1 : 0;
                        }
                        const srStr1 = String(sr1) + '%';

                        campaignWise.push({
                            id: template.id,
                            campaignId: template.campaignId !== undefined ? template.campaignId : null,
                            campaignName: template.campaignName || template.templateName || '',
                            templateName: template.templateName || '',
                            failed: String(f1),
                            interested: String(int1),
                            sentOnNetwork: String(son1),
                            successRate: srStr1,
                            totalAmoutSpent: String(tas1),
                            totalDelivered: String(td1),
                            totalFailed: String(f1),
                            totalMessagesShoot: String(tms1),
                            totalRead: String(tr1),
                            totalReplied: String(trp1),
                            totalSent: String(ts1)
                        });
                    }

                    let averageCost = 0;
                    if (totalMessagesShoot > 0) {
                        const rawAvg = cost / totalMessagesShoot;
                        averageCost = Number.isFinite(rawAvg) ? rawAvg : 0;
                    }

                    const billingInsights = {
                        totalCost: String(cost),
                        totalMessages: String(totalMessagesShoot),
                        activeCampaigns: String(Object.keys(grouped).length),
                        averageCost: String(averageCost),
                        successRate: successRateString,
                        campaignWise: campaignWise
                    };

                    response.responseCode = '00';
                    response.responseMessage = 'Billing Data Fetched Successfully';
                    response.response = billingInsights;
                }
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message || 'Internal server error';
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `getBillingDataV1 error: ${ex.toString()}`);
        return res.status(500).json(response);
    }
});

/**
 * POST /whatsappInsights
 * Returns hardcoded dummy insight data (auth only — no real Meta API call).
 * Converted from C# whatsappInsights (lines 13518–13620).
 * NOTE: C# returns static data — this is intentionally replicated.
 */
router.post('/v1.0/getConversationTemplates', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed to fetch templates', response: null };
    try {

        const templates = [];

        if (req.body.userid == "A1004") {
            templates.push({
                "name": "utility_template",
                "parameter_format": "POSITIONAL",
                "components": [
                    {
                        "type": "BODY",
                        "text": "Olá {{1}},\n\nSua solicitação junto à Musa10 foi recebida.\n\nSelecione abaixo para continuar o atendimento.",
                        "example": {
                            "body_text": [
                                [
                                    "Suhas"
                                ]
                            ]
                        },
                        "variables": [
                            "var_1"
                        ]
                    },
                    {
                        "type": "BUTTONS",
                        "buttons": [
                            {
                                "type": "QUICK_REPLY",
                                "text": "Continuar"
                            }
                        ]
                    }
                ],
                "language": "en",
                "status": "APPROVED",
                "category": "UTILITY",
                "sub_category": "CUSTOM",
                "disable_ios_autofill": false,
                "is_primary_device_delivery_only": false,
                "id": "2081896672744478",
                "is_system_template": false
            });

            templates.push({
                "name": "book_request",
                "parameter_format": "POSITIONAL",
                "components": [
                    {
                        "type": "BODY",
                        "text": "Olá {{1}},\n\nEsta é uma atualização da Musa10.\n\nSua solicitação de serviço de bronzeamento foi recebida e está sendo processada.\n\nSe precisar de assistência, responda a esta mensagem.",
                        "example": {
                            "body_text": [
                                [
                                    "Suhas"
                                ]
                            ]
                        },
                        "variables": [
                            "var_1"
                        ]
                    },
                    {
                        "type": "BUTTONS",
                        "buttons": [
                            {
                                "type": "QUICK_REPLY",
                                "text": "Continuar"
                            }
                        ]
                    }
                ],
                "language": "en",
                "status": "APPROVED",
                "category": "UTILITY",
                "sub_category": "CUSTOM",
                "disable_ios_autofill": false,
                "is_primary_device_delivery_only": false,
                "id": "2773063319715863",
                "is_system_template": false
            });
        }

        response.responseCode = '00';
        response.responseMessage = 'Templates fetched successfully';
        response.response = templates;

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `whatsappInsights error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});



// =============================================================================
// Task #19: Meta vs. Local Analytics Reconciliation Endpoint
// =============================================================================

/**
 * POST /reconcileWhatsappAnalytics
 * Nightly Meta vs. Local Analytics Reconciliation & Replay (Task #19).
 * Compares Meta conversation_analytics against local aks_whatsapp_logs.
 */
router.post('/reconcileWhatsappAnalytics', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed', data: null };
    try {
        const userId = req.body?.userid || req.body?.userId || null;
        const lookbackDays = req.body?.lookbackDays ? Number(req.body.lookbackDays) : 7;

        const report = await WhatsappServices.reconcileMetaConversationAnalytics({
            userId,
            lookbackDays
        });

        response.responseCode = '00';
        response.responseMessage = 'Reconciliation completed successfully';
        response.data = report;
        return res.status(200).json(response);
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `reconcileWhatsappAnalytics error: ${error.message}`);
        response.responseCode = '02';
        response.responseMessage = error.message;
        return res.status(500).json(response);
    }
});

module.exports = router;
module.exports.sendInstantMessage = sendInstantMessage;
module.exports.executeTemplate = executeTemplate;
