const axios = require('axios');
const { v5: uuidv5 } = require('uuid');
const db = require('../../config/db');
const { classifyMetaError } = require('../../utils/metaErrorCodes');
const whatsappApi = require('../Whatsapp/whatsappApi');
const whatsappUtils = require('../../utils/whatsappUtils');
const WhatsappServices = require('../Whatsapp/whatsappServices');
const CampaignServices = require('../Campaign/campaignServices');
const chatbotEngine = require('./chatbotEngine');
const bookingBot = require('../../../booking-bot/bookingBot.service');
const commonFunction = require('../../utils/commonFunction');
const { parsePhoneNumber } = require('libphonenumber-js');
const SubscriptionAddonService = require('../Pricing/subscriptionAddonService');
const wsManager = require('../../websocket/wsManager');
const TestSendService = require('../Campaign/testSendService');

const LOG = './logs/';
const SAVE_MEDIA_API = 'https://grovit.ai/api/v1/saveMedia.php';

// First-touch consent (migrations-017): a contact whose opt_in was never
// taken gets the consent template BEFORE the bots engage. campaign_id 0 in
// whatsapp_campaign_consent marks these non-campaign (inbound) asks.
const INBOUND_CONSENT_TEMPLATE = process.env.CAMPAIGN_CONSENT_TEMPLATE || 'whatsapp_consent';
const INBOUND_CONSENT_LANG = process.env.CAMPAIGN_CONSENT_TEMPLATE_LANG || 'en';
const INBOUND_CONSENT_WAIT_HOURS = Math.max(1, Number(process.env.CAMPAIGN_CONSENT_WAIT_HOURS || 24));
const INBOUND_CONSENT_CAMPAIGN_ID = 0;

// Canonical WhatsApp opt-out keywords (Meta convention + compliance doc).
// Matched by exact normalized message text — 'cancel my order' won't match,
// a bare 'cancel' will.
const OPT_OUT_KEYWORDS = new Set([
    'stop', 'stopall', 'stop all', 'unsubscribe', 'optout', 'opt out', 'opt-out', 'opt_out',
    'cancel', 'end', 'quit',
    'remove me', 'do not message', 'do not message me', 'dont message me',
    "don't message me", 'stop messaging', 'stop messages', 'no more messages',
    'please stop', 'stop promotions', 'stop promotion', 'stop_promotions', 'stop_promotion',
    // Explicitly consent-negative — nobody sends these casually.
    'no consent', 'no, i do not consent', 'no i do not consent',
    'do not consent', 'dont consent', "don't consent"
]);

// Decline words treated as a "No" ONLY in a consent-template reply context —
// too common in normal chat to opt out globally.
const CONSENT_DECLINE_WORDS = new Set([
    'no', 'nope', 'decline', 'no thanks', 'no thank you', 'not interested', 'deny'
]);

// Canonical opt-in keywords — reverses a previous opt-out or records explicit
// consent on an unknown contact. Deliberately conservative: bare 'yes'/'ok'
// are NOT included because they are too common in normal conversation.
const OPT_IN_KEYWORDS = new Set([
    'start', 'startall', 'start all', 'unstop', 'subscribe', 'resubscribe',
    'optin', 'opt in', 'opt-in', 'opt_in', 'resume',
    'yes, i agree', 'yes i agree', 'agree', 'i agree',
    // Consent template buttons — "Yes, I consent" and plain confirmations
    'yes, i consent', 'yes i consent', 'i consent', 'yes consent', 'consent yes'
]);

function normalizeKeywordText(text) {
    return (text || '')
        .toLowerCase()
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/[.!?…]+$/g, '')
        .trim();
}

function isOptOutMessage(text) {
    return OPT_OUT_KEYWORDS.has(normalizeKeywordText(text));
}

function isOptInMessage(text) {
    return OPT_IN_KEYWORDS.has(normalizeKeywordText(text));
}

async function fetchMetaMedia(mediaId, phoneNumberId, apiToken) {
    const url = `https://graph.facebook.com/v21.0/${mediaId}`;

    const response = await axios.get(url, {
        headers: {
            Authorization: `Bearer ${apiToken}`
        },
        params: {
            phone_number_id: phoneNumberId
        },
        timeout: 60000
    });

    return response.data;
}

async function saveMetaMediaToPhp(metaMedia, apiToken) {
    const saveRes = await axios.post(
        SAVE_MEDIA_API,
        {
            url: metaMedia.url,
            accessToken: apiToken,
            media_id: metaMedia.id,
            mime_type: metaMedia.mime_type,
            file_size: metaMedia.file_size,
            file_name: `meta_${metaMedia.id}`
        },
        {
            headers: {
                'Content-Type': 'application/json'
            },
            timeout: 120000
        }
    );

    return saveRes.data;
}

// Lazy template check for the inbound consent ask — mirrors campaignRunner's
// lazy consent-template validation and caches briefly per WABA so repeat
// first-messages don't spam Meta's template list API.
const INBOUND_CONSENT_TPL_CACHE = new Map();
const INBOUND_CONSENT_TPL_CACHE_MS = 10 * 60 * 1000;

async function getInboundConsentTemplateInfo(cred, apiToken) {
    const key = `${cred?.business_acc_id || 'unknown'}:${INBOUND_CONSENT_TEMPLATE}`;
    const hit = INBOUND_CONSENT_TPL_CACHE.get(key);
    if (hit && Date.now() - hit.checkedAt < INBOUND_CONSENT_TPL_CACHE_MS) return hit;
    const info = { checkedAt: Date.now(), ok: false, lang: INBOUND_CONSENT_LANG, varCount: 1 };
    try {
        const cTpl = await WhatsappServices.fetchTemplateStatus(
            cred?.business_acc_id, apiToken, INBOUND_CONSENT_TEMPLATE, {}
        );
        if (cTpl?.status === 'APPROVED') {
            info.ok = true;
            info.lang = cTpl.language || info.lang;
            const bodyText = (cTpl.components || []).find(c => c.type === 'BODY')?.text || '';
            info.varCount = (bodyText.match(/\{\{\d+\}\}/g) || []).length;
        } else {
            info.error = cTpl?.status || 'CHECK_FAILED';
        }
    } catch (err) {
        info.error = err.message;
    }
    INBOUND_CONSENT_TPL_CACHE.set(key, info);
    return info;
}

// Sends the consent template and returns its wamid (null on failure) — the
// wamid is what an approval tap echoes back in context.id.
async function sendInboundConsentAsk({ apiUrl, apiToken, waId, contactName, tpl }) {
    const template = { name: INBOUND_CONSENT_TEMPLATE, language: { code: tpl.lang } };
    if (tpl.varCount > 0) {
        template.components = [{
            type: 'body',
            parameters: Array.from({ length: tpl.varCount }, (_, i) => ({
                type: 'text', text: i === 0 ? (contactName || 'Customer') : ''
            }))
        }];
    }
    const resStr = await whatsappUtils.sendMessage(apiUrl, apiToken, JSON.stringify({
        messaging_product: 'whatsapp', recipient_type: 'individual',
        to: waId, type: 'template', template
    }));
    const parsed = JSON.parse(resStr || '{}');
    return parsed?.messages?.[0]?.id || null;
}

async function handleWebhook(req, res) {
    if (res && typeof res.status === 'function') {
        res.status(200).send('EVENT_RECEIVED');
    }

    try {
        const body = req.body;
        if (body.object !== 'whatsapp_business_account') return;

        for (const entry of body.entry || []) {
            commonFunction.writeLog(LOG, 'Webhook_V2', `WEBHOOK RESPONSE : ${JSON.stringify(entry)}`);

            for (const change of entry.changes || []) {
                const value = change.value;

                if (change.field === 'message_template_status_update') {
                    const event = String(value?.event || '').toUpperCase();
                    const templateName = value?.message_template_name;
                    const wabaId = entry.id;
                    const reason = value?.reason || null;
                    const disableInfo = value?.disable_info || null;

                    commonFunction.writeLog(
                        LOG,
                        'Webhook_V2',
                        `Template status update: ${templateName} → ${event} (WABA: ${wabaId}) reason=${reason || 'none'}`
                    );

                    // Task #41: Persist updated template status in database
                    try {
                        await WhatsappServices.updateTemplateStatus(
                            wabaId,
                            templateName,
                            event
                        );
                    } catch (dbErr) {
                        commonFunction.writeLog(LOG, 'Webhook_V2', `Template DB status update error: ${dbErr.message}`);
                    }

                    // Task #8: Purge cached template validation decision on any status change
                    if (typeof WhatsappServices.invalidateTemplateCache === 'function') {
                        WhatsappServices.invalidateTemplateCache(wabaId, templateName);
                    } else if (typeof WhatsappServices.clearTemplateValidationCache === 'function') {
                        WhatsappServices.clearTemplateValidationCache();
                    }

                    const credRow = await WhatsappServices.getCredentialsByWabaId(wabaId);
                    const userid = credRow?.userid;

                    if (event === 'REJECTED' && userid) {
                        try {
                            await SubscriptionAddonService.decrementUsage(userid, 'templates', 1);
                        } catch (_) { }
                    }

                    if (credRow?.phone_no_id) {
                        const wsPayload = {
                            type: 'template_status',
                            event,
                            status: event,
                            templateName,
                            wabaId,
                            reason,
                            disableInfo,
                            userId: userid,
                            ts: Date.now()
                        };
                        wsManager.broadcastToPhoneNumber(credRow.phone_no_id, wsPayload);
                        if (typeof wsManager.broadcastAll === 'function') {
                            try { wsManager.broadcastAll(wsPayload); } catch (_) {}
                        }
                    }
                    continue;
                }

                if (change.field === 'message_template_quality_update') {
                    const templateName = value?.message_template_name;
                    const previousQuality = value?.previous_quality_score;
                    const newQuality = value?.new_quality_score;
                    const wabaId = entry.id;

                    commonFunction.writeLog(
                        LOG,
                        'Webhook_V2',
                        `Template quality update: ${templateName} → ${newQuality} (prev: ${previousQuality}) WABA: ${wabaId}`
                    );

                    // Task #8: Invalidate cache when quality degrades or turns RED/YELLOW
                    if (newQuality === 'RED' || newQuality === 'YELLOW') {
                        if (typeof WhatsappServices.invalidateTemplateCache === 'function') {
                            WhatsappServices.invalidateTemplateCache(wabaId, templateName);
                        } else if (typeof WhatsappServices.clearTemplateValidationCache === 'function') {
                            WhatsappServices.clearTemplateValidationCache();
                        }
                    }

                    const credRow = await WhatsappServices.getCredentialsByWabaId(wabaId);
                    if (credRow?.phone_no_id) {
                        wsManager.broadcastToPhoneNumber(credRow.phone_no_id, {
                            type: 'template_quality',
                            templateName,
                            previousQuality,
                            newQuality,
                            wabaId,
                            userId: credRow.userid || null,
                            ts: Date.now()
                        });
                    }
                    continue;
                }

                if (change.field === 'account_update') {
                    const event = value?.event || '';
                    const wabaId = value?.waba_info?.waba_id || entry.id || '';

                    commonFunction.writeLog(
                        LOG,
                        'Webhook_V2',
                        `ACCOUNT_UPDATE: event=${event} wabaId=${wabaId} payload=${JSON.stringify(value)}`
                    );

                    try {
                        const credRow = await WhatsappServices.getCredentialsByWabaId(wabaId);
                        if (credRow?.phone_no_id) {
                            wsManager.broadcastToPhoneNumber(credRow.phone_no_id, {
                                type: 'account_update',
                                event,
                                wabaId,
                                userId: credRow.userid || null,
                                phoneNumber: value?.phone_number || null,
                                violationInfo: value?.violation_info || null,
                                restrictionInfo: value?.restriction_info || null,
                                details: value || null,
                                ts: Date.now()
                            });
                            // Task #27: persist restriction/ban details per asset.
                            // Meta-provided fields only — never inferred from error codes.
                            // Fail-open: persistence errors never break webhook handling.
                            try {
                                const firstRestriction = Array.isArray(value?.restriction_info) ? value.restriction_info[0] : null;
                                let expiryDate = null;
                                if (firstRestriction?.expiration) {
                                    const d = Number.isFinite(+firstRestriction.expiration)
                                        ? new Date(+firstRestriction.expiration * 1000)
                                        : new Date(firstRestriction.expiration);
                                    if (!isNaN(d)) expiryDate = d;
                                }
                                await db.query(
                                    `INSERT INTO wa_asset_status (phone_no_id, waba_id, phone_number, event, restriction_type, restriction_expiry, violation_type, raw_payload, last_event_at)
                                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
                                     ON DUPLICATE KEY UPDATE waba_id=VALUES(waba_id), phone_number=VALUES(phone_number), event=VALUES(event),
                                       restriction_type=VALUES(restriction_type), restriction_expiry=VALUES(restriction_expiry),
                                       violation_type=VALUES(violation_type), raw_payload=VALUES(raw_payload), last_event_at=NOW()`,
                                    [
                                        credRow.phone_no_id, wabaId, value?.phone_number || null, event,
                                        firstRestriction?.restriction_type || null,
                                        expiryDate,
                                        value?.violation_info?.violation_type || null,
                                        JSON.stringify(value || {})
                                    ]
                                );
                            } catch (persistErr) {
                                commonFunction.writeLog(LOG, 'Webhook_V2', `ASSET_STATUS_PERSIST_ERROR: ${persistErr.message}`);
                            }
                        } else {
                            commonFunction.writeLog(LOG, 'Webhook_V2', `ACCOUNT_UPDATE: no credentials found for wabaId=${wabaId}`);
                        }
                    } catch (accountErr) {
                        commonFunction.writeLog(LOG, 'Webhook_V2', `ACCOUNT_UPDATE_ERROR: ${accountErr.message}`);
                    }
                    continue;
                }

                if (!value || change.field !== 'messages') continue;

                if (value.statuses && Array.isArray(value.statuses)) {
                    // Task #12: Resolve the account's real business/user ID from WABA ID, phone_number_id, or existing log row
                    let resolvedUserid = null;
                    try {
                        resolvedUserid = await WhatsappServices.getUserByWabaId(entry.id);
                    } catch (_) { /* leave null; fallback cascade below */ }

                    const webhookPhoneId = value.metadata?.phone_number_id || '';
                    if (!resolvedUserid && webhookPhoneId && typeof WhatsappServices.getUserByPhoneNumberId === 'function') {
                        try {
                            resolvedUserid = await WhatsappServices.getUserByPhoneNumberId(webhookPhoneId);
                        } catch (_) { }
                    }

                    for (const messageStatus of value.statuses) {
                        try {
                            let errorMessage = '', messageType = '', errorCode = '';

                            if (messageStatus.errors?.length > 0) {
                                errorMessage = messageStatus.errors[0]?.error_data?.details || '';
                                errorCode = String(messageStatus.errors[0]?.code || '');
                            }

                            if (messageStatus.conversation?.origin) {
                                messageType = messageStatus.conversation.origin.type || '';
                            }

                            // Task #12: Real businessId resolution - cascade from resolvedUserid -> phone_number_id -> existing log -> WABA ID
                            let businessId = resolvedUserid || '';
                            const wamid = messageStatus.id;

                            if (!businessId && wamid) {
                                try {
                                    const [existingLog] = await db.query(
                                        'SELECT fk_user_id, business_acc_id FROM aks_whatsapp_logs WHERE message_id = ? LIMIT 1',
                                        [wamid]
                                    );
                                    if (existingLog && existingLog.length > 0) {
                                        businessId = existingLog[0].fk_user_id || existingLog[0].business_acc_id || '';
                                    }
                                } catch (_) { }
                            }

                            if (!businessId) {
                                businessId = entry.id || '';
                            }

                            // Task #19: Check if wamid exists in aks_whatsapp_logs; if not, persist for replay
                            if (wamid) {
                                try {
                                    const wamidExists = await WhatsappServices.verifyWebhookWamidExists(wamid);
                                    if (!wamidExists) {
                                        await WhatsappServices.recordUnmatchedWebhookEvent({
                                            wamid,
                                            status: messageStatus.status,
                                            recipientId: messageStatus.recipient_id,
                                            businessId,
                                            timestamp: messageStatus.timestamp,
                                            errorInfo: (errorMessage || errorCode) ? { message: errorMessage, code: errorCode } : null,
                                            rawPayload: messageStatus
                                        });
                                    }
                                } catch (unmatchedErr) {
                                    commonFunction.writeLog(LOG, 'Webhook_V2', `RECORD_UNMATCHED_WEBHOOK_ERROR: ${unmatchedErr.message}`);
                                }
                            }

                            // Task #12: Atomic upsert by wamid + sticky-flag verification (prevents status regression and missing log drops)
                            let effectiveStatus = messageStatus.status;
                            if (typeof WhatsappServices.upsertWhatsappLogStatus === 'function') {
                                try {
                                    const upsertRes = await WhatsappServices.upsertWhatsappLogStatus({
                                        businessId,
                                        contact: messageStatus.recipient_id,
                                        status: messageStatus.status,
                                        messageId: wamid,
                                        error: errorMessage,
                                        messageType,
                                        errorCode,
                                        phoneNumberId: webhookPhoneId,
                                        wabaId: entry.id || ''
                                    });
                                    if (upsertRes && upsertRes.effectiveStatus) {
                                        effectiveStatus = upsertRes.effectiveStatus;
                                    }
                                } catch (upsertErr) {
                                    commonFunction.writeLog(
                                        LOG,
                                        'Webhook_Upsert_Error',
                                        `upsertWhatsappLogStatus error: wamid=${wamid} error=${upsertErr.message}`
                                    );
                                }
                            }

                            // Task #12: Independent Error Isolation - a failure in updateWhatsappLogs NEVER skips updateWhatsappLogsV1
                            try {
                                await WhatsappServices.updateWhatsappLogs(
                                    businessId,
                                    messageStatus.recipient_id,
                                    effectiveStatus,
                                    messageStatus.id,
                                    errorMessage,
                                    messageType,
                                    errorCode
                                );
                            } catch (logErr) {
                                commonFunction.writeLog(
                                    LOG,
                                    'Webhook_Update_Logs_Error',
                                    `updateWhatsappLogs failed: wamid=${messageStatus.id} status=${effectiveStatus} error=${logErr.message}`
                                );
                            }

                            try {
                                await WhatsappServices.updateWhatsappLogsV1(
                                    businessId,
                                    messageStatus.recipient_id,
                                    effectiveStatus,
                                    messageStatus.id,
                                    errorMessage,
                                    messageType,
                                    errorCode
                                );
                            } catch (logV1Err) {
                                commonFunction.writeLog(
                                    LOG,
                                    'Webhook_Update_Logs_V1_Error',
                                    `updateWhatsappLogsV1 failed: wamid=${messageStatus.id} status=${effectiveStatus} error=${logV1Err.message}`
                                );
                            }

                            const phoneNumberId = value.metadata?.phone_number_id;

                            // Task #47: Update test send delivery logs & broadcast live test status
                            try {
                                const testSendUpdated = await TestSendService.updateTestSendByWamid(
                                    messageStatus.id,
                                    messageStatus.status,
                                    messageStatus.errors?.[0] ? {
                                        code: errorCode,
                                        message: errorMessage,
                                        title: messageStatus.errors[0]?.title
                                    } : null
                                );

                                if (testSendUpdated && phoneNumberId) {
                                    wsManager.broadcastToPhoneNumber(phoneNumberId, {
                                        type: 'test_send_status',
                                        testSendId: testSendUpdated.id,
                                        wamid: messageStatus.id,
                                        status: testSendUpdated.status,
                                        recipient: messageStatus.recipient_id,
                                        error: testSendUpdated.error_code ? {
                                            code: testSendUpdated.error_code,
                                            title: testSendUpdated.error_title,
                                            readable: testSendUpdated.readable_error
                                        } : null,
                                        ts: Date.now()
                                    });
                                }
                            } catch (testErr) {
                                commonFunction.writeLog(LOG, 'Test_Send_Webhook_Error', testErr.message);
                            }

                            if (phoneNumberId) {
                                wsManager.broadcastToPhoneNumber(phoneNumberId, {
                                    type: 'message_status',
                                    messageId: messageStatus.id,
                                    recipientId: messageStatus.recipient_id,
                                    status: messageStatus.status,
                                    errorMessage,
                                    errorCode,
                                    messageType,
                                    ts: Date.now()
                                });
                            }

                            // Task #7: Auto-suppress dead contact on permanent Meta delivery failure
                            if (errorCode === '131026' || (errorCode === '100' && errorMessage.toLowerCase().includes('not a valid whatsapp user'))
                                || classifyMetaError(errorCode).suppress) {
                                const phoneNumberIdForSuppress = value.metadata?.phone_number_id;
                                CampaignServices.suppressContactByPermanentError(
                                    phoneNumberIdForSuppress,
                                    messageStatus.recipient_id,
                                    `meta_error_${errorCode}`
                                ).catch(suppressErr => {
                                    commonFunction.writeLog(LOG, 'Webhook_Auto_Suppress_Error', suppressErr.message);
                                });
                            }
                        } catch (statusErr) {
                            commonFunction.writeLog(LOG, 'Webhook_Status_Error', statusErr.message);
                        }
                    }
                    continue;
                }

                const phoneNumberId = value.metadata?.phone_number_id;
                const messages = value.messages || [];
                const contacts = value.contacts || [];

                const credResult = await WhatsappServices.getWhatsappCredentials2(phoneNumberId);
                if (!credResult || credResult.length === 0) {
                    commonFunction.writeLog(
                        LOG,
                        'Webhook_V2',
                        `No credentials found for phoneNumberId: ${phoneNumberId}`
                    );
                    continue;
                }

                const cred = credResult[0];
                const userId = cred.userid || cred.user_id || 0;
                const apiToken = cred.token || '';
                const apiUrl = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;

                for (const msg of messages) {
                    const waId = msg.from;
                    const phoneNumber = parsePhoneNumber(`+${waId}`);


                    
                    
                    commonFunction.writeLog(LOG, 'Webhook_V2', `WEBHOOK NUMBER FORMATTER : ${JSON.stringify(phoneNumber)}`);

                    const contactInfo = contacts.find(c => c.wa_id === waId);
                    const contactName = contactInfo?.profile?.name || 'Customer';
                    const msgType = msg.type;
                    const waMessageId = msg.id;

                    // Task #19: dedup Meta webhook retries — atomically claim
                    // this wa_message_id BEFORE processing. A retry's INSERT
                    // IGNORE hits the unique event_id -> affectedRows=0 -> skip
                    // (no duplicate row, no duplicate auto-reply).
                    // Fail-open: any error keeps the previous behavior.
                    try {
                        const [tenantRows] = await db.query(
                            'SELECT id FROM tenants WHERE prmoto_id = ? AND status = ? LIMIT 1',
                            [userId, 'ACTIVE']
                        );
                        const dedupTenant = tenantRows && tenantRows[0] && tenantRows[0].id;
                        if (dedupTenant) {
                            const [claim] = await db.query(
                                'INSERT IGNORE INTO wa_api_deliveries (tenant_id, event_id, payload) VALUES (?, ?, ?)',
                                [dedupTenant, uuidv5(`chatbot:${phoneNumberId}:${waMessageId}`, uuidv5.URL), JSON.stringify({ phoneNumberId })]
                            );
                            if (!claim.affectedRows) {
                                commonFunction.writeLog(LOG, 'Webhook_V2', `INBOUND DEDUP SKIP : ${waMessageId}`);
                                continue;
                            }
                        }
                    } catch (dedupErr) {
                        commonFunction.writeLog(LOG, 'Webhook_V2', `INBOUND DEDUP ERROR (fail-open): ${dedupErr.message}`);
                    }

                    // Task #65: away auto-reply — once per contact per day when
                    // outside configured business hours. Claim-first so Meta
                    // retries/duplicates can't re-send. Fail-open throughout.
                    try {
                        const bh = await whatsappApi.getBusinessHours(userId);
                        if (bh && bh.away_enabled && bh.away_message && whatsappApi.isOutsideBusinessHours(bh.hours_json)) {
                            const dateKey = new Date().toISOString().slice(0, 10);
                            // tenant_id is BIGINT — resolve like the dedup block does
                            const [awayTenantRows] = await db.query(
                                'SELECT id FROM tenants WHERE prmoto_id = ? AND status = ? LIMIT 1',
                                [userId, 'ACTIVE']
                            );
                            const awayTenant = awayTenantRows && awayTenantRows[0] && awayTenantRows[0].id;
                            let canSend = !awayTenant; // tenant unresolvable → send anyway (fail-open)
                            if (awayTenant) {
                                const [awayClaim] = await db.query(
                                    'INSERT IGNORE INTO wa_api_deliveries (tenant_id, event_id, payload) VALUES (?, ?, ?)',
                                    [awayTenant, uuidv5(`away:${phoneNumberId}:${waId}:${dateKey}`, uuidv5.URL), JSON.stringify({ waId })]
                                );
                                canSend = !!awayClaim.affectedRows;
                            }
                            if (canSend) {
                                const awayPayload = JSON.stringify({
                                    messaging_product: 'whatsapp', recipient_type: 'individual', to: waId,
                                    type: 'text', text: { preview_url: false, body: bh.away_message }
                                });
                                whatsappUtils.sendMessage(apiUrl, apiToken, awayPayload).catch(err =>
                                    commonFunction.writeLog(LOG, 'Webhook_V2', `AWAY REPLY ERROR: ${err.message}`));
                                commonFunction.writeLog(LOG, 'Webhook_V2', `AWAY REPLY SENT: ${waId}`);
                            }
                        }
                    } catch (awayErr) {
                        commonFunction.writeLog(LOG, 'Webhook_V2', `AWAY CHECK ERROR (fail-open): ${awayErr.message}`);
                    }

                    let messageBody = null;
                    let buttonId = null;
                    let mediaPayload = null;

                    // Extract message content before consent/audience evaluation
                    if (msgType === 'text') {
                        messageBody = msg.text?.body || '';
                    } else if (msgType === 'button') {
                        // Template Quick Reply / Marketing Opt-Out Button Reply
                        buttonId = msg.button?.payload || msg.button?.text || '';
                        messageBody = msg.button?.text || msg.button?.payload || '';
                    } else if (msgType === 'interactive') {
                        const interactive = msg.interactive;
                        if (interactive?.type === 'button_reply') {
                            buttonId = interactive.button_reply?.id;
                            messageBody = interactive.button_reply?.title;
                        } else if (interactive?.type === 'list_reply') {
                            buttonId = interactive.list_reply?.id;
                            messageBody = interactive.list_reply?.title;
                        }
                    } else if (msgType === 'order') {
                        messageBody = 'order_placed';
                    } else if (msg[msgType]?.caption) {
                        messageBody = msg[msgType].caption;
                    }

                    // Task #4: Evaluate STOP/opt-out BEFORE any marketing audience upsert
                    const isOptOut = isOptOutMessage(messageBody) || isOptOutMessage(buttonId);
                    let isOptIn = !isOptOut && (isOptInMessage(messageBody) || isOptInMessage(buttonId));

                    // Two-phase consent (migrations-017): a button reply carries
                    // context.id = wamid of the template it answered. If that is
                    // one of our consent asks, the tap IS the opt-in — the button
                    // is affirmative by design, so keyword matching isn't needed.
                    // consentReplyHandled marks the message as consumed by the
                    // consent flow so it never reaches the chatbots below.
                    let consentReplyHandled = false;
                    if (msg.context?.id) {
                        try {
                            const consentAsk = await CampaignServices.getConsentAskByMessageId(msg.context.id);
                            if (consentAsk && consentAsk.state === 'ASKED') {
                                consentReplyHandled = true;
                                if (!isOptOut && !isOptIn) {
                                    const replyNorm = normalizeKeywordText(messageBody) || normalizeKeywordText(buttonId);
                                    if (CONSENT_DECLINE_WORDS.has(replyNorm)) {
                                        // A decline button on the consent template —
                                        // record the opt-out, never the opt-in.
                                        await CampaignServices.optOutContact(
                                            userId, phoneNumber?.countryCallingCode, phoneNumber?.nationalNumber,
                                            'whatsapp_consent_decline'
                                        ).catch(() => 0);
                                        commonFunction.writeLog(LOG, 'Webhook_V2', `CONSENT_REPLY_DECLINE: waId=${waId} wamid=${msg.context.id} campaign=${consentAsk.campaign_id}`);
                                    } else {
                                        isOptIn = true;
                                        commonFunction.writeLog(LOG, 'Webhook_V2', `CONSENT_REPLY_MATCH: waId=${waId} wamid=${msg.context.id} campaign=${consentAsk.campaign_id}`);
                                    }
                                }
                            }
                        } catch (ctxErr) {
                            commonFunction.writeLog(LOG, 'Webhook_V2', `CONSENT_REPLY_MATCH_ERROR: ${ctxErr.message}`);
                        }
                    }

                    if (isOptOut) {
                        try {
                            const optOutSource = msgType === 'button'
                                ? 'whatsapp_button_opt_out'
                                : (msgType === 'interactive' ? 'whatsapp_interactive_opt_out' : 'whatsapp_inbound_stop');

                            const affected = await CampaignServices.optOutContact(
                                userId,
                                phoneNumber?.countryCallingCode,
                                phoneNumber?.nationalNumber,
                                optOutSource
                            );

                            commonFunction.writeLog(
                                LOG,
                                'Webhook_V2',
                                `OPT_OUT: waId=${waId} userId=${userId} type=${msgType} text="${String(messageBody).substring(0, 50)}" affected=${affected}`
                            );

                            wsManager.broadcastToPhoneNumber(phoneNumberId, {
                                type: 'contact_opt_out',
                                waId,
                                contactName,
                                messageBody,
                                phoneNumberId,
                                userId,
                                ts: Date.now()
                            });
                        } catch (optErr) {
                            commonFunction.writeLog(LOG, 'Webhook_V2', `OPT_OUT_ERROR: ${optErr.message}`);
                        }
                    } else if (isOptIn) {
                        try {
                            const optInSource = msgType === 'button'
                                ? 'whatsapp_button_opt_in'
                                : (msgType === 'interactive' ? 'whatsapp_interactive_opt_in' : 'whatsapp_inbound_keyword');

                            const affected = await CampaignServices.optInContact(
                                userId,
                                phoneNumber?.countryCallingCode,
                                phoneNumber?.nationalNumber,
                                optInSource
                            );

                            commonFunction.writeLog(
                                LOG,
                                'Webhook_V2',
                                `OPT_IN: waId=${waId} userId=${userId} type=${msgType} text="${String(messageBody).substring(0, 50)}" affected=${affected}`
                            );

                            wsManager.broadcastToPhoneNumber(phoneNumberId, {
                                type: 'contact_opt_in',
                                waId,
                                contactName,
                                messageBody,
                                phoneNumberId,
                                userId,
                                ts: Date.now()
                            });
                        } catch (optInErr) {
                            commonFunction.writeLog(LOG, 'Webhook_V2', `OPT_IN_ERROR: ${optInErr.message}`);
                        }
                    }

                    if (!isOptOut) {
                        await CampaignServices.addContactInAudienceList({
                            contactNumber: phoneNumber.nationalNumber,
                            countryCode: phoneNumber.countryCallingCode,
                            contactName: contactName
                        }, userId);
                    }

                    if (msgType === 'text') {
                        messageBody = msg.text?.body || '';

                        await WhatsappServices.insertWhatsappConversationV3(
                            cred.userid,
                            waId,
                            messageBody,
                            waMessageId,
                            '2',
                            'text',
                            ''
                        );
                    } else if (msgType === 'interactive') {
                        const interactive = msg.interactive;

                        if (interactive?.type === 'button_reply') {
                            buttonId = interactive.button_reply?.id;
                            messageBody = interactive.button_reply?.title;
                        } else if (interactive?.type === 'list_reply') {
                            buttonId = interactive.list_reply?.id;
                            messageBody = interactive.list_reply?.title;
                        }

                        await WhatsappServices.insertWhatsappConversationV3(
                            cred.userid,
                            waId,
                            messageBody || '',
                            waMessageId,
                            '2',
                            'interactive',
                            buttonId || ''
                        );
                    } else if (msgType === 'button') {
                        buttonId = msg.button?.payload;
                        messageBody = msg.button?.text;

                        await WhatsappServices.insertWhatsappConversationV3(
                            cred.userid,
                            waId,
                            messageBody || '',
                            waMessageId,
                            '2',
                            'button',
                            buttonId || ''
                        );
                    } else if (msgType === 'order') {
                        messageBody = 'order_placed';

                        await WhatsappServices.insertWhatsappConversationV3(
                            cred.userid,
                            waId,
                            messageBody,
                            waMessageId,
                            '2',
                            'order',
                            ''
                        );
                    } else if (msgType === 'audio' || msgType === 'image' || msgType === 'video') {
                        try {
                            let mediaId = '';

                            if (msgType === 'audio') mediaId = msg.audio?.id || '';
                            if (msgType === 'image') mediaId = msg.image?.id || '';
                            if (msgType === 'video') mediaId = msg.video?.id || '';

                            if (!mediaId) {
                                commonFunction.writeLog(
                                    LOG,
                                    'Webhook_V2',
                                    `Media ID missing for msgType=${msgType}, msg=${JSON.stringify(msg)}`
                                );
                            } else {
                                const metaMedia = await fetchMetaMedia(mediaId, phoneNumberId, apiToken);

                                commonFunction.writeLog(
                                    LOG,
                                    'Webhook_V2',
                                    `META MEDIA RESPONSE: ${JSON.stringify(metaMedia)}`
                                );

                                const saveMediaRes = await saveMetaMediaToPhp(metaMedia, apiToken);

                                commonFunction.writeLog(
                                    LOG,
                                    'Webhook_V2',
                                    `SAVE MEDIA RESPONSE: ${JSON.stringify(saveMediaRes)}`
                                );

                                if (saveMediaRes && saveMediaRes.status) {
                                    messageBody = saveMediaRes.url;

                                    mediaPayload = {
                                        mediaId: mediaId,
                                        mimeType: metaMedia.mime_type || '',
                                        fileSize: metaMedia.file_size || 0,
                                        url: saveMediaRes.url,
                                        fileName: saveMediaRes.file_name || '',
                                        originalType: msgType
                                    };

                                    await WhatsappServices.insertWhatsappConversationV3(
                                        cred.userid,
                                        waId,
                                        saveMediaRes.url,
                                        waMessageId,
                                        '2',
                                        msgType,
                                        ''
                                    );
                                } else {
                                    commonFunction.writeLog(
                                        LOG,
                                        'Webhook_V2',
                                        `Media save failed for mediaId=${mediaId}`
                                    );
                                }
                            }
                        } catch (mediaErr) {
                            commonFunction.writeLog(
                                LOG,
                                'Webhook_V2',
                                `MEDIA ERROR: msgType=${msgType}, error=${mediaErr.message}`
                            );
                        }
                    }



                    const wsPayload = {
                        type: 'incoming_message',
                        phoneNumberId,
                        waId,
                        contactName,
                        messageType: msgType,
                        messageBody,
                        buttonId,
                        waMessageId,
                        userId,
                        ts: Date.now()
                    };

                    if (mediaPayload) {
                        wsPayload.media = mediaPayload;
                    }

                    const sentCount = wsManager.broadcastToPhoneNumber(phoneNumberId, wsPayload);

                    

                    commonFunction.writeLog(
                        LOG,
                        'Webhook_V2',
                        `WS incoming_message broadcast: phoneNumberId=${phoneNumberId}, sent=${sentCount}, waId=${waId}, msgType=${msgType}`
                    );

                    commonFunction.writeLog(
                        LOG,
                        'Webhook_V2',
                        `FROM: ${waId} | TYPE: ${msgType} | BODY: ${messageBody} | WS_BROADCAST: phoneNumberId=${phoneNumberId}`
                    );

                    // Consent/opt-in replies are consumed events, not
                    // conversation — the bots must not answer them.
                    if (!isOptOut && !isOptIn && !consentReplyHandled) {
                        // First-touch consent: a contact whose opt_in was never
                        // taken gets the consent template before any bot reply;
                        // the conversation resumes once they approve. Fail-open —
                        // any gate error must never silence the user's message.
                        try {
                            const consentStatus = await CampaignServices.getContactConsentStatus(userId, waId);
                            if (!consentStatus || consentStatus.opt_in === null) {
                                const inboundAsk = await CampaignServices.getConsentAsk(INBOUND_CONSENT_CAMPAIGN_ID, waId);
                                if (!(inboundAsk && inboundAsk.state === 'TRACKING_UNAVAILABLE')) {
                                    const inboundWaiting = !!(inboundAsk && inboundAsk.state === 'ASKED'
                                        && Number(inboundAsk.age_seconds ?? 0) < INBOUND_CONSENT_WAIT_HOURS * 3600);
                                    const sharedWaiting = !inboundWaiting
                                        && !!(await CampaignServices.getRecentConsentAskForMobile(waId, INBOUND_CONSENT_WAIT_HOURS));
                                    if (inboundWaiting || sharedWaiting) {
                                        // An ask is already in flight — stay quiet.
                                        consentReplyHandled = true;
                                    } else if (!(inboundAsk && (
                                        inboundAsk.state === 'DECLINED' ||   // they answered — serve them
                                        inboundAsk.state === 'GRANTED' ||    // consent given; opt_in write lagged
                                        Number(inboundAsk.ask_attempts) >= 3 // repeated send failures — don't spam
                                    ))) {
                                        const tpl = await getInboundConsentTemplateInfo(cred, apiToken);
                                        if (!tpl.ok) {
                                            commonFunction.writeLog(LOG, 'Webhook_V2', `INBOUND CONSENT template unavailable: ${INBOUND_CONSENT_TEMPLATE} ${tpl.error || ''}`.trim());
                                        } else {
                                            const wamid = await sendInboundConsentAsk({ apiUrl, apiToken, waId, contactName, tpl });
                                            if (wamid) {
                                                await CampaignServices.recordInboundConsentAsk({
                                                    mobile: waId, userid: userId,
                                                    template: INBOUND_CONSENT_TEMPLATE, consentMessageId: wamid
                                                });
                                                commonFunction.writeLog(LOG, 'Webhook_V2', `INBOUND CONSENT SENT: waId=${waId} wamid=${wamid}`);
                                                consentReplyHandled = true;
                                            } else {
                                                await CampaignServices.recordConsentAskAttempt(INBOUND_CONSENT_CAMPAIGN_ID, waId, 'inbound consent send failed');
                                            }
                                        }
                                    }
                                    // DECLINED / GRANTED / max-attempts — bots serve normally.
                                }
                            }
                        } catch (consentGateErr) {
                            commonFunction.writeLog(LOG, 'Webhook_V2', `INBOUND CONSENT GATE ERROR (fail-open): ${consentGateErr.message}`);
                        }

                        if (!consentReplyHandled) {
                        // Booking bot owns only phone_number_ids with an enabled
                        // row in wa_booking_bot_config — everyone else falls
                        // straight through to the legacy engine, unchanged.
                        let bookingBotHandled = false;
                        try {
                            bookingBotHandled = await bookingBot.tryHandle({
                                phoneNumberId,
                                waId,
                                contactName,
                                messageType: msgType,
                                messageBody,
                                buttonId,
                                waMessageId,
                                apiUrl,
                                apiToken,
                                userId,
                                media: mediaPayload,
                                referral: msg.referral || null
                            });
                        } catch (bbErr) {
                            commonFunction.writeLog(LOG, 'Webhook_V2', `BOOKING BOT ERROR (fail-open): ${bbErr.message}`);
                        }
                        if (!bookingBotHandled) {
                            await chatbotEngine.processMessage({
                                phoneNumberId,
                                waId,
                                contactName,
                                messageType: msgType,
                                messageBody,
                                buttonId,
                                waMessageId,
                                apiUrl,
                                apiToken,
                                userId,
                                media: mediaPayload
                            });
                        }
                        }
                    }

                    // const sentCount2 = wsManager.broadcastToPhoneNumber(phoneNumberId, wsPayload);
                }
            }
        }
    } catch (error) {
        commonFunction.writeLog(LOG, 'Webhook_V2', `EXCEPTION: ${error.message}`);
    }
}

module.exports = { handleWebhook };