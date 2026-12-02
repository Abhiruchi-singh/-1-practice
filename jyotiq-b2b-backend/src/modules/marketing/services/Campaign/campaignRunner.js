/**
 * WhatsApp campaign runner — extracted from GET /runCampaignsCron (v0 logic).
 * Shared by the cron HTTP endpoint and the optional in-process scheduler.
 *
 * Safety controls:
 *  - dryRun=true  -> only logs what WOULD be processed. No sends, no
 *    'submitted' log inserts, no campaign status updates.
 *  - isRunning lock -> prevents overlapping runs (scheduler tick vs
 *    manual endpoint hit running at the same time).
 */
const CampaignServices = require('./campaignServices');
const WhatsappServices = require('../Whatsapp/whatsappServices');
const MessagingGovernance = require('./messagingGovernance.service');
const MessagingTierLimit = require('./messagingTierLimit.service');
const { applySendPacing } = require('../../utils/campaignPacing');
const requestLogger = require('../../config/requestLogger');
const { executeTemplate } = require('../../controllers/MarketingWhatsappController');

const CONTROLLER_NAME = 'MarketingCampaignController';

// Task #18: campaign kill switch — auto-pause when the failure rate
// crosses a threshold after a minimum sample of send attempts.
// Defaults are conservative (30% of >=20 attempts). 0 disables.
const FAIL_PAUSE_MIN_ATTEMPTS = Math.max(parseInt(process.env.CAMPAIGN_FAIL_PAUSE_MIN, 10) || 20, 1);
const FAIL_PAUSE_PCT = (() => {
    const n = Number(process.env.CAMPAIGN_FAIL_PAUSE_PCT);
    return Number.isFinite(n) && n >= 0 && n <= 1 ? n : 0.3;
})();

// Two-phase campaign consent (migrations-017): pending-consent contacts get
// the whatsapp_consent template first; the campaign template sends only after
// they approve. Env-overridable for per-deployment template names.
// Mirrors the v2.0/runCampaignsCron endpoint so both send paths behave alike.
const CONSENT_TEMPLATE_NAME = process.env.CAMPAIGN_CONSENT_TEMPLATE || 'whatsapp_consent';
const CONSENT_TEMPLATE_LANG = process.env.CAMPAIGN_CONSENT_TEMPLATE_LANG || 'en';
const CONSENT_WAIT_MS = Math.max(1, Number(process.env.CAMPAIGN_CONSENT_WAIT_HOURS || 24)) * 60 * 60 * 1000;

let isRunning = false;
let timer = null;

/** Fisher-Yates shuffle — matches controller implementation */
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}

/**
 * Process all currently-active campaigns.
 * @param {Object} opts
 * @param {boolean} opts.dryRun - when true, nothing is sent or updated
 */
async function runActiveCampaigns({ dryRun } = {}) {
    if (isRunning) {
        return { skipped: true, reason: 'previous run still in progress', campaignsFound: 0 };
    }
    isRunning = true;
    const result = { dryRun: !!dryRun, campaignsFound: 0, campaigns: [], attemptedSends: 0 };
    try {
        // Housekeeping for the tier-usage ledger — rows past any rolling
        // window are dead weight. Never throws.
        await MessagingTierLimit.cleanupOldRows();

        const spResObj = await CampaignServices.getActiveCampaigns();
        requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-campaigns', 0, '', spResObj);

        result.campaignsFound = spResObj.length;

        // Hard guard: skip campaigns created before the configured go-live
        // cutoff — stale 'Y' campaigns can never fire. Unset/invalid = no cutoff.
        let minStart = null;
        if (process.env.CAMPAIGN_RUN_MIN_START) {
            const parsed = new Date(process.env.CAMPAIGN_RUN_MIN_START);
            if (!isNaN(parsed)) minStart = parsed;
            else requestLogger.logError(CONTROLLER_NAME, 'campaignRunner-config', 0, '', new Error(`Invalid CAMPAIGN_RUN_MIN_START: ${process.env.CAMPAIGN_RUN_MIN_START}`));
        }
        // Hard guard: cap campaigns processed per run (0 = unlimited).
        const maxCampaigns = Math.max(parseInt(process.env.CAMPAIGN_RUN_MAX_CAMPAIGNS || '0', 10) || 0, 0);
        let processed = 0;

        for (const e of spResObj) {
            if (minStart && new Date(e.campaign_start) < minStart) {
                requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-stale-skip', 0, '', { campaignId: e.id, name: e.campaign_name, campaign_start: e.campaign_start });
                result.campaigns.push({ id: e.id, name: e.campaign_name, skipped: 'campaign_start before CAMPAIGN_RUN_MIN_START' });
                continue;
            }
            if (maxCampaigns > 0 && processed >= maxCampaigns) {
                requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-cap-skip', 0, '', { campaignId: e.id, name: e.campaign_name });
                result.campaigns.push({ id: e.id, name: e.campaign_name, skipped: 'CAMPAIGN_RUN_MAX_CAMPAIGNS reached' });
                continue;
            }

            processed++;

            // Quiet hours: hold the whole campaign — it stays active and is
            // released by the next tick after quietHoursEnd (in the tenant TZ).
            const msgSettings = await MessagingGovernance.getSettings(e.userid);
            if (MessagingGovernance.isInQuietHours(msgSettings)) {
                requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-quiet-hold', 0, '', { campaignId: e.id, name: e.campaign_name });
                result.campaigns.push({ id: e.id, name: e.campaign_name, held: 'quiet hours' });
                continue;
            }

            const spWhitelistedAudience = await CampaignServices.getWhiteListedAudience(e.userid);
            const whitelistedAudience = spWhitelistedAudience.map(a => a.mobile_number);

            let members = [];
            try { members = JSON.parse(e.members || '[]'); } catch (_) { members = []; }
            // Consent-template personalization: members carry {name, mobile}.
            const memberNames = new Map(members.map(m => [m.mobile, m.name]));
            shuffle(members);

            const submissionRaw = members.length * parseFloat(e.submission || '1');
            let submissionCount = Math.max(Math.round(submissionRaw), 50);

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

            // Dedup: the same contact appearing twice in members must send once.
            const seenContacts = new Set();
            const contactsUnique = contacts.filter(n => {
                const k = MessagingGovernance.normalizeMobile(n);
                if (seenContacts.has(k)) return false;
                seenContacts.add(k);
                return true;
            });
            const contactsSet = new Set(contactsUnique);

            // Suppress contacts that opted out (opt_in = 0) — read-only, safe in dry run
            const optedOutMobiles = await CampaignServices.getOptedOutMobiles(e.userid);
            const sendable = contactsUnique.filter(m => !optedOutMobiles.has(String(m).replace(/\D/g, '')));

            if (dryRun) {
                requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-dryrun', 0, '', {
                    campaignId: e.id,
                    campaignName: e.campaign_name,
                    userid: e.userid,
                    members: members.length,
                    eligible: contacts.length,
                    afterOptOut: sendable.length
                });
                result.campaigns.push({ id: e.id, name: e.campaign_name, wouldSend: sendable.length });
                continue;
            }

            // Contacts already sent for this campaign — dedup guard for
            // re-runs after a quiet-hours hold.
            const sentContacts = await MessagingGovernance.getCampaignSentContacts(e.id);

            let cred = null;
            const spCreds = await WhatsappServices.getWhatsappCredentials(e.userid, 'NA');
            cred = spCreds && spCreds.length > 0 ? spCreds[0] : null;

            // Task #9: Validate template approval before campaign dispatch
            if (e.template_id && typeof e.template_id === 'string' && e.template_id.trim()) {
                const templateName = e.template_id.trim();
                let tplCheck;
                try {
                    tplCheck = await WhatsappServices.fetchTemplateStatus(
                        cred?.business_acc_id,
                        cred?.token,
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
                        requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-template-paused', 0, '', {
                            campaignId: e.id,
                            templateName,
                            status: tplCheck.status,
                            reason: tplCheck.error?.message
                        });
                        try {
                            await CampaignServices.updateActiveCampaign(e.id, 'P');
                        } catch (_) { }
                    } else {
                        requestLogger.logError(CONTROLLER_NAME, 'campaignRunner-template-validation-failed', 0, '', {
                            campaignId: e.id,
                            templateName,
                            reason: tplCheck.error?.message || tplCheck.status
                        });
                    }

                    result.campaigns.push({
                        id: e.id,
                        name: e.campaign_name,
                        sent: 0,
                        skipped: 0,
                        held: `template ${String(tplCheck.status || 'invalid').toLowerCase()}`
                    });
                    continue;
                }
            }

            // Log "submitted" for members not in contacts
            for (const member of members) {
                if (!contactsSet.has(member.mobile) && !sentContacts.has(MessagingGovernance.normalizeMobile(member.mobile))) {
                    await WhatsappServices.insertWhatsappLogs(e.userid, member.mobile, 'delivered', '', 'whatsapp', 'CAMPAIGN', 'CAMPAIGN', e.template_id, 'submitted');
                }
            }

            // Send templates via internal API for contacts in the batch
            let quietHeld = false;
            let limitHeld = false;
            let skippedCount = 0;
            let failedSends = 0;
            let killPaused = false;
            // Consent waiters hold the campaign open like quiet hours do.
            let consentHeld = false;
            let consentTemplateOk = null; // lazy-checked on first pending contact
            let consentTemplateLang = CONSENT_TEMPLATE_LANG;
            let consentTemplateCategory = null; // actual category — executeTemplate validates it
            let consentBodyVars = null; // sized to the template's {{n}} count
            let totalConsentAsked = 0;
            let totalConsentWaiting = 0;
            let consentSuppressed = 0;
            // Messaging-tier budget: Meta caps UNIQUE recipients reached
            // outside the CS window per portfolio per rolling 24h. Compute
            // remaining once, decrement per accepted send; contacts that
            // don't fit simply stay unsent and resume on the next tick
            // (WATI/Gupshup-style auto-split). Fail-open: null = no cap.
            let tierRemaining = null;
            try {
                const budget = await MessagingTierLimit.getBudgetForUser(e.userid);
                if (budget && !budget.unlimited && budget.remaining !== null) {
                    tierRemaining = MessagingTierLimit.enforcementApplies(true) ? budget.remaining : null;
                    requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-tier-budget', 0, '', {
                        campaignId: e.id, consumed: budget.consumed, limit: budget.limit,
                        effectiveLimit: budget.effectiveLimit, remaining: budget.remaining,
                        sendable: sendable.length, mode: MessagingTierLimit.getMode(),
                        wouldDefer: Math.max(0, sendable.length - budget.remaining)
                    });
                }
            } catch (tierErr) {
                requestLogger.logError(CONTROLLER_NAME, 'campaignRunner-tier-budget', 0, '', tierErr);
            }

            let actualSendsCount = 0;
            for (const mobile of contactsUnique) {
                // Mid-run quiet hours: pause, keep the campaign active; the next
                // tick after quietHoursEnd resumes (sent contacts are skipped).
                if (MessagingGovernance.isInQuietHours(msgSettings)) {
                    quietHeld = true;
                    requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-quiet-hold-midrun', 0, '', { campaignId: e.id });
                    break;
                }

                if (optedOutMobiles.has(String(mobile).replace(/\D/g, ''))) {
                    requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-optedout-skip', 0, '', { mobile });
                    continue;
                }

                if (sentContacts.has(MessagingGovernance.normalizeMobile(mobile))) {
                    continue; // already sent in a previous run
                }

                // Mid-run tier budget: hold, keep campaign active; the next
                // tick resumes once the rolling window frees capacity.
                if (tierRemaining !== null && tierRemaining <= 0) {
                    limitHeld = true;
                    requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-tier-hold', 0, '', { campaignId: e.id });
                    break;
                }

                let bodyParams = [], headerParams = [];
                try { bodyParams = JSON.parse(e.body_params || '[]'); } catch (_) { }
                try { headerParams = JSON.parse(e.header_params || '[]'); } catch (_) { }

                const apiRequest = {
                    contacts: [mobile], bodyParams, footerParams: [], headerParams,
                    languageCode: e.language_code, messaging_product: 'whatsapp',
                    secret: 'NA', templateName: e.template_id, type: 'template',
                    userid: e.userid, execute_type: e.id
                };

                // Dispatch-Time Final Gate — live contact verification.
                // Fail closed on lookup error: never send unverified.
                let consentStatus;
                try {
                    consentStatus = await CampaignServices.getContactConsentStatus(e.userid, mobile);
                } catch (cErr) {
                    consentStatus = undefined;
                    requestLogger.logError(CONTROLLER_NAME, 'campaignRunner-consent-status', 0, '', { campaignId: e.id, error: cErr.message });
                }
                if (consentStatus === undefined) {
                    consentSuppressed++;
                    continue;
                }

                if (consentStatus && consentStatus.opt_in === 0) {
                    // Opted out mid-run — terminal for this contact.
                    await CampaignServices.markConsentDeclinedIfAsked(e.id, mobile);
                    skippedCount++;
                    requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-dispatch-optout-skip', 0, '', { mobile });
                    continue;
                }

                // Two-phase consent (migrations-017): opt_in NULL means
                // consent was never asked — send whatsapp_consent first;
                // the campaign template only goes out after approval.
                if (consentStatus && consentStatus.opt_in === null) {
                    const consentAsk = await CampaignServices.getConsentAsk(e.id, mobile);
                    if (consentAsk && consentAsk.state === 'TRACKING_UNAVAILABLE') {
                        // Consent table missing — without ask-once dedup,
                        // sending would spam this contact every cron tick.
                        consentSuppressed++;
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
                                requestLogger.logError(CONTROLLER_NAME, 'campaignRunner-consent-template-check', 0, '', { campaignId: e.id, error: cTplErr.message });
                            }
                            if (!consentTemplateOk) {
                                requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-consent-template-unavailable', 0, '', { campaignId: e.id, template: CONSENT_TEMPLATE_NAME });
                            }
                        }
                        if (!consentTemplateOk) {
                            // ASK_FAILED persists the failure — next tick skips
                            // this contact instead of re-checking every run.
                            await CampaignServices.recordConsentAskAttempt(e.id, mobile, 'consent template unavailable');
                            consentSuppressed++;
                            continue;
                        }
                        // Shared ask: a consent template already went to
                        // this mobile from another running campaign in the
                        // last 24h — piggyback on it instead of spamming a
                        // second one. Record this campaign's wait too so
                        // reporting stays accurate.
                        const sharedAsk = await CampaignServices.getRecentConsentAskForMobile(mobile, CONSENT_WAIT_MS / 3600000);
                        if (sharedAsk) {
                            await CampaignServices.recordConsentAsk({
                                campaignId: e.id, mobile, userid: e.userid,
                                template: CONSENT_TEMPLATE_NAME, askedAt: sharedAsk.asked_at
                            });
                            consentHeld = true;
                            totalConsentWaiting++;
                            continue;
                        }
                        // Tier budget applies — a consent ask is still an
                        // outside-window template send for this number.
                        if (tierRemaining !== null && tierRemaining <= 0) {
                            limitHeld = true;
                            requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-tier-hold', 0, '', { campaignId: e.id });
                            break;
                        }
                        const consentBodyParams = consentBodyVars
                            ? consentBodyVars.map((v, i) => (i === 0 ? (memberNames.get(mobile) || 'Customer') : v))
                            : [memberNames.get(mobile) || 'Customer'];
                        const consentRequest = {
                            contacts: [mobile], bodyParams: consentBodyParams, footerParams: [], headerParams: [],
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
                                channelKey: cred?.phone_no_id || cred?.business_acc_id || e.id,
                                dryRun
                            });
                        }
                        actualSendsCount++;
                        requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-consent-shoot', 0, '', consentRequest);
                        // Same 30s timeout as the campaign send — a hung Meta
                        // call must not hold the isRunning lock forever.
                        const consentRes = await Promise.race([
                            executeTemplate(consentRequest),
                            new Promise(resolve => setTimeout(() => resolve({ responseMessage: 'SendTimeout: no response within 30s' }), 30000))
                        ]);
                        requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-consent-response', 0, '', consentRes);
                        result.attemptedSends++;
                        if (consentRes.response?.reason === 'opted_out' || consentRes.responseCode === '06' || (consentRes.response && consentRes.response.skipped === true)) {
                            // Per-contact suppression — opted out mid-run or
                            // frequency-capped. Terminal for this contact
                            // only; never holds the batch like a tier limit.
                            const skipReason = consentRes.response?.reason || 'frequency cap';
                            if (skipReason === 'opted_out') {
                                await CampaignServices.markConsentDeclinedIfAsked(e.id, mobile);
                            } else {
                                await CampaignServices.recordConsentAskAttempt(e.id, mobile, skipReason);
                            }
                            skippedCount++;
                            continue;
                        }
                        if (consentRes.responseCode === '09' || consentRes.responseCode === '10') {
                            // Core billing guard — hold like a tier limit; not
                            // a send failure. Consent never reached Meta.
                            limitHeld = true;
                            requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-core-guard-response', 0, '', { campaignId: e.id, mobile, code: consentRes.responseCode });
                            break;
                        }
                        if (consentRes.responseCode === '07' || consentRes.limitReached === true) {
                            limitHeld = true;
                            requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-tier-hold-response', 0, '', { campaignId: e.id, mobile });
                            break;
                        }
                        if (consentRes.responseCode === '00') {
                            // Keep the wamid — a button reply carries it in
                            // context.id, so the webhook can match consent
                            // taps even if the button payload is custom.
                            const consentWamid = consentRes.response?.messages?.[0]?.id || null;
                            await CampaignServices.recordConsentAsk({
                                campaignId: e.id, mobile, userid: e.userid,
                                template: CONSENT_TEMPLATE_NAME, consentMessageId: consentWamid
                            });
                            if (tierRemaining !== null) tierRemaining--;
                            totalConsentAsked++;
                            consentHeld = true;
                        } else {
                            // Parity with the campaign-send path: a failed
                            // send is terminal, never retried every tick.
                            // ASK_FAILED keeps it out of the 24h window.
                            await CampaignServices.recordConsentAskAttempt(
                                e.id, mobile, consentRes.responseMessage || 'consent send failed');
                            consentSuppressed++;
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
                        consentSuppressed++;
                        continue;
                    }
                    // Only an explicit GRANTED falls through to the campaign
                    // template — DECLINED/EXPIRED/ASK_FAILED are un-sendable.
                    if (consentAsk.state !== 'GRANTED') {
                        consentSuppressed++;
                        continue;
                    }
                } else if (consentStatus && consentStatus.opt_in === 1) {
                    // Contact approved after an ask — flip the tracking row.
                    await CampaignServices.markConsentGrantedIfAsked(e.id, mobile);
                }

                // Task #12: Bounded pacing & jitter between successive outbound send attempts
                if (actualSendsCount > 0) {
                    await applySendPacing({
                        channelKey: cred?.phone_no_id || cred?.business_acc_id || e.id,
                        dryRun
                    });
                }
                actualSendsCount++;

                requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-shoot', 0, '', apiRequest);

                // The Meta call has no timeout — a hung send would hold the
                // isRunning lock forever and stall the scheduler. Race a timeout.
                const parsedRes = await Promise.race([
                    executeTemplate(apiRequest),
                    new Promise(resolve => setTimeout(() => resolve({ responseMessage: 'SendTimeout: no response within 30s' }), 30000))
                ]);

                requestLogger.logRequest(CONTROLLER_NAME, 'runCampaignsCron-response', 0, '', parsedRes);
                result.attemptedSends++;

                if (parsedRes.responseCode === '09' || parsedRes.responseCode === '10') {
                    // Core billing guard: '09' suspended, '10' plan cap — stop
                    // the campaign loop now; hold like the tier gate (not a
                    // send failure, never reaches Meta, never billable).
                    limitHeld = true;
                    requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-core-guard-response', 0, '', { campaignId: e.id, mobile, code: parsedRes.responseCode });
                    break;
                }
                if (parsedRes.responseCode === '07' || parsedRes.limitReached === true) {
                    // Tier hold: gate ('07') or Meta rejected with a limit
                    // error (counter drift) — stop now, resume next tick.
                    limitHeld = true;
                    requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-tier-hold-response', 0, '', { campaignId: e.id, mobile });
                    break;
                }
                if (parsedRes.responseCode === '06' || (parsedRes.response && parsedRes.response.skipped === true)) {
                    skippedCount++; // frequency-cap skip — final, do not resend
                } else if (parsedRes.responseCode === '00') {
                    sentContacts.add(MessagingGovernance.normalizeMobile(mobile));
                    if (tierRemaining !== null) tierRemaining--;
                } else {
                    failedSends++; // real failure — Meta rejected or send errored
                }

                // Task #18: kill switch — stop a failing campaign before it
                // burns the number's reputation on the rest of the list.
                // Cap-skips ('06') are excluded — they are intentional, not failures.
                if (FAIL_PAUSE_PCT > 0 && actualSendsCount >= FAIL_PAUSE_MIN_ATTEMPTS
                    && failedSends / actualSendsCount >= FAIL_PAUSE_PCT) {
                    killPaused = true;
                    requestLogger.logError(CONTROLLER_NAME, 'campaignRunner-kill-switch', 0, '',
                        `campaign ${e.id} auto-paused: ${failedSends}/${actualSendsCount} sends failed (>= ${FAIL_PAUSE_PCT * 100}%)`);
                    break;
                }
            }

            // Update campaign status AFTER all contacts have been processed —
            // unless held by quiet hours, the messaging-tier limit or pending
            // consent waiters (campaign stays active, resumes next tick).
            if (!quietHeld && !limitHeld && !consentHeld) {
                await CampaignServices.updateActiveCampaign(e.id, 'P');
            }
            if (consentHeld) {
                requestLogger.logRequest(CONTROLLER_NAME, 'campaignRunner-consent-hold', 0, '', {
                    campaignId: e.id, asked: totalConsentAsked, waiting: totalConsentWaiting
                });
            }
            result.campaigns.push({ id: e.id, name: e.campaign_name, sent: sendable.length, skipped: skippedCount, held: limitHeld ? 'messaging limit' : (quietHeld ? 'quiet hours' : (consentHeld ? 'consent wait' : undefined)), killPaused: killPaused || undefined, failedSends: failedSends || undefined, consentAsked: totalConsentAsked || undefined, consentWaiting: totalConsentWaiting || undefined, consentSuppressed: consentSuppressed || undefined });
        }
        return result;
    } finally {
        isRunning = false;
    }
}

/**
 * Optional in-process scheduler — OFF unless
 * WHATSAPP_CAMPAIGN_SCHEDULER_ENABLED === 'true'.
 * CAMPAIGN_RUN_DRY_RUN defaults to true (must be 'false' to actually send).
 */
function startScheduler() {
    if (process.env.WHATSAPP_CAMPAIGN_SCHEDULER_ENABLED !== 'true') {
        console.log('[campaignRunner] scheduler disabled — WHATSAPP_CAMPAIGN_SCHEDULER_ENABLED is not true');
        return;
    }
    if (timer) return;
    let intervalMs = parseInt(process.env.CAMPAIGN_RUN_INTERVAL_MS || '300000', 10);
    if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
        console.warn(`[campaignRunner] invalid CAMPAIGN_RUN_INTERVAL_MS — falling back to 300000ms`);
        intervalMs = 300000;
    }
    const dryRun = process.env.CAMPAIGN_RUN_DRY_RUN !== 'false';
    console.log(`[campaignRunner] scheduler started — every ${intervalMs}ms, dryRun=${dryRun}`);
    timer = setInterval(() => {
        runActiveCampaigns({ dryRun }).catch(err => {
            console.error('[campaignRunner] run failed:', err.message);
            requestLogger.logError(CONTROLLER_NAME, 'campaignRunner-scheduler', 0, '', err);
        });
    }, intervalMs);

    // Task #36: scheduled number-health poll — fallback for tenants whose
    // WABA isn't webhook-subscribed so ban/restriction state can't go unseen.
    // Disabled via WHATSAPP_HEALTH_POLL_ENABLED=false; default 15 min.
    if (process.env.WHATSAPP_HEALTH_POLL_ENABLED !== 'false') {
        const { pollAllNumberHealth } = require('../Whatsapp/numberHealthPoller');
        let healthInterval = parseInt(process.env.WHATSAPP_HEALTH_POLL_INTERVAL_MS || '900000', 10);
        if (!Number.isFinite(healthInterval) || healthInterval <= 0) healthInterval = 900000;
        const runHealthPoll = () => pollAllNumberHealth().catch(err =>
            requestLogger.logError(CONTROLLER_NAME, 'health-poll-scheduler', 0, '', err));
        setInterval(runHealthPoll, healthInterval);
        setTimeout(runHealthPoll, 30000); // first pass shortly after boot
        console.log(`[campaignRunner] number-health poll started — every ${healthInterval}ms`);
    }
}

module.exports = { runActiveCampaigns, startScheduler };
