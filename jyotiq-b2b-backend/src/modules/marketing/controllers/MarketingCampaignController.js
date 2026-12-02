
const express = require('express');
const router = express.Router();
const axios = require('axios');
const CampaignServices = require('../services/Campaign/campaignServices');
const CommonAnalyticsService = require('../services/Analytics/commonAnalyticsService');
const WhatsappServices = require('../services/Whatsapp/whatsappServices');
const { executeTemplate: sendTemplate } = require('./MarketingWhatsappController');
const { removeEmojis } = require('../utils/whatsappUtils');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');
const SubscriptionAddonService = require('../services/Pricing/subscriptionAddonService');
const campaignRunner = require('../services/Campaign/campaignRunner');
const MessagingGovernance = require('../services/Campaign/messagingGovernance.service');
const MessagingTierLimit = require('../services/Campaign/messagingTierLimit.service');
const { applySendPacing } = require('../utils/campaignPacing');

const CONTROLLER_NAME = 'MarketingCampaignController';

// Two-phase campaign consent (migrations-017): pending-consent contacts get
// the whatsapp_consent template first; the campaign template sends only after
// they approve. Env-overridable for per-deployment template names.
const CONSENT_TEMPLATE_NAME = process.env.CAMPAIGN_CONSENT_TEMPLATE || 'whatsapp_consent';
const CONSENT_TEMPLATE_LANG = process.env.CAMPAIGN_CONSENT_TEMPLATE_LANG || 'en';
const CONSENT_WAIT_MS = Math.max(1, Number(process.env.CAMPAIGN_CONSENT_WAIT_HOURS || 24)) * 60 * 60 * 1000;

/**
 * Optional JWT decoder — extracts req.clientId from Bearer token if present.
 * Unlike jwtAuth, this does NOT reject requests without a token.
 * Ensures billing identity is consistent with checkServiceAccess.
 */
const jwt = require('jsonwebtoken');
const configKeys = require('../config/configKeys');
const { restoreEmoji } = require('../utils/emojiUtility');

function optionalJwtDecode(req, res, next) {
    const authHeader = req.headers['authorization'] || '';
    if (authHeader.startsWith('Bearer ')) {
        try {
            const decoded = jwt.verify(authHeader.slice(7), configKeys.JWT_SECRET);
            req.user = decoded;
            req.userId = parseInt(decoded.sub) || 0;
            req.userName = decoded.email || null;
            req.clientId = decoded.client_id || '';
        } catch (_) { /* token invalid/expired — fall through silently */ }
    }
    next();
}

// Apply optional JWT decode to all campaign routes
router.use(optionalJwtDecode);

/**
 * Optional shared-secret gate for cron endpoints.
 * When CAMPAIGN_CRON_SECRET is set, requests must send a matching
 * `x-cron-key` header. Unset = previous open behavior (backward compatible).
 */
const cronSecret = (req, res, next) => {
    const expected = process.env.CAMPAIGN_CRON_SECRET;
    if (!expected) return next();
    if (req.headers['x-cron-key'] === expected) return next();
    return res.status(401).json({ responseCode: '01', responseMessage: 'Unauthorized' });
};

/** Fisher-Yates shuffle — matches C# Shuffle<T> */
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}


// =============================================================================
// Cron Endpoints — NO AUTH (called by external scheduler, not by users)
// =============================================================================

/**
 * GET /v1.0/runCampaignsCalculation
 * Cron job - loops through today's campaigns and calculates analytics
 */
router.get('/v1.0/runCampaignsCalculation', cronSecret, async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: '' };
    let userId = 0;
    try {
        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCalculation', userId, ipAddress, {});

        const spResObj = await CampaignServices.getTodaysCampaignsV1('1');
        if (spResObj.length > 0) {
            for (const campaign of spResObj) {
                await CampaignServices.calculateCampaignAnalytics(campaign.id);
            }
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCalculation', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * GET /runCampaignsCron
 * Cron job — fetches active campaigns, prioritises whitelisted audience,
 * sends WhatsApp templates via internal /api/Whatsapp/executeTemplate call
 */
router.get('/runCampaignsCron', cronSecret, async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron', userId, ipAddress, {});

        // Honors CAMPAIGN_RUN_DRY_RUN: while not 'false', only logs — nothing sent/marked
        const dryRun = process.env.CAMPAIGN_RUN_DRY_RUN !== 'false';
        const result = await campaignRunner.runActiveCampaigns({ dryRun });

        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-result', userId, ipAddress, result);

        if (result.campaignsFound > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
        }
        response.data = result;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * GET /runCampaignsCron
 * Cron job — fetches active campaigns, prioritises whitelisted audience,
 * sends WhatsApp templates via internal /api/Whatsapp/executeTemplate call
 */
router.get('/v2.0/runCampaignsCron', cronSecret, async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron', userId, ipAddress, {});

        const spResObj = await CampaignServices.getActiveCampaigns();
        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-campaigns', userId, ipAddress, spResObj);

        if (spResObj.length > 0) {
            for (const e of spResObj) {

                // Quiet hours: hold the campaign — it stays active and the next
                // tick after quietHoursEnd releases it (tenant timezone).
                const msgSettings = await MessagingGovernance.getSettings(e.userid);
                if (MessagingGovernance.isInQuietHours(msgSettings)) {
                    requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-quiet-hold', userId, ipAddress, { campaignId: e.id });
                    continue;
                }
                // Contacts already sent for this campaign (dedup + resume guard).
                const sentContacts = await MessagingGovernance.getCampaignSentContacts(e.id);

                // Fetch credentials for quota reservation & preflight template validation
                let cred = null;
                try {
                    const spCreds = await WhatsappServices.getWhatsappCredentials(e.userid, 'NA');
                    cred = spCreds && spCreds.length > 0 ? spCreds[0] : null;
                } catch (cErr) {
                    requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-creds-err', userId, ipAddress, {
                        campaignId: e.id,
                        error: cErr.message
                    });
                    continue;
                }

                if (!cred?.business_acc_id) {
                    requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-missing-scope', userId, ipAddress, {
                        campaignId: e.id,
                        reason: 'Missing business_acc_id in credentials'
                    });
                    continue;
                }

                // Task #9: Preflight template validation before batch processing (v2.0 cron path)
                if (e.template_id && typeof e.template_id === 'string' && e.template_id.trim()) {
                    const templateName = e.template_id.trim();
                    let tplCheck;
                    try {
                        tplCheck = await WhatsappServices.fetchTemplateStatus(
                            cred.business_acc_id,
                            cred.token,
                            templateName,
                            {
                                languageCode: e.language_code,
                                expectedCategory: e.template_category || 'MARKETING'
                            }
                        );
                    } catch (err) {
                        tplCheck = { status: 'ERROR', error: { message: err.message } };
                    }

                    if (tplCheck.status !== 'APPROVED') {
                        if (['PAUSED', 'DISABLED', 'REJECTED', 'PENDING', 'CATEGORY_MISMATCH', 'LANGUAGE_MISMATCH'].includes(tplCheck.status)) {
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-template-paused', userId, ipAddress, {
                                campaignId: e.id,
                                templateName,
                                status: tplCheck.status,
                                reason: tplCheck.error?.message
                            });
                            try {
                                await CampaignServices.updateActiveCampaign(e.id, 'P');
                            } catch (_) { }
                        } else {
                            requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-template-validation-failed', userId, ipAddress, {
                                campaignId: e.id,
                                templateName,
                                reason: tplCheck.error?.message || tplCheck.status
                            });
                        }
                        continue; // Skip this campaign entirely
                    }
                }

                // Messaging-tier budget (Meta portfolio daily limit, rolling
                // 24h). Fail-open: null = no cap. Held contacts stay unmarked
                // and the campaign stays active — resumed next tick.
                let limitHeld = false;
                let tierRemaining = null;
                try {
                    const budget = await MessagingTierLimit.getBudgetForUser(e.userid);
                    if (budget && !budget.unlimited && budget.remaining !== null) {
                        tierRemaining = MessagingTierLimit.enforcementApplies(true) ? budget.remaining : null;
                        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-tier-budget', userId, ipAddress, {
                            campaignId: e.id, consumed: budget.consumed, limit: budget.limit,
                            remaining: budget.remaining, mode: MessagingTierLimit.getMode()
                        });
                    }
                } catch (tierErr) {
                    requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-tier-budget', userId, ipAddress, tierErr);
                }

                // Fetch all pending recipients (process in batches of 50)
                const batchSize = 50;
                let offset = 0;
                let totalSent = 0;
                let totalFailed = 0;
                let totalSkipped = 0;
                let quietHeld = false;
                // Consent waiters hold the campaign open like quiet hours do.
                let consentHeld = false;
                let consentTemplateOk = null; // lazy-checked on first pending contact
                let consentTemplateLang = CONSENT_TEMPLATE_LANG;
                let consentTemplateCategory = null; // actual category — executeTemplate validates it
                let consentBodyVars = null; // sized to the template's {{n}} count
                let totalConsentAsked = 0;
                let totalConsentWaiting = 0;

                while (true) {
                    const contacts = await CampaignServices.getWhatsappCampaignContacts(
                        e.id, e.userid, batchSize, offset
                    );
                    if (!contacts || contacts.length === 0) break;

                    // Re-fetch per batch so a STOP received mid-run still applies
                    const optedOutMobiles = await CampaignServices.getOptedOutMobiles(e.userid);



                    // ===

                    // Send templates via internal API for contacts in the batch
                    let actualSendsCount = 0;
                    for (const mobile of contacts) {
                        // Mid-run quiet hours: pause and leave the campaign
                        // active — pending rows stay PENDING and resume next tick.
                        if (MessagingGovernance.isInQuietHours(msgSettings)) {
                            quietHeld = true;
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-quiet-hold-midrun', userId, ipAddress, { campaignId: e.id });
                            break;
                        }

                        if (optedOutMobiles.has(String(mobile.mobile).replace(/\D/g, ''))) {
                            // status ENUM only allows PENDING/SENT/FAILED — mark
                            // FAILED with an explicit reason instead of a new value.
                            try {
                                await CampaignServices.updateWhatsappCampaignContactStatus(
                                    mobile.id, e.id, 'FAILED', 'contact opted out'
                                );
                                await CampaignServices.markConsentDeclinedIfAsked(e.id, mobile.mobile);
                            } catch (statusErr) {
                                requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-optout-status-err', userId, ipAddress, statusErr || new Error('Optout status update failed'));
                            }
                            continue;
                        }

                        if (sentContacts.has(MessagingGovernance.normalizeMobile(mobile.mobile))) {
                            try {
                                await CampaignServices.updateWhatsappCampaignContactStatus(
                                    mobile.id, e.id, 'SENT', ''
                                );
                            } catch (statusErr) {
                                requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-alreadysent-status-err', userId, ipAddress, statusErr || new Error('Already-sent status update failed'));
                            }
                            continue; // already sent in a previous run
                        }

                        // Mid-run tier budget: hold, leave the row unmarked
                        // (NOT SENT) — it stays pending and resumes next tick.
                        if (tierRemaining !== null && tierRemaining <= 0) {
                            limitHeld = true;
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-tier-hold', userId, ipAddress, { campaignId: e.id });
                            break;
                        }

                        let bodyParams = [], headerParams = [];
                        try { bodyParams = JSON.parse(e.body_params || '[]'); } catch (_) { }
                        try { headerParams = JSON.parse(e.header_params || '[]'); } catch (_) { }

                        const apiRequest = {
                            contacts: [mobile.mobile], bodyParams, footerParams: [], headerParams,
                            languageCode: e.language_code, messaging_product: 'whatsapp',
                            secret: 'NA', templateName: e.template_id, type: 'template',
                            userid: e.userid, execute_type: e.id
                        };

                        // Task #23: Dispatch-Time Final Gate — live contact verification
                        const consentStatus = await CampaignServices.getContactConsentStatus(e.userid, mobile.mobile);
                        if (consentStatus && consentStatus.opt_in === 0) {
                            try {
                                await CampaignServices.markConsentDeclinedIfAsked(e.id, mobile.mobile);
                            } catch (statusErr) {
                                requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-mark-consent-declined-err', userId, ipAddress, statusErr || new Error('Mark consent declined failed'));
                            }
                            totalSkipped++;
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-dispatch-optout-skip', userId, ipAddress, { mobile: mobile.mobile });
                            continue;
                        }

                        // Two-phase consent (migrations-017): opt_in NULL means
                        // consent was never asked — send whatsapp_consent first;
                        // the campaign template only goes out after approval.
                        if (consentStatus && consentStatus.opt_in === null) {
                            const consentAsk = await CampaignServices.getConsentAsk(e.id, mobile.mobile);
                            if (consentAsk && consentAsk.state === 'TRACKING_UNAVAILABLE') {
                                // Consent table missing — without ask-once dedup,
                                // sending would spam this contact every cron tick.
                                try {
                                    await CampaignServices.updateWhatsappCampaignContactStatus(
                                        mobile.id, e.id, 'FAILED', 'consent tracking unavailable'
                                    );
                                } catch (statusErr) {
                                    requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-consent-unavailable-status-err', userId, ipAddress, statusErr || new Error('Consent unavailable status update failed'));
                                }
                                totalFailed++;
                                continue;
                            }
                            if (!consentAsk) {
                                // Lazy one-time check: consent template must be
                                // APPROVED in this WABA or waiters fail rather
                                // than burn sends (status-only, no lang/category).
                                if (consentTemplateOk === null) {
                                    try {
                                        const cTpl = await WhatsappServices.fetchTemplateStatus(
                                            cred?.business_acc_id, cred?.token, CONSENT_TEMPLATE_NAME, {}
                                        );
                                        consentTemplateOk = cTpl?.status === 'APPROVED';
                                        if (consentTemplateOk) {
                                            consentTemplateLang = cTpl.language || consentTemplateLang;
                                            consentTemplateCategory = cTpl.category || null;
                                            // Size body params to the template's {{n}} variables —
                                            // Meta rejects a body component when none are defined.
                                            const bodyText = (cTpl.components || []).find(c => c.type === 'BODY')?.text || '';
                                            const varCount = (bodyText.match(/\{\{\d+\}\}/g) || []).length;
                                            consentBodyVars = Array.from({ length: varCount }, () => '');
                                        }
                                    } catch (cTplErr) {
                                        consentTemplateOk = false;
                                        requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-consent-template-check', userId, ipAddress, { campaignId: e.id, error: cTplErr.message });
                                    }
                                    if (!consentTemplateOk) {
                                        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-consent-template-unavailable', userId, ipAddress, { campaignId: e.id, template: CONSENT_TEMPLATE_NAME });
                                    }
                                }
                                if (!consentTemplateOk) {
                                    try {
                                        await CampaignServices.updateWhatsappCampaignContactStatus(
                                            mobile.id, e.id, 'FAILED', 'consent template unavailable'
                                        );
                                    } catch (statusErr) {
                                        requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-consent-template-unavailable-status-err', userId, ipAddress, statusErr || new Error('Consent template unavailable status update failed'));
                                    }
                                    totalFailed++;
                                    continue;
                                }
                                // Shared ask: a consent template already went to
                                // this mobile from another running campaign in the
                                // last 24h — piggyback on it instead of spamming a
                                // second one. Record this campaign's wait too so
                                // reporting stays accurate.
                                const sharedAsk = await CampaignServices.getRecentConsentAskForMobile(mobile.mobile, CONSENT_WAIT_MS / 3600000);
                                if (sharedAsk) {
                                    await CampaignServices.recordConsentAsk({
                                        campaignId: e.id, recipientId: mobile.id, mobile: mobile.mobile,
                                        userid: e.userid, template: CONSENT_TEMPLATE_NAME,
                                        askedAt: sharedAsk.asked_at
                                    });
                                    consentHeld = true;
                                    totalConsentWaiting++;
                                    continue;
                                }
                                // Tier budget applies — a consent ask is still an
                                // outside-window template send for this number.
                                if (tierRemaining !== null && tierRemaining <= 0) {
                                    limitHeld = true;
                                    requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-tier-hold', userId, ipAddress, { campaignId: e.id });
                                    break;
                                }
                                const consentBodyParams = consentBodyVars
                                    ? consentBodyVars.map((v, i) => (i === 0 ? (mobile.name || 'Customer') : v))
                                    : [mobile.name || 'Customer'];
                                const consentRequest = {
                                    contacts: [mobile.mobile],
                                    bodyParams: consentBodyParams, footerParams: [], headerParams: [],
                                    languageCode: consentTemplateLang, messaging_product: 'whatsapp',
                                    secret: 'NA', templateName: CONSENT_TEMPLATE_NAME, type: 'template',
                                    // execute_type sets campaignId → executeTemplate
                                    // defaults expectedCategory to MARKETING — pass
                                    // the template's real category (usually UTILITY).
                                    templateCategory: consentTemplateCategory || undefined,
                                    // Consent ask — executeTemplate must not log
                                    // it as a campaign send (sentContacts dedup).
                                    consentAsk: true,
                                    userid: e.userid, execute_type: e.id
                                };
                                if (actualSendsCount > 0) {
                                    await applySendPacing({
                                        channelKey: cred?.phone_no_id || cred?.business_acc_id || e.id
                                    });
                                }
                                actualSendsCount++;
                                let consentRes;
                                try {
                                    consentRes = await sendTemplate(consentRequest);
                                } catch (consentErr) {
                                    consentRes = { responseCode: '02', responseMessage: consentErr?.message || 'Send execution error' };
                                }
                                if (consentRes.response?.reason === 'opted_out' || consentRes.responseCode === '06' || (consentRes.response && consentRes.response.skipped === true)) {
                                    // Per-contact suppression — opted out mid-run or
                                    // frequency-capped. Terminal for this contact
                                    // only; never holds the batch like a tier limit.
                                    const skipReason = consentRes.response?.reason || 'frequency cap';
                                    try {
                                        await CampaignServices.updateWhatsappCampaignContactStatus(
                                            mobile.id, e.id, 'SKIPPED', skipReason
                                        );
                                    } catch (statusErr) {
                                        requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-consent-skipped-status-err', userId, ipAddress, statusErr || new Error('Consent skipped status update failed'));
                                    }
                                    try {
                                        if (skipReason === 'opted_out') {
                                            await CampaignServices.markConsentDeclinedIfAsked(e.id, mobile.mobile);
                                        } else {
                                            await CampaignServices.recordConsentAskAttempt(e.id, mobile.mobile, skipReason);
                                        }
                                    } catch (consentErr) {
                                        requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-record-consent-attempt-err', userId, ipAddress, consentErr || new Error('Record consent attempt failed'));
                                    }
                                    totalSkipped++;
                                    continue;
                                }
                                if (consentRes.responseCode === '09' || consentRes.responseCode === '10') {
                                    // Core billing guard — hold the run like a
                                    // tier limit; not a send failure.
                                    limitHeld = true;
                                    requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-core-guard-response', userId, ipAddress, { campaignId: e.id, mobile: mobile.mobile, code: consentRes.responseCode });
                                    break;
                                }
                                if (consentRes.responseCode === '07' || consentRes.limitReached === true) {
                                    limitHeld = true;
                                    requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-tier-hold-response', userId, ipAddress, { campaignId: e.id, mobile: mobile.mobile });
                                    break;
                                }
                                if (consentRes.responseCode === '00') {
                                    // Keep the wamid — a button reply carries it in
                                    // context.id, so the webhook can match consent
                                    // taps even if the button payload is custom.
                                    const consentWamid = consentRes.response?.messages?.[0]?.id || null;
                                    await CampaignServices.recordConsentAsk({
                                        campaignId: e.id, recipientId: mobile.id, mobile: mobile.mobile,
                                        userid: e.userid, template: CONSENT_TEMPLATE_NAME,
                                        consentMessageId: consentWamid
                                    });
                                    if (tierRemaining !== null) tierRemaining--;
                                    totalConsentAsked++;
                                    consentHeld = true;
                                } else {
                                    // Parity with the campaign-send path: a failed
                                    // send is a terminal FAILED, never retried
                                    // every tick. ASK_FAILED keeps it out of the
                                    // 24h waiting window.
                                    try {
                                        await CampaignServices.updateWhatsappCampaignContactStatus(
                                            mobile.id, e.id, 'FAILED', String(consentRes.responseMessage || 'consent send failed')
                                        );
                                    } catch (statusErr) {
                                        requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-consent-send-failed-status-err', userId, ipAddress, statusErr || new Error('Consent send failed status update failed'));
                                    }
                                    await CampaignServices.recordConsentAskAttempt(
                                        e.id, mobile.mobile, consentRes.responseMessage || 'consent send failed'
                                    );
                                    totalFailed++;
                                }
                                continue;
                            }
                            if (consentAsk.state === 'ASKED') {
                                // age_seconds is computed DB-side — immune to
                                // Node/MySQL timezone skew on the 24h window.
                                const ageSeconds = consentAsk.age_seconds != null
                                    ? Number(consentAsk.age_seconds)
                                    : (Date.now() - new Date(consentAsk.asked_at).getTime()) / 1000;
                                if (ageSeconds < CONSENT_WAIT_MS / 1000) {
                                    consentHeld = true;
                                    totalConsentWaiting++;
                                    continue;
                                }
                                // Wait window passed with no consent — expire.
                                await CampaignServices.markConsentExpired(consentAsk.id);
                                try {
                                    await CampaignServices.updateWhatsappCampaignContactStatus(
                                        mobile.id, e.id, 'FAILED', 'consent not given'
                                    );
                                } catch (statusErr) {
                                    requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-consent-expired-status-err', userId, ipAddress, statusErr || new Error('Consent expired status update failed'));
                                }
                                totalFailed++;
                                continue;
                            }
                            // Only an explicit GRANTED falls through to the campaign
                            // template — DECLINED/EXPIRED/ASK_FAILED are un-sendable.
                            if (consentAsk.state !== 'GRANTED') {
                                try {
                                    await CampaignServices.updateWhatsappCampaignContactStatus(
                                        mobile.id, e.id, 'FAILED', `consent ${String(consentAsk.state).toLowerCase().replace('_', ' ')}`
                                    );
                                } catch (statusErr) {
                                    requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-consent-unsendable-status-err', userId, ipAddress, statusErr || new Error('Consent unsendable status update failed'));
                                }
                                totalFailed++;
                                continue;
                            }
                        } else if (consentStatus && consentStatus.opt_in === 1) {
                            // Contact approved after an ask — flip the tracking row.
                            await CampaignServices.markConsentGrantedIfAsked(e.id, mobile.mobile);
                        }

                        // Task #12: Apply rate limiting and random jitter between consecutive campaign sends
                        if (actualSendsCount > 0) {
                            await applySendPacing({
                                channelKey: cred?.phone_no_id || cred?.business_acc_id || e.id
                            });
                        }
                        actualSendsCount++;

                        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-shoot 2', userId, ipAddress, apiRequest);

                        let parsedRes;
                        try {
                            parsedRes = await sendTemplate(apiRequest);
                        } catch (sendErr) {
                            parsedRes = { responseCode: '02', responseMessage: sendErr?.message || 'Send execution error' };
                        }

                        if (parsedRes.responseCode === '09' || parsedRes.responseCode === '10') {
                            // Core billing guard: '09' suspended, '10' plan cap —
                            // leave contact PENDING and stop the run; hold like
                            // the tier gate (not a failure, never reaches Meta).
                            limitHeld = true;
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-core-guard-response', userId, ipAddress, { campaignId: e.id, mobile: mobile.mobile, code: parsedRes.responseCode });
                            break;
                        }

                        if (parsedRes.responseCode === '07' || parsedRes.limitReached === true) {
                            // Tier hold — leave the contact PENDING (not SENT)
                            // and stop the run; resumed on the next tick.
                            limitHeld = true;
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-tier-hold-response', userId, ipAddress, { campaignId: e.id, mobile: mobile.mobile });
                            break;
                        }

                        if (parsedRes.responseCode === '06' || (parsedRes.response && parsedRes.response.skipped === true)) {
                            // Frequency-cap skip — final state, not a failure.
                            try {
                                await CampaignServices.updateWhatsappCampaignContactStatus(
                                    mobile.id, e.id, 'SKIPPED', parsedRes.response?.reason || 'frequency cap'
                                );
                            } catch (statusErr) {
                                requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-freqcap-skipped-status-err', userId, ipAddress, statusErr || new Error('Frequency cap skipped status update failed'));
                            }
                            totalSkipped++;
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-freqcap-skip', userId, ipAddress, apiRes);
                            continue;
                        }

                        // Task #14: Only mark SENT on confirmed Meta acceptance (responseCode === '00')
                        if (parsedRes.responseCode === '00') {
                            try {
                                await CampaignServices.updateWhatsappCampaignContactStatus(mobile.id, e.id, 'SENT', '');
                            } catch (statusErr) {
                                requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-sent-status-err', userId, ipAddress, statusErr || new Error('Sent status update failed'));
                            }
                            sentContacts.add(MessagingGovernance.normalizeMobile(mobile.mobile));
                            if (tierRemaining !== null) tierRemaining--;
                            totalSent++;
                        } else {
                            const errorMsg = parsedRes.responseMessage || parsedRes.error || (typeof apiRes === 'string' && apiRes.startsWith('WebException') ? apiRes : 'Send failed');
                            try {
                                await CampaignServices.updateWhatsappCampaignContactStatus(mobile.id, e.id, 'FAILED', String(errorMsg));
                            } catch (statusErr) {
                                requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron-update-failed-status-err', userId, ipAddress, statusErr || new Error('Failed status update failed'));
                            }
                            totalFailed++;
                        }

                        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-response 2', userId, ipAddress, apiRes);
                    }

                    if (quietHeld || limitHeld) break;
                    offset += batchSize;
                    if (contacts.length < batchSize) break;
                }
                // Update campaign status AFTER all contacts have been processed —
                // a quiet-hours or messaging-limit hold keeps it active so it
                // resumes next tick.
                if (!quietHeld && !limitHeld && !consentHeld) {
                    if (totalFailed > 0 && totalSent === 0 && totalSkipped === 0) {
                        await CampaignServices.updateActiveCampaign(e.id, 'F');
                    } else {
                        await CampaignServices.updateActiveCampaign(e.id, 'P');
                    }
                }
                if (consentHeld) {
                    requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-consent-hold', userId, ipAddress, {
                        campaignId: e.id, asked: totalConsentAsked, waiting: totalConsentWaiting
                    });
                }
            }

            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCron', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * GET /v1.0/runCampaignsCron
 * V1 cron — version 2.0 campaigns with Excel parsing, per-member body params,
 * whitelisted audience filtering, and campaign analytics insertion
 */
router.get('/v1.0/runCampaignsCron', cronSecret, async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1', userId, ipAddress, {});

        const spResObj = await CampaignServices.getActiveCampaignsV1();
        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-campaigns', userId, ipAddress, spResObj);

        if (spResObj.length > 0) {
            for (const e of spResObj) {
                if (e.version !== '2.0') continue;

                // Quiet hours: hold the campaign — it stays active and the next
                // tick after quietHoursEnd releases it (tenant timezone).
                const msgSettings = await MessagingGovernance.getSettings(e.userid);
                if (MessagingGovernance.isInQuietHours(msgSettings)) {
                    requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-quiet-hold', userId, ipAddress, { campaignId: e.id });
                    continue;
                }
                // Contacts already sent for this campaign (dedup + resume guard).
                const sentContacts = await MessagingGovernance.getCampaignSentContacts(e.id);

                // Messaging-tier budget (Meta portfolio daily limit, rolling
                // 24h). Fail-open: null = no cap; held contacts stay unsent
                // and the campaign stays active — resumed next tick.
                let limitHeld = false;
                let tierRemaining = null;
                try {
                    const budget = await MessagingTierLimit.getBudgetForUser(e.userid);
                    if (budget && !budget.unlimited && budget.remaining !== null) {
                        tierRemaining = MessagingTierLimit.enforcementApplies(true) ? budget.remaining : null;
                        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-tier-budget', userId, ipAddress, {
                            campaignId: e.id, consumed: budget.consumed, limit: budget.limit,
                            remaining: budget.remaining, mode: MessagingTierLimit.getMode()
                        });
                    }
                } catch (tierErr) {
                    requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCronV1-tier-budget', userId, ipAddress, tierErr);
                }

                const spWhitelistedAudience = await CampaignServices.getWhiteListedAudience(e.userid);
                const whitelistedAudience = spWhitelistedAudience.map(a => a.mobile_number);

                // Download and parse the Excel file for campaign data
                let campaignData = [];
                try {
                    const excelRes = await axios.get(e.excel_url);
                    campaignData = Array.isArray(excelRes.data) ? excelRes.data : [];
                } catch (excelErr) {
                    requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCronV1-excel', userId, ipAddress, excelErr);
                    continue;
                }

                const mobileNumbers = campaignData.map(dd => dd.mobileNumber).filter(Boolean);
                const uniqueList = [...new Set(mobileNumbers)];
                const members = uniqueList.map(m => ({ member_id: m, mobile: m, name: m }));

                requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-members', userId, ipAddress, members);

                // Insert analytics
                const duplicateCount = mobileNumbers.length - uniqueList.length;
                await CampaignServices.insertCampaignAnalyticsV1(e.id, e.userid, String(mobileNumbers.length), String(duplicateCount));

                // Auto-whitelist small campaigns (<=10 members)
                if (members.length <= 10) {
                    for (const member of members) {
                        try {
                            const cleanMobile = removeEmojis(member.mobile);
                            const cleanName = removeEmojis(member.name);
                            await CampaignServices.addWhiteListedAudience(e.userid, cleanMobile, cleanName);
                        } catch (_) { }
                    }
                }

                shuffle(members);

                const submissionRaw = members.length * parseFloat(e.submission || '1');
                let submissionCount = members.length <= 10 ? members.length : Math.round(submissionRaw);

                const contactsWhiteListed = [];
                const contactsNotWhiteListed = [];
                const contacts = [];

                for (const member of members) {
                    if (whitelistedAudience.includes(member.mobile)) {
                        contactsWhiteListed.push(member.mobile);
                    } else {
                        contactsNotWhiteListed.push(member.mobile);
                    }
                }

                for (const number of contactsWhiteListed) {
                    if (submissionCount > 0) { contacts.push(number); submissionCount--; }
                }
                for (const number of contactsNotWhiteListed) {
                    if (submissionCount > 0) { contacts.push(number); submissionCount--; }
                }

                // mobileNumber → row lookup (avoids O(n²) .find per member)
                const campaignDataByMobile = new Map(campaignData.map(dd => [dd.mobileNumber, dd]));

                // Log "submitted" for members not in contacts (skip contacts
                // already sent in a previous run — sent keys are the full
                // countryCode+mobile form used at send time)
                for (const member of members) {
                    const memberKeys = [
                        MessagingGovernance.normalizeMobile(member.mobile),
                        MessagingGovernance.normalizeMobile(`${(campaignDataByMobile.get(member.mobile) || {}).countryCode || ''}${member.mobile}`)
                    ];
                    if (!contacts.includes(member.mobile) && !memberKeys.some(k => sentContacts.has(k))) {
                        await WhatsappServices.insertWhatsappLogs(e.userid, member.mobile, 'delivered', '', 'whatsapp', 'CAMPAIGN', 'CAMPAIGN', e.template_id, 'submitted');
                    }
                }

                requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-contacts', userId, ipAddress, contacts);

                // Suppress contacts that opted out (opt_in = 0)
                const optedOutMobiles = await CampaignServices.getOptedOutMobiles(e.userid);

                let failedCount = 0;
                let successCount = 0;
                let skippedCount = 0;
                let quietHeld = false;
                for (const mobile of contacts) {
                    // Mid-run quiet hours: pause, keep the campaign active; the
                    // next tick after quietHoursEnd resumes (sent are skipped).
                    if (MessagingGovernance.isInQuietHours(msgSettings)) {
                        quietHeld = true;
                        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-quiet-hold-midrun', userId, ipAddress, { campaignId: e.id });
                        break;
                    }

                    const params1 = campaignDataByMobile.get(mobile) || {};
                    const bodyParams = [];
                    const headerParams = [];
                    const countryCode = params1.countryCode || '';

                    if (e.media) headerParams.push(e.media);

                    // Extract var1..var10 as body params
                    for (let i = 1; i <= 10; i++) {
                        const val = params1[`var${i}`];
                        if (val != null && val !== '') bodyParams.push(String(val));
                    }

                    const mobileWithCode = countryCode + mobile;
                    if (mobileWithCode.length > 9) {
                        if (optedOutMobiles.has(String(mobileWithCode).replace(/\D/g, ''))) {
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-optedout-skip', userId, ipAddress, { mobile: mobileWithCode });
                            continue;
                        }

                        if (sentContacts.has(MessagingGovernance.normalizeMobile(mobileWithCode))) {
                            continue; // already sent in a previous run
                        }

                        // Mid-run tier budget: hold, keep campaign active —
                        // unsent contacts resume on the next tick.
                        if (tierRemaining !== null && tierRemaining <= 0) {
                            limitHeld = true;
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-tier-hold', userId, ipAddress, { campaignId: e.id });
                            break;
                        }

                        // Task #23: Dispatch-Time Final Gate — live contact verification
                        const consentStatus = await CampaignServices.getContactConsentStatus(e.userid, mobileWithCode);
                        if (consentStatus && consentStatus.opt_in === 0) {
                            skippedCount++;
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-dispatch-optout-skip', userId, ipAddress, { mobile: mobileWithCode });
                            continue;
                        }

                        const apiRequest = {
                            contacts: [mobileWithCode], bodyParams, footerParams: [], headerParams,
                            languageCode: e.language_code, messaging_product: 'whatsapp',
                            secret: 'NA', templateName: e.template_id, type: 'template',
                            userid: e.userid, execute_type: e.id, format: e.format || ''
                        };

                        let parsed;
                        try {
                            parsed = await sendTemplate(apiRequest);
                        } catch (sendErr) {
                            parsed = { responseCode: '02', responseMessage: sendErr?.message || 'Send execution error' };
                        }

                        if (parsed.responseCode === '07' || parsed.limitReached === true) {
                            // Tier hold — stop the run; unsent contacts resume
                            // next tick once the rolling window frees capacity.
                            limitHeld = true;
                            requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-tier-hold-response', userId, ipAddress, { campaignId: e.id, mobile: mobileWithCode });
                            break;
                        }

                        if (parsed.responseCode === '00') {
                            successCount++;
                            sentContacts.add(MessagingGovernance.normalizeMobile(mobileWithCode));
                            if (tierRemaining !== null) tierRemaining--;
                        }
                        if (parsed.responseCode === '02') failedCount++;
                        if (parsed.responseCode === '06' || (parsed.response && parsed.response.skipped === true)) skippedCount++; // frequency-cap skip — final, do not resend

                        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCronV1-shoot-response', userId, ipAddress, apiRes);
                    }
                }

                // Update campaign status AFTER all contacts have been processed —
                // a quiet-hours or messaging-limit hold keeps the campaign
                // active so it resumes on the next tick.
                if (!quietHeld && !limitHeld) {
                    if (failedCount === contacts.length && contacts.length > 0) {
                        await CampaignServices.updateActiveCampaign(e.id, 'F');
                    } else if (successCount > 0 || (successCount + failedCount + skippedCount) >= contacts.length) {
                        await CampaignServices.updateActiveCampaign(e.id, 'P');
                    }
                }
            }

            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'runCampaignsCronV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// No RBAC middleware — routes are unprotected during frontend integration phase
// =============================================================================



router.post('/addContact', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'addContact', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.addCampaignContact(req.body, req.body.userid);
        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;

            // Postpaid billing: track contact usage on success (fire-and-forget)
            if (spResult.Id === 'Y') {
                const billingUserid = req.body.userid;
                SubscriptionAddonService.incrementUsage(billingUserid, 'contacts', 1)
                    .catch(err => console.error('[addContact] incrementUsage failed:', err.message));
                SubscriptionAddonService.checkServiceAccess(billingUserid, 'contacts', 1)
                    .then(result => {
                        if (result.status === 'EXCEEDED') {
                            SubscriptionAddonService.autoRecordOverage(billingUserid, 'contacts', 1)
                                .catch(err => console.error('[addContact] autoRecordOverage failed:', err.message));
                        }
                    })
                    .catch(err => console.error('[addContact] checkServiceAccess failed:', err.message));
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addContact', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/uploadBulkContact', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'uploadBulkContact', userId, ipAddress, req.body);

        const { contacts } = req.body;
        const billingUserid = req.body.userid;
        let count = 0;
        let invalidCount = 0;
        let duplicateCount = 0;
        const invalidNumbers = [];
        const seenNumbers = new Set();
        const validContacts = [];

        // Task #7: Validate phone format and deduplicate in-batch before database operations
        for (const contact of (contacts || [])) {
            const rawNumber = contact.contactNumber || contact.mobile || contact.phone || '';
            const rawCountryCode = contact.countryCode || '91';

            const phoneCheck = CampaignServices.validateContactPhone(rawNumber, rawCountryCode);
            if (!phoneCheck.valid) {
                invalidCount++;
                if (invalidNumbers.length < 10) {
                    invalidNumbers.push({ contactNumber: rawNumber, reason: phoneCheck.reason });
                }
                continue;
            }

            const dedupeKey = `${phoneCheck.countryCode}_${phoneCheck.nationalNumber}`;
            if (seenNumbers.has(dedupeKey)) {
                duplicateCount++;
                continue;
            }
            seenNumbers.add(dedupeKey);

            validContacts.push({
                ...contact,
                contactNumber: phoneCheck.nationalNumber,
                countryCode: phoneCheck.countryCode
            });
        }

        for (const contact of validContacts) {
            const spResObj = await CampaignServices.addCampaignContact(contact, billingUserid);
            if (spResObj.length > 0 && spResObj[0].Id === 'Y') { count++; }
        }

        response.responseCode = '00';
        response.responseMessage = `${count} contacts uploaded successfully`;
        response.validCount = count;
        response.invalidCount = invalidCount;
        response.duplicateCount = duplicateCount;
        if (invalidNumbers.length > 0) response.invalidNumbers = invalidNumbers;

        // Postpaid billing: track all successfully added contacts (fire-and-forget)
        if (count > 0) {
            SubscriptionAddonService.incrementUsage(billingUserid, 'contacts', count)
                .catch(err => console.error('[uploadBulkContact] incrementUsage failed:', err.message));
            SubscriptionAddonService.checkServiceAccess(billingUserid, 'contacts', count)
                .then(result => {
                    if (result.status === 'EXCEEDED') {
                        SubscriptionAddonService.autoRecordOverage(billingUserid, 'contacts', count)
                            .catch(err => console.error('[uploadBulkContact] autoRecordOverage failed:', err.message));
                    }
                })
                .catch(err => console.error('[uploadBulkContact] checkServiceAccess failed:', err.message));
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'uploadBulkContact', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/addContact', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addContact', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.addContactInAudienceList(req.body, req.body.userid);
        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            const isNew = spResult.Id === 'Y';

            response.responseCode = isNew ? '00' : '01';
            response.responseMessage = spResult.Message;

            if (isNew) {
                const billingUserid = req.body.userid;
                SubscriptionAddonService.incrementUsage(billingUserid, 'contacts', 1)
                    .catch(err => console.error('[addContact] incrementUsage failed:', err.message));
                SubscriptionAddonService.checkServiceAccess(billingUserid, 'contacts', 1)
                    .then(result => {
                        if (result.status === 'EXCEEDED') {
                            SubscriptionAddonService.autoRecordOverage(billingUserid, 'contacts', 1)
                                .catch(err => console.error('[addContact] autoRecordOverage failed:', err.message));
                        }
                    })
                    .catch(err => console.error('[addContact] checkServiceAccess failed:', err.message));
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addContact', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/v1.0/uploadBulkContact', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'uploadBulkContact', userId, ipAddress, req.body);

        const { contacts, userid: billingUserid } = req.body;
        let count = 0;
        let invalidCount = 0;
        let duplicateCount = 0;
        const invalidNumbers = [];
        const seenNumbers = new Set();
        const validContacts = [];

        // Task #7: Validate phone format and deduplicate in-batch before database operations
        for (const contact of (contacts || [])) {
            const rawNumber = contact.contactNumber || contact.mobile || contact.phone || '';
            const rawCountryCode = contact.countryCode || '91';

            const phoneCheck = CampaignServices.validateContactPhone(rawNumber, rawCountryCode);
            if (!phoneCheck.valid) {
                invalidCount++;
                if (invalidNumbers.length < 10) {
                    invalidNumbers.push({ contactNumber: rawNumber, reason: phoneCheck.reason });
                }
                continue;
            }

            const dedupeKey = `${phoneCheck.countryCode}_${phoneCheck.nationalNumber}`;
            if (seenNumbers.has(dedupeKey)) {
                duplicateCount++;
                continue;
            }
            seenNumbers.add(dedupeKey);

            validContacts.push({
                ...contact,
                contactNumber: phoneCheck.nationalNumber,
                countryCode: phoneCheck.countryCode
            });
        }

        for (const contact of validContacts) {
            try {
                const spResObj = await CampaignServices.addContactInAudienceList(contact, billingUserid);
                if (spResObj.length > 0 && spResObj[0].Id === 'Y') {
                    count++;
                }
            } catch (contactErr) {
                // Log individual contact failure and continue processing the rest
                requestLogger.logError(
                    CONTROLLER_NAME, 'uploadBulkContact:singleContact',
                    userId, ipAddress, contactErr
                );
            }
        }

        response.responseCode = '00';
        response.responseMessage = `${count} contacts uploaded successfully`;
        response.validCount = count;
        response.invalidCount = invalidCount;
        response.duplicateCount = duplicateCount;
        if (invalidNumbers.length > 0) response.invalidNumbers = invalidNumbers;

        if (count > 0) {
            SubscriptionAddonService.incrementUsage(billingUserid, 'contacts', count)
                .catch(err => console.error('[uploadBulkContact] incrementUsage failed:', err.message));
            SubscriptionAddonService.checkServiceAccess(billingUserid, 'contacts', count)
                .then(result => {
                    if (result.status === 'EXCEEDED') {
                        SubscriptionAddonService.autoRecordOverage(billingUserid, 'contacts', count)
                            .catch(err => console.error('[uploadBulkContact] autoRecordOverage failed:', err.message));
                    }
                })
                .catch(err => console.error('[uploadBulkContact] checkServiceAccess failed:', err.message));
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'uploadBulkContact', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/editContact', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'editContact', userId, ipAddress, req.body);

        if (!req.body.userid || !req.body.contactId || !req.body.contactNumber) {
            response.responseMessage = 'userid, contactId and contactNumber are required';
            return res.status(200).json(response);
        }

        const spResObj = await CampaignServices.editContactInAudienceList(req.body, req.body.userid);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;
            response.data = [{
                contactId: req.body.contactId,
                extra: spResult.Extra || ''
            }];
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'editContact', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/editContact', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'editContact', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.editCampaignContact(req.body, req.clientId);
        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'editContact', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/deleteContact', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteContact', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.deleteCampaignContact(req.body, req.clientId);
        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteContact', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getContacts
 * C#: getContacts(GetCampaignContactsRequest req)
 */
router.post('/getContacts', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContacts', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.getCampaignContacts(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContacts', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getContacts
 * C#: getContactsV1(GetCampaignContactsV1Request req)
 */
async function getContactsV1(body, { userId = 0, ipAddress = '' } = {}) {
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    try {
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, body);

        const { userid, pageIndex, recordPerPage } = body;
        const spResObj = await CampaignServices.getCampaignContactsWithPagination(userid, pageIndex, recordPerPage);
        if (spResObj) {

            const contacts = spResObj.data.map((cc) => {
                return {
                    ...cc,
                    last_conversation: restoreEmoji(cc.last_conversation)
                }
            })
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = contacts;
            response.metadata = spResObj.metadata;
        }
        return response;
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, error);
        return response;
    }
}

router.post('/v1.0/getContacts', async (req, res) => res.status(200).json(
    await getContactsV1(req.body, { userId: req.userId || 0, ipAddress: getClientIp(req) })
));

router.post('/v2.0/getContacts', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, req.body);

        const { userid, pageIndex, recordPerPage, filters } = req.body;
        const spResObj = await CampaignServices.getCampaignContactsWithPagination(
            userid, pageIndex, recordPerPage, filters || {}
        );

        if (spResObj) {
            const contacts = spResObj.data.map((cc) => ({
                ...cc,
                last_conversation: restoreEmoji(cc.last_conversation)
            }));
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = contacts;
            response.metadata = spResObj.metadata;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/** POST /Campaign/v1.0/getTags — Body: { userid } */
router.post('/v1.0/getTags', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No tags found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getTagsV1', userId, ipAddress, req.body);

        const { userid } = req.body;
        if (!userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const tags = await CampaignServices.getUniqueTags(userid);

        if (tags.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Tags fetched successfully';
            response.response = tags;
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'getTagsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCampaignContacts
 * C#: getContactsV1(GetCampaignContactsV1Request req)
 */
router.post('/v1.0/getCampaignContacts', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, req.body);

        const { userid, campaignId, pageIndex, recordPerPage } = req.body;
        const spResObj = await CampaignServices.getCampaignContactsByCampaignId(userid, campaignId, pageIndex, recordPerPage);
        if (spResObj) {

            const contacts = spResObj.data;
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = contacts;
            response.metadata = spResObj.metadata;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/searchContact', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, req.body);

        const { userid, searchText } = req.body;
        const contacts = await CampaignServices.searchContactInCampaignContacts(userid, searchText);
        if (contacts.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            const contactsToReturn = contacts.map(c => {
                let parsedTags = [];
                try {
                    parsedTags = typeof c.tags === 'string' ? JSON.parse(c.tags || '[]') : (c.tags || []);
                } catch (_) {
                    parsedTags = [];
                }
                return { ...c, tags: parsedTags };
            });
            response.data = contactsToReturn;
            response.metadata = {
                search: {
                    text: searchText
                }
            };
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCampaignContacts
 * C#: getContactsV1(GetCampaignContactsV1Request req)
 */
router.post('/v1.0/addContactsToExcludeList', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, req.body);

        const { userid, contacts } = req.body;

        for (const contact of contacts) {
            const { contactId, contactNumber, countryCode, contactName } = contact;
            await CampaignServices.addContactToExcludeList(userid, contactId, contactNumber, countryCode, contactName);
        }
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCampaignContacts
 * C#: getContactsV1(GetCampaignContactsV1Request req)
 */
router.post('/v1.0/deleteContactFromExcludeList', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, req.body);

        const { userid, contactExcludeId } = req.body;

        await CampaignServices.deleteContactFromExcludeList(userid, contactExcludeId);

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'contactExcludeId', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


/**
 * POST /v1.0/getCampaignContacts
 * C#: getContactsV1(GetCampaignContactsV1Request req)
 */
router.post('/v1.0/getContactsToExcludeList', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, req.body);

        const { userid, pageIndex, recordPerPage } = req.body;
        const spResObj = await CampaignServices.getContactToExcludeList(userid, pageIndex, recordPerPage);
        if (spResObj) {

            const contacts = spResObj.data;
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = contacts;
            response.metadata = spResObj.metadata;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


// Include List

/**
 * POST /v1.0/getCampaignContacts
 * C#: getContactsV1(GetCampaignContactsV1Request req)
 */
router.post('/v1.0/addContactsToIncludeList', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, req.body);

        const { userid, contacts } = req.body;

        for (const contact of contacts) {
            const { contactId, contactNumber, countryCode, contactName } = contact;
            await CampaignServices.addContactToIncludeList(userid, contactId, contactNumber, countryCode, contactName);
        }
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCampaignContacts
 * C#: getContactsV1(GetCampaignContactsV1Request req)
 */
router.post('/v1.0/deleteContactFromIncludeList', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, req.body);

        const { userid, contactExcludeId } = req.body;

        await CampaignServices.deleteContactFromIncludeList(userid, contactExcludeId);

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'contactExcludeId', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


/**
 * POST /v1.0/getCampaignContacts
 * C#: getContactsV1(GetCampaignContactsV1Request req)
 */
router.post('/v1.0/getContactsToIncludeList', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, req.body);

        const { userid, pageIndex, recordPerPage } = req.body;
        const spResObj = await CampaignServices.getContactToIncludeList(userid, pageIndex, recordPerPage);
        if (spResObj) {

            const contacts = spResObj.data;
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = contacts;
            response.metadata = spResObj.metadata;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Campaign Management Endpoints
// =============================================================================

/**
 * POST /addCampaign
 * C#: addCampaign(CreateCampaignRequest req)
 */
router.post('/addCampaign', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'addCampaign', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.addCampaign(req.body);
        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;

            if (spResult.Id === 'Y') {
                // Postpaid billing: track campaign creation (fire-and-forget)
                const billingUserid = req.clientId || req.body.userid;
                SubscriptionAddonService.incrementUsage(billingUserid, 'campaigns', 1)
                    .catch(err => console.error('[campaigns] incrementUsage failed:', err.message));
                SubscriptionAddonService.checkServiceAccess(billingUserid, 'campaigns', 1)
                    .then(result => {
                        if (result.status === 'EXCEEDED') {
                            SubscriptionAddonService.autoRecordOverage(billingUserid, 'campaigns', 1)
                                .catch(err => console.error('[campaigns] autoRecordOverage failed:', err.message));
                        }
                    })
                    .catch(err => console.error('[campaigns] checkServiceAccess failed:', err.message));
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addCampaign', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/createCampaign
 * C#: createCampaignV1(CreateCampaignRequest req)
 */
router.post('/v1.0/createCampaign', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'createCampaignV1', userId, ipAddress, req.body);

        const { userid, campaignName, startTime, endTime, interval, channel, members, template, headerParams, bodyParams, language_code, templateMetaId, purpose, instant, template_category } = req.body;

        const spResObj = await CampaignServices.createCampaignV2(
            userid, campaignName, startTime, endTime, interval, channel,
            members || [], template,
            JSON.stringify(headerParams || []), JSON.stringify(bodyParams || []),
            language_code, templateMetaId, purpose, instant, template_category, req.body.excel_url ? req.body.excel_url : ""
        );

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;

            if (spResult.Id === 'Y') {

                // Do not queue opted-out contacts (opt_in = 0)
                const optedOutMobiles = await CampaignServices.getOptedOutMobiles(userid);

                for (const member of members || []) {
                    if (optedOutMobiles.has(String(member.mobile).replace(/\D/g, ''))) continue;
                    await CampaignServices.insertWhatsappCampaignContacts(userid, spResult.Extra, member.mobile, member.name, "{}");
                }


                // Postpaid billing: track campaign creation (fire-and-forget)
                const billingUserid = req.clientId || userid;
                SubscriptionAddonService.incrementUsage(billingUserid, 'campaigns', 1)
                    .catch(err => console.error('[campaigns] incrementUsage failed:', err.message));
                SubscriptionAddonService.checkServiceAccess(billingUserid, 'campaigns', 1)
                    .then(result => {
                        if (result.status === 'EXCEEDED') {
                            SubscriptionAddonService.autoRecordOverage(billingUserid, 'campaigns', 1)
                                .catch(err => console.error('[campaigns] autoRecordOverage failed:', err.message));
                        }
                    })
                    .catch(err => console.error('[campaigns] checkServiceAccess failed:', err.message));
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'createCampaignV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v2.0/createCampaign
 * C#: createCampaignV2(CreateCampaignV2Request req)
 */
router.post('/v2.0/createCampaign', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'createCampaignV2', userId, ipAddress, req.body);

        const { userid, campaignName, startTime, endTime, interval, channel, template, language_code, templateMetaId, purpose, instant, template_category, excelUrl, mediaUrl, templateFormat } = req.body;

        // Validation for media
        const format = (templateFormat || '').toLowerCase();
        if (['video', 'document', 'image'].includes(format) && !mediaUrl) {
            response.responseCode = '03';
            response.responseMessage = 'Media is Required';
            return res.status(200).json(response);
        }

        const spResObj = await CampaignServices.createCampaignV22(
            userid, campaignName, startTime, endTime, interval, channel,
            [], template, '', '',
            language_code, templateMetaId, purpose, instant, template_category,
            excelUrl, mediaUrl || '', templateFormat || ''
        );

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;

            if (spResult.Id === 'Y') {
                // Postpaid billing: track campaign creation (fire-and-forget)
                const billingUserid = req.clientId || userid;
                SubscriptionAddonService.incrementUsage(billingUserid, 'campaigns', 1)
                    .catch(err => console.error('[campaigns] incrementUsage failed:', err.message));
                SubscriptionAddonService.checkServiceAccess(billingUserid, 'campaigns', 1)
                    .then(result => {
                        if (result.status === 'EXCEEDED') {
                            SubscriptionAddonService.autoRecordOverage(billingUserid, 'campaigns', 1)
                                .catch(err => console.error('[campaigns] autoRecordOverage failed:', err.message));
                        }
                    })
                    .catch(err => console.error('[campaigns] checkServiceAccess failed:', err.message));
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'createCampaignV2', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /editCampaign
 * C#: editCampaign(EditCampaignRequest req)
 */
router.post('/editCampaign', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'editCampaign', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.editCampaign(req.body);
        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'editCampaign', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteCampaign
 * C#: deleteCampaign(ChangeCampaignStatusRequest req)
 */
router.post('/deleteCampaign', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteCampaign', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.deleteCampaign(req.body);
        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteCampaign', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /changeCampaignStatus
 * C#: changeCampaignStatus(ChangeCampaignStatusRequest req)
 */
router.post('/changeCampaignStatus', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'changeCampaignStatus', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.changeCampaignStatus(req.body);
        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'changeCampaignStatus', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getCampaigns
 * C#: getCampaigns(GetCampaignsRequest req)
 */
router.post('/getCampaigns', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getCampaigns', userId, ipAddress, req.body);

        const { userid, campaignName } = req.body;
        const spResObj = await CampaignServices.getCampaigns(userid, campaignName || '');
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getCampaigns', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCampaigns
 * C#: getCampaignsV1(GetCampaignsV1Request req)
 */
router.post('/v1.0/getCampaigns', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getCampaignsV1', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.getCampaignsV1(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            // Attach the frequency-cap skipped count per campaign (additive
            // field — FE renders a dedicated pill). Never let it break the list.
            let skippedMap = new Map();
            try {
                skippedMap = await MessagingGovernance.getSkippedCountsByCampaign(req.body.userid);
            } catch (_) { /* non-fatal: campaigns still return without counts */ }
            response.data = spResObj.map(c => ({
                ...c,
                skipped: skippedMap.get(String(c.id ?? c.campaign_id ?? c.pk_campaign_id)) || 0
            }));
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getCampaignsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Analytics Endpoints
// =============================================================================

/**
 * POST /v1.0/getCampaignFunnelAnalytics
 * Body: { campaignId }
 *
 * Returns live raw counters, funnel drop-offs and calculated percentages for
 * one campaign. Failed is an independent flag and can overlap funnel stages.
 */
router.post('/v1.0/getCampaignFunnelAnalytics', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    let userId = 0;

    try {
        userId = req.userId || 0;
        const requesterId = req.userId || req.body?.userid || req.body?.userId || req.body?.clientId || req.headers?.['x-user-id'] || null;
        const parsedCampaignId = Number(req.body?.campaignId);
        if (Number.isInteger(parsedCampaignId) && parsedCampaignId > 0) {
            if (!requesterId) {
                response.responseCode = '01';
                response.responseMessage = 'Valid userId is required';
                return res.status(403).json(response);
            }
            const ownership = await CampaignServices.verifyCampaignOwnership(parsedCampaignId, requesterId);
            if (!ownership.exists) {
                response.responseCode = '01';
                response.responseMessage = 'Campaign not found';
                return res.status(404).json(response);
            }
            if (!ownership.authorized) {
                response.responseCode = '01';
                response.responseMessage = 'Unauthorized access to campaign analytics';
                return res.status(403).json(response);
            }
        }
        requestLogger.logRequest(
            CONTROLLER_NAME,
            'getCampaignFunnelAnalytics',
            userId,
            ipAddress,
            req.body
        );

        const campaignId = Number(req.body?.campaignId);
        if (!Number.isInteger(campaignId) || campaignId <= 0) {
            response.responseMessage = 'Valid campaignId is required';
            return res.status(400).json(response);
        }

        const analytics = await CampaignServices.getCampaignFunnelAnalytics(campaignId);
        if (!analytics) {
            response.responseMessage = 'Campaign not found';
            return res.status(404).json(response);
        }

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.data = analytics;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message || 'Internal server error';
        requestLogger.logError(
            CONTROLLER_NAME,
            'getCampaignFunnelAnalytics',
            userId,
            ipAddress,
            error
        );
        return res.status(500).json(response);
    }
});

/**
 * POST /api/Campaign/v2.0/getAnalyticsOverview
 * Body: { userid, fromDate, toDate }
 *
 * Returns WhatsApp, SMS and Email analytics for an overview page.
 * Dates are inclusive. Unsupported channel metrics are zero-filled and marked
 * in each channel's availability object.
 */
router.post('/v2.0/getAnalyticsOverview', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(
            CONTROLLER_NAME,
            'getAnalyticsOverview',
            userId,
            ipAddress,
            req.body
        );

        const { userid, fromDate, toDate, timezone, timeZone } = req.body || {};
        if (!userid || !fromDate || !toDate) {
            response.responseMessage = 'userid, fromDate and toDate are required';
            return res.status(400).json(response);
        }

        const fromTimestamp = Date.parse(fromDate);
        const toTimestamp = Date.parse(toDate);
        if (
            Number.isNaN(fromTimestamp) ||
            Number.isNaN(toTimestamp) ||
            fromTimestamp > toTimestamp
        ) {
            response.responseMessage = 'Invalid date range';
            return res.status(400).json(response);
        }

        const analytics = await CampaignServices.getChannelAnalyticsOverview(
            userid,
            fromDate,
            toDate,
            timezone || timeZone || req.query?.timezone || req.query?.timeZone
        );
        if (!analytics) {
            response.responseMessage = 'User not found';
            return res.status(404).json(response);
        }

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.data = analytics;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message || 'Internal server error';
        requestLogger.logError(
            CONTROLLER_NAME,
            'getAnalyticsOverview',
            userId,
            ipAddress,
            error
        );
        return res.status(500).json(response);
    }
});

/**
 * POST /api/Campaign/v3.0/getCommonAnalytics
 *
 * Unified cross-channel analytics for WhatsApp, SMS and Email.
 * Supports filters: channel, campaignId, templateId, audienceSegmentId, contactId, groupId.
 * granularity: DAY (default).
 */
router.post('/v3.0/getCommonAnalytics', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(
            CONTROLLER_NAME,
            'getCommonAnalytics',
            userId,
            ipAddress,
            req.body
        );

        const {
            userid,
            fromDate,
            toDate,
            channel,
            campaignId,
            templateId,
            audienceSegmentId,
            contactId,
            groupId,
            granularity
        } = req.body || {};

        if (!userid || !fromDate || !toDate) {
            response.responseMessage = 'userid, fromDate and toDate are required';
            return res.status(200).json(response);
        }

        const fromTimestamp = Date.parse(fromDate);
        const toTimestamp = Date.parse(toDate);
        if (
            Number.isNaN(fromTimestamp) ||
            Number.isNaN(toTimestamp) ||
            fromTimestamp > toTimestamp
        ) {
            response.responseMessage = 'Invalid date range';
            return res.status(200).json(response);
        }

        if (channel) {
            const normalized = String(channel).trim().toUpperCase();
            if (!['WHATSAPP', 'SMS', 'EMAIL'].includes(normalized)) {
                response.responseMessage = 'channel must be WHATSAPP, SMS or EMAIL';
                return res.status(200).json(response);
            }
        }

        if (granularity && String(granularity).toUpperCase() !== 'DAY') {
            response.responseMessage = 'Only DAY granularity is supported currently';
            return res.status(200).json(response);
        }

        const analytics = await CommonAnalyticsService.getCommonAnalytics(req.body);
        if (!analytics) {
            response.responseMessage = 'User not found';
            return res.status(200).json(response);
        }
        if (analytics.notFound) {
            response.responseMessage = analytics.reason || 'Campaign not found';
            return res.status(200).json(response);
        }

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.data = analytics;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(
            CONTROLLER_NAME,
            'getCommonAnalytics',
            userId,
            ipAddress,
            error
        );
        return res.status(200).json(response);
    }
});

/**
 * POST /v2.0/getCampaignAnalytics
 *
 * Body params:
 *   userid        {number|null}  — filter to a specific user; null = all users
 *   fromDate      {string|null}  — e.g. "2026-06-01" or "2026-06-01 00:00:00"
 *   toDate        {string|null}  — e.g. "2026-06-30 23:59:59"
 *   templateId    {string|null}  — e.g. "jyotiq"
 *   channel       {string|null}  — e.g. "Whatsapp"
 *   campaignId    {number|null}  — if set, returns single-campaign funnel payload
 *   reportType    {string}       — REQUIRED (unless campaignId): SUMMARY | DAILY_TREND
 *                                            | CAMPAIGN_LIST | TEMPLATE_PERF | USER_PERF | FUNNEL
 *
 * Response shape matches /v1.0/getCampaignFunnelAnalytics:
 *   { campaign?, counts, calculated, percentages }
 */
router.post('/v2.0/getCampaignAnalytics', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getCampaignAnalytics', userId, ipAddress, req.body);

        const { userid, fromDate, toDate, templateId, channel, reportType, campaignId } = req.body;

        // Single campaign → identical structure to getCampaignFunnelAnalytics
        const parsedCampaignId = Number(campaignId);
        if (Number.isInteger(parsedCampaignId) && parsedCampaignId > 0) {
            const analytics = await CampaignServices.getCampaignFunnelAnalytics(parsedCampaignId);
            if (!analytics) {
                response.responseCode = '01';
                response.responseMessage = 'Campaign not found';
                response.data = null;
                return res.status(404).json(response);
            }
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = analytics;
            response.reportType = 'FUNNEL';
            return res.status(200).json(response);
        }

        const VALID_REPORT_TYPES = ['SUMMARY', 'DAILY_TREND', 'CAMPAIGN_LIST', 'TEMPLATE_PERF', 'USER_PERF', 'FUNNEL'];
        if (!reportType || !VALID_REPORT_TYPES.includes(reportType)) {
            response.responseCode = '01';
            response.responseMessage = `reportType is required. Valid values: ${VALID_REPORT_TYPES.join(' | ')}`;
            return res.status(400).json(response);
        }

        const spResObj = await CampaignServices.getCampaignAnalyticsNew(
            userid ?? null,
            fromDate ?? null,
            toDate ?? null,
            templateId ?? null,
            channel ?? null,
            reportType
        );

        if (spResObj) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj.data;
            response.reportType = reportType;
        }

        return res.status(200).json(response);

    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message || 'Internal server error';
        requestLogger.logError(CONTROLLER_NAME, 'getCampaignAnalytics', userId, ipAddress, error);
        return res.status(500).json(response);
    }
});

/**
 * POST /getCampaignAnalytics
 * C#: getCampaignAnalytics(GetCampaignAnalyticsRequest req)
 */
router.post('/getCampaignAnalytics', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getCampaignAnalytics', userId, ipAddress, req.body);

        const { userid, campaignId, interval } = req.body;
        const spResObj = await CampaignServices.getCampaignAnalyticsWithInterval(userid, campaignId, interval);

        if (spResObj.length > 0) {
            let totalSent = 0, totalDelivered = 0, totalRead = 0, totalReplied = 0, totalFailed = 0;
            let totalAmoutSpent = 0, costPerDelivered = 0, costPerButtonClicked = 0, totalAccepted = 0
                , totalCampaignRunning = 0, totalCampaignCompleted = 0, totalCampaignPending = 0, totalCampaignFailed = 0;

            // Exclusive latest-status buckets → cumulative funnel totals
            // (read implies delivered+sent; delivered implies sent; etc.)
            for (const datapoint of spResObj) {
                const count = parseInt(datapoint.total) || 0;
                if (datapoint.status === 'read') {
                    totalRead += count;
                    totalDelivered += count;
                    totalSent += count;
                    totalAccepted += count;
                } else if (datapoint.status === 'delivered') {
                    totalDelivered += count;
                    totalSent += count;
                    totalAccepted += count;
                } else if (datapoint.status === 'sent') {
                    totalSent += count;
                    totalAccepted += count;
                } else if (datapoint.status === 'accepted') {
                    totalAccepted += count;
                } else if (datapoint.status === 'failed') {
                    totalFailed += count;
                } else if (datapoint.status === 'responded') {
                    totalReplied += count;
                    totalRead += count;
                    totalDelivered += count;
                    totalSent += count;
                    totalAccepted += count;
                } else if (datapoint.status === 'campaign-running') {
                    totalCampaignRunning += count;
                } else if (datapoint.status === 'campaign-completed') {
                    totalCampaignCompleted += count;
                } else if (datapoint.status === 'campaign-pending') {
                    totalCampaignPending += count;
                } else if (datapoint.status === 'campaign-failed') {
                    totalCampaignFailed += count;
                }
            }

            response.responseCode = '00';
            response.responseMessage = 'Data Fetched Successfully';
            response.data = {
                costPerButtonClicked, costPerDelivered, totalAmoutSpent,
                totalDelivered, totalFailed, totalRead, totalReplied, totalSent, totalAccepted, totalCampaignCompleted, totalCampaignFailed, totalCampaignPending, totalCampaignRunning
            };
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getCampaignAnalytics', userId, ipAddress, error);
        return res.status(500).json(response);
    }
});



/**
 * POST /v1.0/getCampaignAnalytics
 * C#: getCampaignAnalyticsV1(GetCampaignAnalyticsV11Request req)
 */
router.post('/v1.0/getCampaignAnalytics', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getCampaignAnalyticsV1', userId, ipAddress, req.body);

        const { userid, interval } = req.body;
        const spResObj = await CampaignServices.getCampaignAnalyticsV11(userid, interval);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getCampaignAnalyticsV1', userId, ipAddress, error);
        return res.status(500).json(response);
    }
});

/**
 * POST /v1.0/getCampaignConsentSummary
 * Per-state consent counts for a campaign (two-phase consent, migrations-017):
 * { waiting, granted, declined, expired, asked }.
 */
router.post('/v1.0/getCampaignConsentSummary', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: {} };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getCampaignConsentSummary', userId, ipAddress, req.body);

        const { campaignId } = req.body;
        if (!campaignId) {
            response.responseCode = '01';
            response.responseMessage = 'Invalid request: campaignId is required';
            return res.status(200).json(response);
        }

        response.data = await CampaignServices.getCampaignConsentSummary(campaignId);
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getCampaignConsentSummary', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getCampaignTemplates
 * C#: getCampaignTemplates(GetCampaignTemplatesRequest req)
 */
router.post('/getCampaignTemplates', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getCampaignTemplates', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.getCampaignTemplates(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getCampaignTemplates', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getTodaysCampaigns
 * C#: getTodaysCampaigns(GetTodaysCampaignsRequest req)
 */
router.post('/getTodaysCampaigns', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getTodaysCampaigns', userId, ipAddress, req.body);

        const spResObj = await CampaignServices.getTodaysCampaignsV1(req.body.interval);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getTodaysCampaigns', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// NOTE: /v1.0/runCampaignsCalculation has been moved above the auth middleware (public cron endpoint).

// =============================================================================
// Converted from C# — v1.0/test, getCampaignAnalyticsById
// (runCampaignsCron & v1.0/runCampaignsCron moved above auth middleware)
// =============================================================================

/**
 * POST /v1.0/test
 * Test endpoint — downloads an Excel file and converts it to JSON
 * Body: { (ignored, uses hardcoded URL) }
 */
router.post('/v1.0/test', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    const ipAddress = getClientIp(req);
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'test', userId, ipAddress, req.body);

        // Note: C# uses ExcelUtil.ConvertExcelToJson — in Node.js this would require
        // an xlsx parsing library. Returning a placeholder acknowledging the endpoint exists.
        response.responseCode = '00';
        response.responseMessage = 'Test endpoint — Excel conversion not yet ported to Node.js';
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'test', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// NOTE: runCampaignsCron & v1.0/runCampaignsCron moved above auth middleware — see top of file.

/**
 * POST /getCampaignAnalyticsById
 * Fetches template analytics from Meta Graph API for a specific campaign
 * Body: { userid, secret, metaTemplateId }
 */
router.post('/getCampaignAnalyticsById', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getCampaignAnalyticsById', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await CampaignServices.getWhatsappCredentials(b.userid, b.secret || '');

        if (spResObj.length > 0) {
            const spResObj1 = spResObj[0];
            if (spResObj1.Id === 'Y') {
                const templates = b.metaTemplateId;
                const now = Math.floor(Date.now() / 1000);
                // Today midnight
                const todayMidnight = new Date();
                todayMidnight.setHours(0, 0, 1, 0);
                const midnightTimestamp = Math.floor(todayMidnight.getTime() / 1000);

                const analyticsUrl = `https://graph.facebook.com/v20.0/${spResObj1.business_acc_id}/template_analytics?start=${midnightTimestamp}&end=${now}&granularity=daily&metric_types=cost,clicked,delivered,read,sent&template_ids=[${templates}]&access_token=${spResObj1.token}`;

                let analyticsData = null;
                try {
                    const analyticsRes = await axios.get(analyticsUrl);
                    analyticsData = analyticsRes.data;
                } catch (apiErr) {
                    requestLogger.logError(CONTROLLER_NAME, 'getCampaignAnalyticsById-api', userId, ipAddress, apiErr);
                }

                requestLogger.logRequest(CONTROLLER_NAME, 'getCampaignAnalyticsById-response', userId, ipAddress, analyticsData);

                if (analyticsData && analyticsData.data && analyticsData.data.length > 0) {
                    let totalSent = 0, totalDelivered = 0, totalRead = 0, totalReplied = 0, totalFailed = 0;
                    let totalAmoutSpent = 0, costPerDelivered = 0, costPerButtonClicked = 0;

                    for (const datapoint of analyticsData.data[0].data_points) {
                        totalSent += datapoint.sent || 0;
                        totalDelivered += datapoint.delivered || 0;
                        totalRead += datapoint.read || 0;
                        if (datapoint.cost && datapoint.cost.length >= 3) {
                            totalAmoutSpent += datapoint.cost[0].value || 0;
                            costPerDelivered += datapoint.cost[1].value || 0;
                            costPerButtonClicked += datapoint.cost[2].value || 0;
                        }
                    }

                    response.responseCode = '00';
                    response.responseMessage = 'Data Fetched Successfully';
                    response.data = {
                        costPerButtonClicked, costPerDelivered, totalAmoutSpent,
                        totalDelivered, totalFailed, totalRead, totalReplied, totalSent
                    };
                }
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getCampaignAnalyticsById', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Messaging Governance — frequency cap + quiet hours
// =============================================================================

/**
 * POST /v1.0/getMessagingSettings
 * Body: { userid }
 * Returns the tenant's messaging-governance settings; defaults when no row
 * exists (weeklyLimit 2, quiet hours off, 21:00–08:00). Quiet hours are
 * evaluated server-side in the timezone stored on the settings row
 * (default 'Asia/Kolkata', override via MESSAGING_SETTINGS_DEFAULT_TZ).
 */
router.post('/v1.0/getMessagingSettings', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getMessagingSettings', userId, ipAddress, req.body);

        const { userid } = req.body;
        const s = await MessagingGovernance.getSettings(userid);
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.response = {
            frequencyCapEnabled: true,
            weeklyLimit: s.weeklyLimit,
            quietHoursEnabled: s.quietHoursEnabled,
            quietHoursStart: s.quietHoursStart,
            quietHoursEnd: s.quietHoursEnd
        };
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getMessagingSettings', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/saveMessagingSettings
 * Body: { userid, frequencyCapEnabled, weeklyLimit, quietHoursEnabled,
 *         quietHoursStart, quietHoursEnd }
 * weeklyLimit must be 2 | 4 | 7; quietHoursStart must differ from
 * quietHoursEnd. Invalid input is rejected with responseCode '02'.
 */
router.post('/v1.0/saveMessagingSettings', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed' };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'saveMessagingSettings', userId, ipAddress, req.body);

        const { userid } = req.body;
        const check = MessagingGovernance.validateSettingsBody(req.body);
        if (!check.ok) {
            response.responseCode = '02';
            response.responseMessage = check.error;
            return res.status(200).json(response);
        }

        await MessagingGovernance.saveSettings(userid, check.value);
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'saveMessagingSettings', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getFrequencyCapExclusions
 * Body: { userid, templateCategory, members: [{ member_id, mobile }, ...] }
 * Read-only pre-launch preview: how many members would be frequency-capped
 * if the campaign ran right now. Non-MARKETING categories return 0.
 */
router.post('/v1.0/getFrequencyCapExclusions', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getFrequencyCapExclusions', userId, ipAddress, req.body);

        const { userid, templateCategory, members } = req.body;
        const result = await MessagingGovernance.countFrequencyCapExclusions({
            userid, templateCategory, members: Array.isArray(members) ? members : []
        });
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.response = { excludedCount: result.excludedCount };
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getFrequencyCapExclusions', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getConsentAudienceReport
 * Task #21: Generates audience consent breakdown report for Meta compliance/appeal evidence.
 * Returns: totalContacts, eligibleOptedInCount, quarantinedUnknownCount, optedOutSuppressedCount, metaSuppressedCount
 */
router.post('/v1.0/getConsentAudienceReport', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const targetUserId = req.body.userid || userId;
        requestLogger.logRequest(CONTROLLER_NAME, 'getConsentAudienceReport', userId, ipAddress, { userid: targetUserId });

        if (!targetUserId) {
            response.responseMessage = 'Missing required field: userid';
            return res.status(200).json(response);
        }

        const report = await CampaignServices.getConsentAudienceReport(targetUserId);
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.data = report;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getConsentAudienceReport', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * Task #47: Detailed Test Send Status & Error Tracking
 * GET or POST /v1.0/testSend/:id/status
 */
router.all(['/v1.0/testSend/:id/status', '/testSend/:id/status', '/v1.0/test-send/:id/status'], async (req, res) => {
    try {
        const id = req.params.id || req.body?.testSendId || req.query?.testSendId;
        const userId = req.body?.userid || req.query?.userid || req.userId || null;

        if (!id) {
            return res.status(400).json({ status: false, code: 'BAD_REQUEST', message: 'testSendId is required' });
        }

        const testSendService = require('../services/Campaign/testSendService');
        const status = await testSendService.getTestSendStatus(id, userId);

        if (!status) {
            return res.status(404).json({ status: false, code: 'NOT_FOUND', message: 'Test send not found' });
        }

        return res.status(200).json({ status: true, data: status });
    } catch (err) {
        return res.status(500).json({ status: false, code: 'SERVER_ERROR', message: err.message });
    }
});

module.exports = router;
module.exports.getContactsV1 = getContactsV1;
