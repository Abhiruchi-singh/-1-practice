/**
 * CampaignServices - Node.js conversion of CampaignServices.cs
 * Contains campaign management business logic services for contacts,
 * campaigns, templates, analytics, and whitelisted audiences.
 */

const db = require('../../config/db');
const { parsePhoneNumberFromString } = require('libphonenumber-js');
const { resolveTenantTimezone } = require('../Analytics/commonAnalyticsService');

// Consent-ask template (migrations-017). Its log rows in aks_whatsapp_logs
// must not count toward campaign delivery funnel metrics.
const CAMPAIGN_CONSENT_TEMPLATE = process.env.CAMPAIGN_CONSENT_TEMPLATE || 'whatsapp_consent';


function normalizeContactNumber(contactNumber, countryCode) {
    const cc = (countryCode || '').toString().replace(/\D/g, '');
    if (!cc) return '';

    const raw = (contactNumber || '').toString().trim();
    if (!raw) return '';

    const cleaned = raw.replace(/[^\d+]/g, '');
    const digitsOnly = cleaned.replace(/\D/g, '');

    if (!digitsOnly) return '';

    // Case 1: Explicit international number like +91..., +55..., +1...
    if (cleaned.startsWith('+')) {
        const parsed = parsePhoneNumberFromString(cleaned);
        if (parsed && parsed.countryCallingCode === cc) {
            return parsed.nationalNumber;
        }
        return digitsOnly;
    }

    // Case 2: Number without +, but starts with given country code.
    // Try interpreting it as an international number by prefixing +.
    if (digitsOnly.startsWith(cc) && digitsOnly.length > cc.length) {
        const forcedInternational = '+' + digitsOnly;
        const parsed = parsePhoneNumberFromString(forcedInternational);

        if (parsed && parsed.countryCallingCode === cc) {
            return parsed.nationalNumber;
        }
    }

    // Case 3: Already a local/national number, keep as-is.
    return digitsOnly;
}

/**
 * Task #7: Validate and sanitize contact phone numbers using libphonenumber-js.
 * Enforces length bounds, dummy digit pattern rejections, and strict E.164 parsing.
 */
function validateContactPhone(contactNumber, countryCode = '91') {
    const cc = (countryCode || '91').toString().replace(/\D/g, '');
    const raw = (contactNumber || '').toString().trim();
    if (!raw) return { valid: false, reason: 'empty_phone_number' };

    const cleaned = raw.replace(/[^\d+]/g, '');
    const digitsOnly = cleaned.replace(/\D/g, '');

    if (!digitsOnly || digitsOnly.length < 7 || digitsOnly.length > 15) {
        return { valid: false, reason: 'invalid_length' };
    }

    // Reject repeated dummy digits (e.g. 0000000000, 1111111111)
    if (/^(\d)\1+$/.test(digitsOnly)) {
        return { valid: false, reason: 'repeated_dummy_digits' };
    }

    // Reject sequential dummy sequences
    if (['0123456789', '1234567890'].includes(digitsOnly)) {
        return { valid: false, reason: 'sequential_dummy_digits' };
    }

    let parsed = null;
    if (cleaned.startsWith('+')) {
        parsed = parsePhoneNumberFromString(cleaned);
    } else {
        if (digitsOnly.startsWith(cc) && digitsOnly.length > cc.length) {
            parsed = parsePhoneNumberFromString('+' + digitsOnly);
        }
        if (!parsed || !parsed.isValid()) {
            parsed = parsePhoneNumberFromString('+' + cc + digitsOnly);
        }
    }

    if (!parsed || !parsed.isValid()) {
        return { valid: false, reason: 'invalid_phone_format' };
    }

    return {
        valid: true,
        nationalNumber: parsed.nationalNumber,
        countryCode: parsed.countryCallingCode || cc,
        e164: parsed.number
    };
}

/**
 * Consent-proof fields that may accompany an explicit optIn (1 or 0):
 * optInSource is trimmed to the VARCHAR(50) audit column; optInAt falls back
 * to the current time when the caller sent a value that does not parse.
 * `requested` tells the caller whether a stamp was asked for at all.
 */
function parseConsentStamp(req, optInVal) {
    let rawSource = null;
    let rawAt = null;
    if (optInVal === 0) {
        rawSource = req.optOutSource ?? req.opt_out_source ?? req.optInSource ?? req.opt_in_source ?? null;
        rawAt = req.optOutAt ?? req.opt_out_at ?? req.optInAt ?? req.opt_in_at ?? null;
    } else {
        rawSource = req.optInSource ?? req.opt_in_source ?? null;
        rawAt = req.optInAt ?? req.opt_in_at ?? null;
    }
    const source = typeof rawSource === 'string' && rawSource.trim()
        ? rawSource.trim().slice(0, 50)
        : null;
    const parsed = rawAt != null ? new Date(rawAt) : null;
    return {
        source,
        at: parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date(),
        requested: source !== null || rawAt != null
    };
}

let _hasConsentAuditColumns = null;
async function hasConsentAuditColumns() {
    if (_hasConsentAuditColumns !== null) return _hasConsentAuditColumns;
    try {
        const [rows] = await db.query(
            "SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'aks_user_contacts' AND COLUMN_NAME = 'opt_in_source'"
        );
        _hasConsentAuditColumns = (rows[0]?.cnt || 0) > 0;
    } catch (_) {
        _hasConsentAuditColumns = false;
    }
    return _hasConsentAuditColumns;
}

/**
 * Best-effort consent-proof write. Tolerates databases where migrations-011
 * has not run yet (audit columns missing) — the stamp is skipped instead of
 * failing the whole contact operation. Any other error still propagates.
 */
async function stampConsentColumns(write) {
    try {
        await write();
    } catch (err) {
        if (err.code !== 'ER_BAD_FIELD_ERROR') throw err;
    }
}

function percentage(value, total) {
    const num = Number(value) || 0;
    const denom = Number(total) || 0;
    return denom > 0 ? Number(((num / denom) * 100).toFixed(2)) : 0;
}

/**
 * Shared funnel payload used by:
 * - /v1.0/getCampaignFunnelAnalytics
 * - /v2.0/getCampaignAnalytics (SUMMARY / CAMPAIGN_LIST / FUNNEL / etc.)
 */
function buildFunnelAnalyticsPayload(rawCounts = {}, campaignOrMeta = null) {
    const uploaded = Number(rawCounts.uploaded || 0);
    const duplicate = Number(rawCounts.duplicate || 0);
    const targeted = Number(
        rawCounts.targeted != null
            ? rawCounts.targeted
            : Math.max(uploaded - duplicate, 0)
    );
    const submitted = Number(
        rawCounts.submitted != null
            ? Math.max(Number(rawCounts.submitted) || 0, 0)
            : rawCounts.dispatchedMobiles != null
            ? Math.max(Number(rawCounts.dispatchedMobiles) || 0, 0)
            : 0
    );
    const accepted = Number(rawCounts.accepted || 0);
    const sent = Number(rawCounts.sent || 0);
    const delivered = Number(rawCounts.delivered || 0);
    const read = Number(rawCounts.read || 0);
    const failed = Number(rawCounts.failed || 0);
    const responded = Number(rawCounts.responded || 0);

    const payload = {
        counts: {
            uploaded,
            duplicate,
            targeted,
            submitted,
            accepted,
            sent,
            delivered,
            read,
            failed,
            responded
        },
        calculated: {
            notAccepted: Math.max(submitted - accepted, 0),
            notSent: Math.max(accepted - sent, 0),
            notDelivered: Math.max(sent - delivered, 0),
            notRead: Math.max(delivered - read, 0),
            notResponded: Math.max(read - responded, 0)
        },
        percentages: {
            acceptedOfSubmitted: percentage(accepted, submitted),
            sentOfSubmitted: percentage(sent, submitted),
            deliveredOfSubmitted: percentage(delivered, submitted),
            readOfSubmitted: percentage(read, submitted),
            failedOfSubmitted: percentage(failed, submitted),
            respondedOfSubmitted: percentage(responded, submitted),
            deliveredOfSent: percentage(delivered, sent),
            readOfDelivered: percentage(read, delivered),
            respondedOfRead: percentage(responded, read)
        }
    };

    if (campaignOrMeta && typeof campaignOrMeta === 'object') {
        payload.campaign = campaignOrMeta;
    }

    return payload;
}

function addChannelDetails(payload, {
    channel,
    totalCampaigns = 0,
    pending = 0,
    clicked = 0,
    availability = {}
}) {
    payload.campaign = {
        channel,
        totalCampaigns: Number(totalCampaigns || 0)
    };
    payload.counts.pending = Number(pending || 0);
    payload.counts.clicked = Number(clicked || 0);
    payload.calculated.notClicked = availability.clicked
        ? Math.max(payload.counts.sent - payload.counts.clicked, 0)
        : 0;
    payload.percentages.clickedOfSubmitted = availability.clicked
        ? percentage(payload.counts.clicked, payload.counts.submitted)
        : 0;
    payload.percentages.clickedOfSent = availability.clicked
        ? percentage(payload.counts.clicked, payload.counts.sent)
        : 0;

    if (!availability.delivered) {
        payload.calculated.notDelivered = 0;
        payload.percentages.deliveredOfSubmitted = 0;
        payload.percentages.deliveredOfSent = 0;
    }
    if (!availability.read) {
        payload.calculated.notRead = 0;
        payload.percentages.readOfSubmitted = 0;
        payload.percentages.readOfDelivered = 0;
    }
    if (!availability.responded) {
        payload.calculated.notResponded = 0;
        payload.percentages.respondedOfSubmitted = 0;
        payload.percentages.respondedOfRead = 0;
    }

    payload.availability = availability;
    return payload;
}

const CampaignServices = {
    /**
     * Authorize API client using Basic Auth header
     * @param {string} authHeader - Basic auth header
     * @param {string} ip - Client IP address
     * @returns {Promise<Array>} Authentication response
     */
    async authorization(authHeader, ip) {
        try {
            const base64Credentials = authHeader.replace('Basic ', '').trim();
            const decodedCredentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
            const [username, password] = decodedCredentials.split(':');

            const [rows] = await db.query(
                'CALL sp_api_client_authenticate(?, ?, ?)',
                [username, password, ip]
            );
            return rows[0] || [];
        } catch (error) {
            console.error(`[${new Date().toISOString()}] authorization error - IP: ${ip}`, error.message);
            return [{ Id: '401|UnAuthorized|' }];
        }
    },

    /**
     * Get WhatsApp credentials
     * @param {string} userid - User ID
     * @param {string} secret - Secret key
     * @returns {Promise<Array>} WhatsApp credentials
     */
    async getWhatsappCredentials(userid, secret) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_whatsapp_credetials(?, ?)',
            [userid, secret]
        );
        return rows[0] || [];
    },



    /**
     * Add campaign contact
     * @param {Object} req - Request object with contact details
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Add contact response
     */
    async addCampaignContact(req, clientId) {
        const countryCode = (req.countryCode || '91').toString().replace(/\D/g, '');
        const contactNumber = normalizeContactNumber(req.contactNumber, countryCode);

        const [rows] = await db.query(
            'CALL sp_anlook_add_contacts_campaign(?, ?, ?, ?, ?, ?, ?)',
            [
                clientId,
                contactNumber,
                req.contactEmail,
                req.contactName,
                req.gender,
                JSON.stringify(req.tags),
                countryCode
            ]
        );

        return rows[0] || [];
    },

    async addContactInAudienceList(req, clientId) {
        const countryCode = (req.countryCode || '91').toString().replace(/\D/g, '');
        const contactNumber = normalizeContactNumber(req.contactNumber, countryCode);

        // opt_in is tri-state: NULL = unknown, 1 = opted in, 0 = opted out.
        // When the caller does not specify it — or sends an unusable value —
        // reuse the stored value so an auto-add (webhook) or bulk import can
        // never reset an opt-out to 1. (A stray string would silently cast
        // to 0, i.e. opted out, inside the SP.)
        const rawOptIn = req.optIn !== undefined ? req.optIn : req.opt_in;
        let explicitOptIn;
        if (rawOptIn === 1 || rawOptIn === '1' || rawOptIn === true) explicitOptIn = 1;
        else if (rawOptIn === 0 || rawOptIn === '0' || rawOptIn === false) explicitOptIn = 0;

        const existing = explicitOptIn === undefined
            ? await this.getContactOptIn(clientId, countryCode, contactNumber)
            : null;
        const optIn = explicitOptIn !== undefined ? explicitOptIn : (existing ? existing.opt_in : null);

        const [rows] = await db.query(
            'CALL sp_contact_add_contacts_campaign_v1(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [
                clientId,
                contactNumber,
                req.contactEmail || null,
                req.contactName || null,
                req.gender || null,
                req.tags ? JSON.stringify(req.tags) : null,
                countryCode,
                req.age || null,
                req.city || null,
                req.state || null,
                req.language || null,
                req.incomeRange || null,
                req.channel || null,
                req.domain || null,
                req.device || null,
                req.product || null,
                optIn,
                req.source || null,
                req.leadScore || 0,
                req.lifecycleStage || 'lead',
                req.dateOfBirth || null,
            ]
        );

        // The SP coalesces a NULL opt_in param to 1 on INSERT, so whenever the
        // resolved value is NULL (silent caller with a stored NULL, or a
        // brand-new contact) it must be written back directly after the call.
        // Consent proof (optInSource / optInAt) is stamped only when the caller
        // sent it alongside an explicit 1/0.
        const consent = parseConsentStamp(req, explicitOptIn);
        const stampConsent = explicitOptIn !== undefined && consent.requested;

        if (optIn == null || stampConsent) {
            const pkId = await this.resolveUserPk(clientId);
            if (pkId) {
                if (optIn == null) {
                    await db.query(
                        `UPDATE aks_user_contacts
                         SET opt_in = ?
                         WHERE fk_user_id = ? AND country_code = ? AND contact_number = ?`,
                        [optIn, pkId, String(countryCode), String(contactNumber)]
                    );
                }
                if (stampConsent) {
                    const cols = explicitOptIn === 1
                        ? 'opt_in_source = ?, opt_in_at = ?'
                        : 'opt_out_source = ?, opt_out_at = ?';
                    await stampConsentColumns(() => db.query(
                        `UPDATE aks_user_contacts
                         SET ${cols}
                         WHERE fk_user_id = ? AND country_code = ? AND contact_number = ?`,
                        [consent.source, consent.at, pkId, String(countryCode), String(contactNumber)]
                    ));
                }
            }
        }

        return rows[0] || [];
    },

    async editContactInAudienceList(req, clientId) {
        let contactNumber = (req.contactNumber || '').toString()
            .replace(/\+/g, '')
            .replace(/\s/g, '');

        // opt_in is tri-state: NULL = consent pending, 1 = opted in, 0 = opted
        // out. Edit contract: key absent -> don't touch consent (preserve the
        // stored value); explicit null (or a "pending"/"unknown"/2 sentinel)
        // -> consent pending; 1/0 -> opted in/out. Unrecognized values fall
        // through to preserve rather than write garbage into a consent column.
        const rawOptIn = req.optIn !== undefined ? req.optIn : req.opt_in;
        let optIn;
        if (rawOptIn === 1 || rawOptIn === '1' || rawOptIn === true) {
            optIn = 1;
        } else if (rawOptIn === 0 || rawOptIn === '0' || rawOptIn === false) {
            optIn = 0;
        } else if (rawOptIn === null || rawOptIn === 'pending' || rawOptIn === 'unknown' || rawOptIn === 2) {
            optIn = null;
        } else if (req.contactId) {
            const [existing] = await db.query(
                'SELECT opt_in FROM aks_user_contacts WHERE pk_contact_id = ? LIMIT 1',
                [req.contactId]
            );
            optIn = existing[0] ? existing[0].opt_in : null;
        }

        const [rows] = await db.query(
            'CALL sp_contact_edit_contacts_campaign_v1(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [
                clientId,
                req.contactId,
                contactNumber,
                req.contactEmail || null,
                req.contactName || null,
                req.gender || null,
                req.tags ? JSON.stringify(req.tags) : null,
                req.countryCode || '91',
                req.age || null,
                req.city || null,
                req.state || null,
                req.language || null,
                req.incomeRange || null,
                req.channel || null,
                req.domain || null,
                req.device || null,
                req.product || null,
                optIn,
                req.source || null,
                req.leadScore || 0,
                req.lifecycleStage || 'lead',
                req.dateOfBirth || null
            ]
        );

        // Same guard as addContactInAudienceList: this SP's UPDATE does
        // COALESCE(_opt_in, 1), so whenever the resolved value is NULL —
        // silent caller with a stored NULL, or an explicit "consent pending" —
        // it must be written back directly after the SP call.
        if (optIn == null && req.contactId) {
            await db.query(
                'UPDATE aks_user_contacts SET opt_in = ? WHERE pk_contact_id = ?',
                [optIn, req.contactId]
            );
        }

        // Consent proof (optInSource / optInAt) — stamped only when caller
        // explicitly sent 1/0; pending (NULL) and unrecognized values carry
        // no proof even when the resolved (preserved) value is 1/0.
        const consentEvent = (rawOptIn === 1 || rawOptIn === '1' || rawOptIn === true) ? 1
            : (rawOptIn === 0 || rawOptIn === '0' || rawOptIn === false) ? 0
            : null;
        const consent = parseConsentStamp(req, consentEvent);
        if (consentEvent !== null && consent.requested && req.contactId) {
            const cols = consentEvent === 1
                ? 'opt_in_source = ?, opt_in_at = ?'
                : 'opt_out_source = ?, opt_out_at = ?';
            await stampConsentColumns(() => db.query(
                `UPDATE aks_user_contacts SET ${cols} WHERE pk_contact_id = ?`,
                [consent.source, consent.at, req.contactId]
            ));
        }

        return rows[0] || [];
    },

    /**
     * Contact row for (user, country_code, contact_number) — { opt_in }.
     * Resolves userid as pk_user_id or us_code via resolveUserPk.
     * Returns null when no such contact exists.
     */
    async getContactOptIn(userid, countryCode, contactNumber) {
        if (!contactNumber) return null;

        const pkId = await this.resolveUserPk(userid);
        if (!pkId) return null;

        const [rows] = await db.query(
            `SELECT opt_in FROM aks_user_contacts
             WHERE fk_user_id = ? AND country_code = ? AND contact_number = ?
             LIMIT 1`,
            [pkId, String(countryCode || ''), String(contactNumber || '')]
        );
        return rows[0] || null;
    },

    /**
     * Mobile numbers (country_code + contact_number, the format used by
     * whatsapp_campaign_contacts.mobile) that are opted out (opt_in = 0).
     * Used to suppress opted-out contacts in campaign send loops.
     * @returns {Promise<Set<string>>}
     */
    async getOptedOutMobiles(userid) {
        const pkId = await this.resolveUserPk(userid);
        if (!pkId) return new Set();

        const [rows] = await db.query(
            `SELECT CONCAT(country_code, contact_number) AS mobile
             FROM aks_user_contacts
             WHERE fk_user_id = ? AND opt_in = 0`,
            [pkId]
        );
        return new Set(rows.map(r => String(r.mobile)));
    },

    /**
     * Mark a contact as opted out (opt_in = 0) — WhatsApp opt-out keywords.
     * Resolves userid as pk_user_id or us_code via resolveUserPk (the pk is
     * resolved with a SELECT first because comparing a varchar us_code against
     * the numeric pk column errors under strict mode in UPDATE statements).
     * @returns {Promise<number>} affected row count
     */
    async optOutContact(userid, countryCode, contactNumber, source = 'whatsapp_inbound') {
        if (!contactNumber) return 0;

        const pkId = await this.resolveUserPk(userid);
        if (!pkId) return 0;

        let affected = 0;
        try {
            const [result] = await db.query(
                `UPDATE aks_user_contacts
                 SET opt_in = 0, opt_out_at = NOW(), opt_out_source = ?
                 WHERE fk_user_id = ? AND country_code = ? AND contact_number = ?`,
                [source, pkId, String(countryCode || ''), String(contactNumber || '')]
            );
            if ((result?.affectedRows || 0) === 0) {
                await db.query(
                    `INSERT INTO aks_user_contacts (fk_user_id, country_code, contact_number, opt_in, opt_out_at, opt_out_source, contact_name, indate, \`update\`)
                     VALUES (?, ?, ?, 0, NOW(), ?, 'Opted Out Contact', NOW(), NOW())`,
                    [pkId, String(countryCode || ''), String(contactNumber || ''), source]
                );
                affected = 1;
            } else {
                affected = result?.affectedRows || 0;
            }
        } catch (err) {
            if (err.code !== 'ER_BAD_FIELD_ERROR') throw err;
            // Audit columns not present yet (migrations-011 not applied)
            const [result] = await db.query(
                `UPDATE aks_user_contacts
                 SET opt_in = 0
                 WHERE fk_user_id = ? AND country_code = ? AND contact_number = ?`,
                [pkId, String(countryCode || ''), String(contactNumber || '')]
            );
            if ((result?.affectedRows || 0) === 0) {
                await db.query(
                    `INSERT INTO aks_user_contacts (fk_user_id, country_code, contact_number, opt_in, contact_name, indate, \`update\`)
                     VALUES (?, ?, ?, 0, 'Opted Out Contact', NOW(), NOW())`,
                    [pkId, String(countryCode || ''), String(contactNumber || '')]
                );
                affected = 1;
            } else {
                affected = result?.affectedRows || 0;
            }
        }

        // Task #23: Inbound STOP immediate in-flight queue cancellation
        try {
            await this.cancelInFlightQueuesForContact(userid, countryCode, contactNumber, 'Opted out prior to dispatch');
        } catch (cancelErr) {
            console.error('[optOutContact] cancelInFlightQueuesForContact failed:', cancelErr.message);
        }

        return affected;
    },

    /**
     * Task #23: Dispatch-Time Final Gate — live contact opt_in & suppression verification.
     * Re-queries the contact's live opt_in and suppression status immediately before Meta dispatch.
     */
    async getContactConsentStatus(userid, contactNumber, countryCode = null) {
        if (!contactNumber) return null;
        const pkId = await this.resolveUserPk(userid);
        if (!pkId) return null;

        const cleanDigits = String(contactNumber).replace(/\D/g, '');
        const nationalDigits = cleanDigits.slice(-10);

        try {
            const [rows] = await db.query(
                `SELECT opt_in, opt_out_at, opt_out_source, status
                 FROM aks_user_contacts
                 WHERE fk_user_id = ?
                   AND (contact_number = ? OR RIGHT(contact_number, 10) = ? OR CONCAT(country_code, contact_number) = ?)
                 ORDER BY \`update\` DESC
                 LIMIT 1`,
                [pkId, cleanDigits, nationalDigits, cleanDigits]
            );
            return rows[0] || null;
        } catch (err) {
            if (err.code === 'ER_BAD_FIELD_ERROR') return null;
            throw err;
        }
    },

    /**
     * Task #23: Immediately cancel/skip all unsent/pending/queued campaign recipient rows,
     * scheduled messages, and outbox jobs for a tenant and contact number across all active campaigns.
     */
    async cancelInFlightQueuesForContact(userid, countryCode, contactNumber, reason = 'Opted out prior to dispatch') {
        if (!contactNumber) return { cancelledCampaignContacts: 0, cancelledQueueMessages: 0 };
        const pkId = await this.resolveUserPk(userid);
        if (!pkId) return { cancelledCampaignContacts: 0, cancelledQueueMessages: 0 };

        const cleanDigits = String(contactNumber).replace(/\D/g, '');
        const nationalDigits = cleanDigits.slice(-10);
        const fullNumber = countryCode ? `${String(countryCode).replace(/\D/g, '')}${nationalDigits}` : cleanDigits;

        let cancelledContacts = 0;
        let cancelledQueues = 0;

        // 1. Cancel in whatsapp_campaign_contacts
        try {
            const [campRows] = await db.query(
                `UPDATE whatsapp_campaign_contacts
                 SET status = 'SKIPPED',
                     error_message = ?,
                     updated_at = NOW()
                 WHERE (user_id = ? OR campaign_id IN (SELECT pk_campaign_id FROM aks_user_campaign WHERE fk_user_id = ?))
                   AND (mobile = ? OR RIGHT(mobile, 10) = ? OR mobile = ?)
                   AND status IN ('PENDING', 'QUEUED', 'PROCESSING')`,
                [reason, pkId, pkId, cleanDigits, nationalDigits, fullNumber]
            );
            cancelledContacts = campRows?.affectedRows || 0;
        } catch (err) {
            console.error('[cancelInFlightQueuesForContact] Error cancelling campaign contacts:', err.message);
        }

        // 2. Cancel in aks_whatsapp_message_queue
        try {
            const [queueRows] = await db.query(
                `UPDATE aks_whatsapp_message_queue
                 SET status = 'SKIPPED',
                     refrence = ?
                 WHERE fk_user_id = ?
                   AND (mobile = ? OR RIGHT(mobile, 10) = ? OR mobile = ?)
                   AND status = 'N'`,
                [reason, pkId, cleanDigits, nationalDigits, fullNumber]
            );
            cancelledQueues = queueRows?.affectedRows || 0;
        } catch (err) {
            console.error('[cancelInFlightQueuesForContact] Error cancelling message queue:', err.message);
        }

        // 3. Cancel in outbox_events if any pending outbound campaign events
        try {
            await db.query(
                `UPDATE outbox_events
                 SET status = 'FAILED',
                     error_message = ?
                 WHERE tenant_id = ?
                   AND status = 'PENDING'
                   AND (payload_json LIKE ? OR payload_json LIKE ?)`,
                [reason, pkId, `%${nationalDigits}%`, `%${fullNumber}%`]
            );
        } catch (_) {}

        return { cancelledCampaignContacts: cancelledContacts, cancelledQueueMessages: cancelledQueues };
    },

    /**
     * Mark a contact as opted in (opt_in = 1) — WhatsApp opt-in keywords
     * (START / SUBSCRIBE / etc.). Same userid resolution as optOutContact.
     * @returns {Promise<number>} affected row count
     */
    async optInContact(userid, countryCode, contactNumber, source = 'whatsapp_inbound') {
        if (!contactNumber) return 0;

        const pkId = await this.resolveUserPk(userid);
        if (!pkId) return 0;

        let affected;
        try {
            const [result] = await db.query(
                `UPDATE aks_user_contacts
                 SET opt_in = 1, opt_in_at = NOW(), opt_in_source = ?
                 WHERE fk_user_id = ? AND country_code = ? AND contact_number = ?`,
                [source, pkId, String(countryCode || ''), String(contactNumber || '')]
            );
            affected = result?.affectedRows || 0;
        } catch (err) {
            if (err.code !== 'ER_BAD_FIELD_ERROR') throw err;
            const [result] = await db.query(
                `UPDATE aks_user_contacts
                 SET opt_in = 1
                 WHERE fk_user_id = ? AND country_code = ? AND contact_number = ?`,
                [pkId, String(countryCode || ''), String(contactNumber || '')]
            );
            affected = result?.affectedRows || 0;
        }
        // Flip any campaign consent asks waiting on this approval — keeps the
        // tracking table accurate even for campaigns that already completed.
        if (affected > 0) {
            try {
                await db.query(
                    `UPDATE whatsapp_campaign_consent
                        SET state = 'GRANTED', granted_at = NOW()
                      WHERE state = 'ASKED'
                        AND (userid = ? OR userid IS NULL)
                        AND RIGHT(mobile, 10) = ?`,
                    [userid, String(contactNumber).replace(/\D/g, '').slice(-10)]
                );
            } catch (err) {
                if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] consent grant flip failed:', err.message);
            }
        }
        return affected;
    },

    /**
     * Task #21: Mobile numbers that are either opted out (0) or unconsented (NULL).
     * Used to quarantine unconsented contacts in standard marketing campaign send loops.
     */
    async getUnconsentedMobiles(userid) {
        const pkId = await this.resolveUserPk(userid);
        if (!pkId) return new Set();

        const [rows] = await db.query(
            `SELECT CONCAT(country_code, contact_number) AS mobile, contact_number
             FROM aks_user_contacts
             WHERE fk_user_id = ? AND (opt_in = 0 OR opt_in IS NULL)`,
            [pkId]
        );
        const set = new Set();
        for (const r of rows) {
            if (r.mobile) set.add(String(r.mobile).replace(/\D/g, ''));
            if (r.contact_number) set.add(String(r.contact_number).replace(/\D/g, ''));
        }
        return set;
    },

    // ==================== CAMPAIGN CONSENT TRACKING ====================
    // whatsapp_campaign_consent (migrations-017). Every helper is fail-open —
    // a tracking error must never break a campaign send tick.

    /** Consent-ask row for one recipient in one campaign, or null.
     *  age_seconds is DB-side elapsed — no Node/MySQL timezone skew. */
    async getConsentAsk(campaignId, mobile) {
        try {
            const [rows] = await db.query(
                `SELECT id, state, asked_at, ask_attempts,
                        TIMESTAMPDIFF(SECOND, asked_at, NOW()) AS age_seconds
                 FROM whatsapp_campaign_consent
                 WHERE campaign_id = ? AND mobile = ? LIMIT 1`,
                [campaignId, String(mobile)]
            );
            return rows[0] || null;
        } catch (err) {
            if (err.code === 'ER_NO_SUCH_TABLE') {
                // Sentinel — without the table there is no ask-once dedup, so
                // callers must fail closed rather than resend consent every tick.
                return { state: 'TRACKING_UNAVAILABLE', error: 'ER_NO_SUCH_TABLE' };
            }
            console.error('[campaignServices] getConsentAsk failed:', err.message);
            return null;
        }
    },

    /**
     * Any still-fresh ASKED row for this mobile in ANY campaign — a contact in
     * two running campaigns must not receive a second consent template. Match
     * on last-10 digits like getContactConsentStatus.
     */
    async getRecentConsentAskForMobile(mobile, withinHours = 24) {
        try {
            const [rows] = await db.query(
                `SELECT id, campaign_id, state, asked_at
                 FROM whatsapp_campaign_consent
                 WHERE RIGHT(mobile, 10) = ? AND state = 'ASKED'
                   AND asked_at >= NOW() - INTERVAL ? HOUR
                 ORDER BY asked_at DESC LIMIT 1`,
                [String(mobile).replace(/\D/g, '').slice(-10), Math.max(1, Number(withinHours) || 24)]
            );
            return rows[0] || null;
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] getRecentConsentAskForMobile failed:', err.message);
            return null;
        }
    },

    /**
     * Consent ask by the wamid of the sent consent template — a button reply
     * carries it in context.id, letting the webhook match consent replies
     * regardless of the merchant-chosen button payload.
     */
    async getConsentAskByMessageId(wamid) {
        if (!wamid) return null;
        try {
            const [rows] = await db.query(
                `SELECT id, campaign_id, mobile, state
                 FROM whatsapp_campaign_consent WHERE consent_message_id = ? LIMIT 1`,
                [String(wamid)]
            );
            return rows[0] || null;
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] getConsentAskByMessageId failed:', err.message);
            return null;
        }
    },

    /** Record a consent ask. ON DUPLICATE handles tick races — never double-asks.
     *  askedAt lets a shared cross-campaign ask carry the real send time. */
    async recordConsentAsk({ campaignId, recipientId = null, mobile, userid = null, template = 'whatsapp_consent', consentMessageId = null, askedAt = null }) {
        try {
            await db.query(
                `INSERT INTO whatsapp_campaign_consent
                   (campaign_id, recipient_id, mobile, userid, consent_template, consent_message_id, state, asked_at)
                 VALUES (?, ?, ?, ?, ?, ?, 'ASKED', COALESCE(?, NOW()))
                 ON DUPLICATE KEY UPDATE
                   ask_attempts = ask_attempts + 1,
                   consent_message_id = VALUES(consent_message_id), error = NULL`,
                [campaignId, recipientId, String(mobile), userid, template, consentMessageId, askedAt]
            );
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] recordConsentAsk failed:', err.message);
        }
    },

    /** Bump the attempt count/error when the consent send itself failed.
     *  Uses ASK_FAILED (not ASKED) — a send that never reached the user must
     *  not sit in the 24h waiting window. */
    async recordConsentAskAttempt(campaignId, mobile, error) {
        try {
            await db.query(
                `INSERT INTO whatsapp_campaign_consent
                   (campaign_id, mobile, state, asked_at, ask_attempts, error)
                 VALUES (?, ?, 'ASK_FAILED', NOW(), 0, ?)
                 ON DUPLICATE KEY UPDATE ask_attempts = ask_attempts + 1, error = VALUES(error)`,
                [campaignId, String(mobile), String(error || '').slice(0, 500)]
            );
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] recordConsentAskAttempt failed:', err.message);
        }
    },

    /** Record (or re-arm) an inbound, non-campaign consent ask — campaign_id 0.
     *  Unlike recordConsentAsk, a re-ask on a terminal row (EXPIRED/ASK_FAILED)
     *  flips it back to ASKED with a fresh asked_at so the wait window restarts. */
    async recordInboundConsentAsk({ mobile, userid = null, template = 'whatsapp_consent', consentMessageId = null }) {
        try {
            await db.query(
                `INSERT INTO whatsapp_campaign_consent
                   (campaign_id, mobile, userid, consent_template, consent_message_id, state, asked_at)
                 VALUES (0, ?, ?, ?, ?, 'ASKED', NOW())
                 ON DUPLICATE KEY UPDATE
                   state = 'ASKED', asked_at = NOW(),
                   consent_message_id = VALUES(consent_message_id),
                   ask_attempts = ask_attempts + 1, error = NULL`,
                [String(mobile), userid, template, consentMessageId]
            );
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] recordInboundConsentAsk failed:', err.message);
        }
    },

    /** Flip ASKED → GRANTED when the contact has since opted in. */
    async markConsentGrantedIfAsked(campaignId, mobile) {
        try {
            await db.query(
                `UPDATE whatsapp_campaign_consent
                    SET state = 'GRANTED', granted_at = NOW()
                  WHERE campaign_id = ? AND mobile = ? AND state = 'ASKED'`,
                [campaignId, String(mobile)]
            );
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] markConsentGrantedIfAsked failed:', err.message);
        }
    },

    /** Flip ASKED → DECLINED when the contact opts out while waiting. */
    async markConsentDeclinedIfAsked(campaignId, mobile) {
        try {
            await db.query(
                `UPDATE whatsapp_campaign_consent
                    SET state = 'DECLINED'
                  WHERE campaign_id = ? AND mobile = ? AND state = 'ASKED'`,
                [campaignId, String(mobile)]
            );
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] markConsentDeclinedIfAsked failed:', err.message);
        }
    },

    /** Flip ASKED → EXPIRED when the wait window passed without a reply. */
    async markConsentExpired(id) {
        try {
            await db.query(
                `UPDATE whatsapp_campaign_consent SET state = 'EXPIRED' WHERE id = ? AND state = 'ASKED'`,
                [id]
            );
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] markConsentExpired failed:', err.message);
        }
    },

    /** Per-state counts for the campaign details consent summary. */
    async getCampaignConsentSummary(campaignId) {
        try {
            const [rows] = await db.query(
                `SELECT state, COUNT(*) AS count FROM whatsapp_campaign_consent WHERE campaign_id = ? GROUP BY state`,
                [campaignId]
            );
            const summary = { asked: 0, granted: 0, declined: 0, expired: 0, ask_failed: 0 };
            for (const r of rows) {
                const key = String(r.state).toLowerCase();
                if (key in summary) summary[key] = Number(r.count);
            }
            summary.waiting = summary.asked;
            return summary;
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') console.error('[campaignServices] getCampaignConsentSummary failed:', err.message);
            return { asked: 0, granted: 0, declined: 0, expired: 0, ask_failed: 0, waiting: 0 };
        }
    },

    /**
     * Task #21: Generates audience consent breakdown report for Meta compliance/appeal evidence.
     */
    async getConsentAudienceReport(userid) {
        const pkId = await this.resolveUserPk(userid);
        if (!pkId) {
            return {
                totalContacts: 0,
                eligibleOptedInCount: 0,
                quarantinedUnknownCount: 0,
                optedOutSuppressedCount: 0,
                metaSuppressedCount: 0,
                userOptedOutCount: 0,
                generatedAt: new Date().toISOString()
            };
        }

        const [rows] = await db.query(
            `SELECT 
                COUNT(*) AS totalContacts,
                COALESCE(SUM(CASE WHEN opt_in = 1 THEN 1 ELSE 0 END), 0) AS eligibleOptedInCount,
                COALESCE(SUM(CASE WHEN opt_in IS NULL THEN 1 ELSE 0 END), 0) AS quarantinedUnknownCount,
                COALESCE(SUM(CASE WHEN opt_in = 0 THEN 1 ELSE 0 END), 0) AS optedOutSuppressedCount,
                COALESCE(SUM(CASE WHEN opt_in = 0 AND opt_out_source LIKE 'meta_error%' THEN 1 ELSE 0 END), 0) AS metaSuppressedCount,
                COALESCE(SUM(CASE WHEN opt_in = 0 AND (opt_out_source NOT LIKE 'meta_error%' OR opt_out_source IS NULL) THEN 1 ELSE 0 END), 0) AS userOptedOutCount
             FROM aks_user_contacts
             WHERE fk_user_id = ?`,
            [pkId]
        );

        const r = rows[0] || {};
        return {
            totalContacts: Number(r.totalContacts || 0),
            eligibleOptedInCount: Number(r.eligibleOptedInCount || 0),
            quarantinedUnknownCount: Number(r.quarantinedUnknownCount || 0),
            optedOutSuppressedCount: Number(r.optedOutSuppressedCount || 0),
            metaSuppressedCount: Number(r.metaSuppressedCount || 0),
            userOptedOutCount: Number(r.userOptedOutCount || 0),
            generatedAt: new Date().toISOString()
        };
    },

    /**
     * Task #7: Validate contact phone numbers using libphonenumber-js
     */
    validateContactPhone(contactNumber, countryCode) {
        return validateContactPhone(contactNumber, countryCode);
    },

    /**
     * Task #7: Auto-suppress dead/undeliverable contacts on permanent Meta error codes (e.g. 131026).
     * Sets opt_in = 0 and audit fields without blocking caller.
     */
    async suppressContactByPermanentError(phoneNumberId, recipientId, reason = 'meta_error_131026') {
        if (!recipientId) return 0;
        const cleanDigits = String(recipientId).replace(/\D/g, '');
        const nationalDigits = cleanDigits.slice(-10);

        let pkId = null;
        if (phoneNumberId) {
            try {
                const [credRows] = await db.query(
                    `SELECT fk_user_id FROM aks_whatsapp_credentials WHERE phone_no_id = ? LIMIT 1`,
                    [phoneNumberId]
                );
                if (credRows[0]) {
                    pkId = credRows[0].fk_user_id;
                }
            } catch (_) { }
        }

        // Never suppress by bare phone number — without a resolved tenant the
        // match could hit contacts belonging to other users.
        if (!pkId) return 0;

        const conditions = ['fk_user_id = ?', '(contact_number = ? OR RIGHT(contact_number, 10) = ? OR CONCAT(country_code, contact_number) = ?)'];
        const params = [pkId, cleanDigits, nationalDigits, cleanDigits];

        try {
            const [result] = await db.query(
                `UPDATE aks_user_contacts
                 SET opt_in = 0,
                     opt_out_at = NOW(),
                     opt_out_source = ?
                 WHERE ${conditions.join(' AND ')}`,
                [reason, ...params]
            );
            return result?.affectedRows || 0;
        } catch (err) {
            console.error('[suppressContactByPermanentError] Failed:', err.message);
            return 0;
        }
    },

    /**
     * Edit campaign contact
     * @param {Object} req - Request object with contact details
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Edit contact response
     */
    async editCampaignContact(req, clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_edit_contacts_campaign(?, ?, ?, ?, ?, ?,?)',
            [req.userid, req.contactNumber, req.contactEmail, req.contactName, req.gender, JSON.stringify(req.tags), req.countryCode]
        );
        return rows[0] || [];
    },

    /**
     * Delete campaign contact
     * @param {Object} req - Request object with userid and contactNumber
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Delete contact response
     */
    async deleteCampaignContact(req, clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_delete_contacts_campaign(?, ?)',
            [req.userid, req.contactNumber]
        );
        return rows[0] || [];
    },

    /**
     * Get campaign contacts
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Campaign contacts
     */
    async getCampaignContacts(clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_contacts_campaign(?)',
            [clientId]
        );
        return rows[0] || [];
    },

    /**
     * Get campaign contacts with pagination (V1)
     * @param {string} clientId - Client ID
     * @param {string} pageIndex - Page index
     * @param {string} recordPerPage - Records per page
     * @returns {Promise<Array>} Campaign contacts
     */
    async getCampaignContactsV1(clientId, pageIndex, recordPerPage) {
        const result = await this.getCampaignContactsWithPagination(clientId, pageIndex, recordPerPage);
        return result.data || [];
    },

    async resolveUserPk(userid) {
        if (userid === null || userid === undefined) return null;
        const raw = String(userid).trim();
        if (!raw) return null;

        const isNumeric = /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) && Number(raw) > 0;
        if (isNumeric) {
            const [rows] = await db.query(
                'SELECT pk_user_id FROM aks_user_login WHERE pk_user_id = ? LIMIT 1',
                [Number(raw)]
            );
            return rows[0]?.pk_user_id || null;
        } else {
            const [rows] = await db.query(
                'SELECT pk_user_id FROM aks_user_login WHERE us_code = ? LIMIT 1',
                [raw]
            );
            return rows[0]?.pk_user_id || null;
        }
    },

    async verifyCampaignOwnership(campaignId, requesterUserId) {
        if (!campaignId || !requesterUserId) {
            return { exists: false, authorized: false, ownerUserId: null, resolvedUserId: null };
        }

        const resolvedUserId = await this.resolveUserPk(requesterUserId);
        const [[campaign]] = await db.query(
            'SELECT pk_campaign_id, fk_user_id FROM aks_user_campaign WHERE pk_campaign_id = ? LIMIT 1',
            [Number(campaignId)]
        );

        if (!campaign) {
            return { exists: false, authorized: false, ownerUserId: null, resolvedUserId: resolvedUserId !== null ? Number(resolvedUserId) : null };
        }

        const ownerUserId = Number(campaign.fk_user_id);
        const isOwner = resolvedUserId !== null && Number(resolvedUserId) === ownerUserId;

        return {
            exists: true,
            authorized: isOwner,
            ownerUserId,
            resolvedUserId: resolvedUserId !== null ? Number(resolvedUserId) : null
        };
    },

    async getCampaignContactsWithPagination(userid, pageIndex, recordPerPage, filters = {}) {
        const pkId = await this.resolveUserPk(userid);
        if (!pkId) {
            return { data: [], metadata: { pagination: { totalItems: 0, currentPage: 1, recordPerPage: 0, totalPages: 0 } } };
        }

        let page = Number(pageIndex) > 0 ? Number(pageIndex) : 1;
        let limit = Number(recordPerPage) > 0 ? Number(recordPerPage) : 1000;
        const offset = (page - 1) * limit;

        const [lastCampaignRows] = await db.query(
            'SELECT pk_campaign_id FROM aks_user_campaign WHERE fk_user_id = ? ORDER BY pk_campaign_id DESC LIMIT 1',
            [pkId]
        );
        const lastCampaignId = lastCampaignRows[0]?.pk_campaign_id || null;

        const conditions = ['a.fk_user_id = ?', "CHAR_LENGTH(TRIM(IFNULL(a.contact_name, ''))) >= 2"];
        const params = [pkId];

        if (filters.countryCode) {
            conditions.push('a.country_code = ?');
            params.push(filters.countryCode);
        }

        if (filters.contactNumber) {
            conditions.push('a.contact_number LIKE ?');
            params.push(`%${filters.contactNumber}%`);
        }

        if (filters.hasEmail === true) {
            conditions.push("a.contact_email IS NOT NULL AND a.contact_email != ''");
        } else if (filters.hasEmail === false) {
            conditions.push("(a.contact_email IS NULL OR a.contact_email = '')");
        }

        if (filters.gender) {
            conditions.push('a.gender = ?');
            params.push(filters.gender);
        }

        const isCampaignContext = Boolean(
            filters.context === 'campaign' ||
            filters.isCampaign === true ||
            filters.sortBy === 'engagement' ||
            filters.engagementSort === true ||
            filters.interactionSort ||
            (filters.excludeInactiveDays !== undefined && filters.excludeInactiveDays !== null && filters.excludeInactiveDays !== false)
        );
        const isConsentCampaign = Boolean(filters.isConsentCampaign === true || filters.consentMode === true);

        if (filters.optIn === 0 || filters.optIn === 1) {
            conditions.push('a.opt_in = ?');
            params.push(filters.optIn);
        } else if (filters.optIn === 'unknown') {
            conditions.push('a.opt_in IS NULL');
        } else if (isCampaignContext && !isConsentCampaign && !filters.includePendingConsent) {
            // Task #21: Consent Quarantine - only opted-in contacts (opt_in = 1) for standard marketing campaigns.
            // includePendingConsent lifts this so pending-consent contacts are
            // selectable too (two-phase consent send); the UI disables opt_in=0.
            conditions.push('a.opt_in = 1');
        }

        if (Array.isArray(filters.tags) && filters.tags.length > 0) {
            const tagConds = filters.tags.map(() => 'JSON_CONTAINS(a.tags, JSON_QUOTE(?))');
            conditions.push(`(${tagConds.join(' OR ')})`);
            filters.tags.forEach(tag => params.push(String(tag)));
        }

        if (filters.ageMin !== undefined && filters.ageMin !== null) {
            conditions.push('a.age >= ?');
            params.push(Number(filters.ageMin));
        }

        if (filters.ageMax !== undefined && filters.ageMax !== null) {
            conditions.push('a.age <= ?');
            params.push(Number(filters.ageMax));
        }

        if (Array.isArray(filters.includeCampaignIds) && filters.includeCampaignIds.length > 0) {
            const placeholders = filters.includeCampaignIds.map(() => '?').join(',');
            conditions.push(`EXISTS (
            SELECT 1 FROM whatsapp_campaign_contacts wcc
            WHERE wcc.mobile = CONCAT(a.country_code, a.contact_number)
              AND wcc.campaign_id IN (${placeholders})
        )`);
            params.push(...filters.includeCampaignIds);
        }

        if (Array.isArray(filters.excludeCampaignIds) && filters.excludeCampaignIds.length > 0) {
            const placeholders = filters.excludeCampaignIds.map(() => '?').join(',');
            conditions.push(`NOT EXISTS (
            SELECT 1 FROM whatsapp_campaign_contacts wcc
            WHERE wcc.mobile = CONCAT(a.country_code, a.contact_number)
              AND wcc.campaign_id IN (${placeholders})
        )`);
            params.push(...filters.excludeCampaignIds);
        }

        const whereClause = conditions.join(' AND ');

        const hasAudit = await hasConsentAuditColumns();
        const consentAuditCols = hasAudit
            ? `a.opt_in_source, a.opt_in_source AS optInSource, a.opt_in_at, a.opt_in_at AS optInAt, a.opt_out_source, a.opt_out_source AS optOutSource, a.opt_out_at, a.opt_out_at AS optOutAt,`
            : `NULL AS opt_in_source, NULL AS optInSource, NULL AS opt_in_at, NULL AS optInAt, NULL AS opt_out_source, NULL AS optOutSource, NULL AS opt_out_at, NULL AS optOutAt,`;

        const dataSql = `
        SELECT
            a.pk_contact_id AS id,
            a.contact_number,
            a.country_code,
            a.status,
            a.contact_name,
            a.contact_email,
            a.billing_name,
            a.gender,
            a.tags,
            a.label,
            a.assigned_user,
            a.indate,
            a.update,
            a.last_conversation,
            a.unread_count,
            a.fk_client_id,
            a.age,
            a.city,
            a.state,
            a.language,
            a.income_range,
            a.channel,
            a.domain,
            a.device,
            a.product,
            a.opt_in,
            a.source,
            a.lead_score,
            a.lifecycle_stage,
            a.date_of_birth,
            a.profile_image,
            ${consentAuditCols}
            COALESCE(a.label, '{}') AS label_json,
            COALESCE(CONCAT(b.us_name, '|', b.us_loginid), 'NA') AS assigned_user_name,
            (
                SELECT uc.campaign_name
                FROM aks_user_campaign uc
                WHERE uc.pk_campaign_id = c.campaign_id
                LIMIT 1
            ) AS last_campaign,
            CASE WHEN c.campaign_id = ? THEN 'YES' ELSE 'NO' END AS included_in_previous_campaign
        FROM aks_user_contacts a
        LEFT JOIN aks_user_management b ON b.pk_user_id = a.assigned_user
        LEFT JOIN (
            SELECT w1.*
            FROM whatsapp_campaign_contacts w1
            INNER JOIN (
                SELECT mobile, MAX(id) AS max_id
                FROM whatsapp_campaign_contacts
                GROUP BY mobile
            ) w2 ON w1.mobile = w2.mobile AND w1.id = w2.max_id
        ) c ON c.mobile = CONCAT(a.country_code, a.contact_number)
        WHERE ${whereClause}
        ORDER BY a.update DESC
        LIMIT ? OFFSET ?
    `;

        const countSql = `
        SELECT COUNT(*) AS totalItems
        FROM aks_user_contacts a
        WHERE ${whereClause}
    `;

        const dataParams = [lastCampaignId, ...params, limit, offset];
        const countParams = [...params];

        const [dataRows] = await db.query(dataSql, dataParams);
        const [countRows] = await db.query(countSql, countParams);

        const totalItems = countRows[0]?.totalItems || 0;
        const totalPages = limit > 0 ? Math.ceil(totalItems / limit) : 0;

        return {
            data: dataRows,
            metadata: {
                pagination: {
                    totalItems,
                    currentPage: page,
                    recordPerPage: limit,
                    totalPages
                }
            }
        };
    },
    async getUniqueTags(userid) {
        const pkId = await this.resolveUserPk(userid);
        if (!pkId) {
            return [];
        }

        const [rows] = await db.query(
            `SELECT tags FROM aks_user_contacts
         WHERE fk_user_id = ?
           AND tags IS NOT NULL
           AND tags != ''
           AND tags != '[]'`,
            [pkId]
        );

        const tagSet = new Set();

        for (const row of rows) {
            let parsed = [];
            try {
                parsed = JSON.parse(row.tags);
            } catch (e) {
                continue;
            }
            if (Array.isArray(parsed)) {
                parsed.forEach(tag => {
                    if (tag && typeof tag === 'string') {
                        tagSet.add(tag.trim());
                    }
                });
            }
        }

        return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
    },
    async getCampaignContactsByCampaignId(clientId, campaignId, pageIndex, recordPerPage) {
        const [rows] = await db.query(
            'CALL sp_contact_get_campaigns_contacts(?, ?, ?, ?)',
            [clientId, campaignId, pageIndex, recordPerPage]
        );
        return {
            data: rows[0],
            metadata: {
                pagination: rows[1]?.[0]
            }
        };
    },
    async searchContactInCampaignContacts(clientId, searchText) {
        const pkId = await this.resolveUserPk(clientId);
        if (!pkId) return [];

        const [lastCampaignRows] = await db.query(
            'SELECT pk_campaign_id FROM aks_user_campaign WHERE fk_user_id = ? ORDER BY pk_campaign_id DESC LIMIT 1',
            [pkId]
        );
        const lastCampaignId = lastCampaignRows[0]?.pk_campaign_id || null;

        const trimmed = String(searchText || '').trim();
        const searchPattern = `%${trimmed}%`;

        const hasAudit = await hasConsentAuditColumns();
        const consentAuditCols = hasAudit
            ? `a.opt_in_source, a.opt_in_source AS optInSource, a.opt_in_at, a.opt_in_at AS optInAt, a.opt_out_source, a.opt_out_source AS optOutSource, a.opt_out_at, a.opt_out_at AS optOutAt,`
            : `NULL AS opt_in_source, NULL AS optInSource, NULL AS opt_in_at, NULL AS optInAt, NULL AS opt_out_source, NULL AS optOutSource, NULL AS opt_out_at, NULL AS optOutAt,`;

        const sql = `
            SELECT
                a.pk_contact_id AS id,
                a.contact_number,
                a.country_code,
                a.status,
                a.contact_name,
                a.contact_email,
                a.billing_name,
                a.gender,
                a.tags,
                a.label,
                a.assigned_user,
                a.indate,
                a.update,
                a.last_conversation,
                a.unread_count,
                a.fk_client_id,
                a.age,
                a.city,
                a.state,
                a.language,
                a.income_range,
                a.channel,
                a.domain,
                a.device,
                a.product,
                a.opt_in,
                a.source,
                a.lead_score,
                a.lifecycle_stage,
                a.date_of_birth,
                a.profile_image,
                ${consentAuditCols}
                COALESCE(a.label, '{}') AS label_json,
                COALESCE(CONCAT(b.us_name, '|', b.us_loginid), 'NA') AS assigned_user_name,
                (
                    SELECT uc.campaign_name
                    FROM aks_user_campaign uc
                    WHERE uc.pk_campaign_id = c.campaign_id
                    LIMIT 1
                ) AS last_campaign,
                CASE WHEN c.campaign_id = ? THEN 'YES' ELSE 'NO' END AS included_in_previous_campaign
            FROM aks_user_contacts a
            LEFT JOIN aks_user_management b ON b.pk_user_id = a.assigned_user
            LEFT JOIN (
                SELECT w1.*
                FROM whatsapp_campaign_contacts w1
                INNER JOIN (
                    SELECT mobile, MAX(id) AS max_id
                    FROM whatsapp_campaign_contacts
                    GROUP BY mobile
                ) w2 ON w1.mobile = w2.mobile AND w1.id = w2.max_id
            ) c ON c.mobile = CONCAT(a.country_code, a.contact_number)
            WHERE a.fk_user_id = ?
              AND CHAR_LENGTH(TRIM(IFNULL(a.contact_name, ''))) >= 2
              AND (
                    ? = ''
                    OR a.contact_name LIKE ?
                    OR a.contact_number LIKE ?
                    OR a.contact_email LIKE ?
              )
            ORDER BY a.update DESC
        `;

        const [rows] = await db.query(sql, [
            lastCampaignId,
            pkId,
            trimmed,
            searchPattern,
            searchPattern,
            searchPattern
        ]);
        return rows || [];
    },

    /**
    * Add campaign
    * @param {Object} req - Campaign request object
    * @returns {Promise<Array>} Add campaign response
    */
    async addContactToExcludeList(userid, contactId, contactNumber, countryCode, contactName) {
        const [rows] = await db.query(
            'CALL sp_contact_add_exclude_contact_v1(?, ?, ?, ?, ?)',
            [userid, contactId, contactNumber, countryCode, contactName]
        );
        return rows[0] || [];
    },

    /**
* Delete Exclude List Contact
* @param {Object} req - Campaign request object
* @returns {Promise<Array>} Add campaign response
*/
    async deleteContactFromExcludeList(userid, contactId) {
        const [rows] = await db.query(
            'CALL sp_contact_delete_exclude_contact_v1(?, ?)',
            [userid, contactId]
        );
        return rows[0] || [];
    },

    /**
   * Add campaign
   * @param {Object} req - Campaign request object
   * @returns {Promise<Array>} Add campaign response
   */
    async getContactToExcludeList(userid, pageIndex, recordPerPage) {
        const [rows] = await db.query(
            'CALL sp_contact_get_exclude_contact_v1(?, ?, ?)',
            [userid, pageIndex, recordPerPage]
        );
        return {
            data: rows[0],
            metadata: {
                pagination: rows[1]?.[0]
            }
        };
    },

    /**
 * Add campaign
 * @param {Object} req - Campaign request object
 * @returns {Promise<Array>} Add campaign response
 */
    async addContactToIncludeList(userid, contactId, contactNumber, countryCode, contactName) {
        const [rows] = await db.query(
            'CALL sp_contact_add_include_contact_v1(?, ?, ?, ?, ?)',
            [userid, contactId, contactNumber, countryCode, contactName]
        );
        return rows[0] || [];
    },

    /**
* Delete Exclude List Contact
* @param {Object} req - Campaign request object
* @returns {Promise<Array>} Add campaign response
*/
    async deleteContactFromIncludeList(userid, contactId) {
        const [rows] = await db.query(
            'CALL sp_contact_delete_include_contact_v1(?, ?)',
            [userid, contactId]
        );
        return rows[0] || [];
    },

    /**
   * Add campaign
   * @param {Object} req - Campaign request object
   * @returns {Promise<Array>} Add campaign response
   */
    async getContactToIncludeList(userid, pageIndex, recordPerPage) {
        const [rows] = await db.query(
            'CALL sp_contact_get_include_contact_v1(?, ?, ?)',
            [userid, pageIndex, recordPerPage]
        );
        return {
            data: rows[0],
            metadata: {
                pagination: rows[1]?.[0]
            }
        };
    },

    // services/CampaignServices.js

    async getCampaignAnalyticsNew(userId, fromDate, toDate, templateId, channel, reportType) {
        const [rows] = await db.query(
            'CALL get_campaign_analytics_v1(?, ?, ?, ?, ?, ?)',
            [userId ?? null, fromDate ?? null, toDate ?? null, templateId ?? null, channel ?? null, reportType]
        );

        const resultRows = rows[0] ?? [];

        // SUMMARY → same shape as getCampaignFunnelAnalytics
        if (reportType === 'SUMMARY') {
            const row = resultRows[0] ?? null;
            if (!row) {
                return { data: buildFunnelAnalyticsPayload({}), metadata: null };
            }

            return {
                data: buildFunnelAnalyticsPayload({
                    uploaded: row.total_uploaded,
                    duplicate: row.total_duplicate,
                    submitted: row.total_submitted,
                    accepted: row.total_accepted,
                    sent: row.total_sent,
                    delivered: row.total_delivered,
                    read: row.total_read,
                    failed: row.total_failed,
                    responded: row.total_responded
                }, {
                    totalCampaigns: Number(row.total_campaigns || 0),
                    totalUsers: Number(row.total_users || 0),
                    totalEstimatedCost: Number(row.total_estimated_cost || 0),
                    avgCampaignSize: Number(row.avg_campaign_size || 0),
                    maxCampaignSize: Number(row.max_campaign_size || 0),
                    earliestCampaign: row.earliest_campaign || null,
                    latestCampaign: row.latest_campaign || null
                }),
                metadata: null
            };
        }

        // CAMPAIGN_LIST / FUNNEL → each row gets funnel structure
        if (reportType === 'CAMPAIGN_LIST' || reportType === 'FUNNEL') {
            const data = (Array.isArray(resultRows) ? resultRows : []).map((row) =>
                buildFunnelAnalyticsPayload({
                    uploaded: row.uploaded,
                    duplicate: row.duplicate,
                    submitted: row.submitted ?? row.stage1_submitted,
                    accepted: row.accepted ?? row.stage2_accepted,
                    sent: row.sent ?? row.stage3_sent,
                    delivered: row.delivered ?? row.stage4_delivered,
                    read: row.read ?? row.stage5_read,
                    failed: row.failed,
                    responded: row.responded ?? row.stage6_responded
                }, {
                    campaignId: row.campaign_id ?? row.pk_campaign_id ?? null,
                    campaignName: row.campaign_name ?? null,
                    campaignAlias: row.campaign_alias ?? null,
                    userId: row.user_id ?? row.fk_user_id ?? null,
                    channel: row.channel ?? null,
                    templateId: row.template_id ?? null,
                    templateCategory: row.template_category ?? null,
                    campaignStart: row.campaign_start ?? null,
                    campaignEnd: row.campaign_end ?? null,
                    estimatedCost: row.estimated_cost ?? null,
                    healthStatus: row.health_status ?? null,
                    dropSubmitToAccept: row.drop_submit_to_accept ?? null,
                    overallFunnelPct: row.overall_funnel_pct ?? null
                })
            );

            return { data, metadata: null };
        }

        // DAILY_TREND / TEMPLATE_PERF / USER_PERF → enrich each aggregate row
        if (['DAILY_TREND', 'TEMPLATE_PERF', 'USER_PERF'].includes(reportType)) {
            const data = (Array.isArray(resultRows) ? resultRows : []).map((row) => {
                const funnel = buildFunnelAnalyticsPayload({
                    uploaded: row.total_uploaded ?? row.uploaded,
                    duplicate: row.total_duplicate ?? row.duplicate,
                    submitted: row.total_submitted ?? row.submitted,
                    accepted: row.total_accepted ?? row.accepted,
                    sent: row.total_sent ?? row.sent,
                    delivered: row.total_delivered ?? row.delivered,
                    read: row.total_read ?? row.read,
                    failed: row.total_failed ?? row.failed,
                    responded: row.total_responded ?? row.responded
                });

                return {
                    ...funnel,
                    meta: {
                        campaignDate: row.campaign_date ?? null,
                        campaignsRun: row.campaigns_run ?? row.campaigns_used ?? row.total_campaigns ?? null,
                        templateId: row.template_id ?? null,
                        templateCategory: row.template_category ?? null,
                        userId: row.user_id ?? null,
                        dailyCost: row.daily_cost ?? row.total_cost ?? null,
                        costPerDelivered: row.cost_per_delivered ?? null
                    }
                };
            });

            return { data, metadata: null };
        }

        return {
            data: resultRows,
            metadata: null
        };
    },

    /**
     * Return live funnel analytics for one campaign.
     * Counts come directly from sticky per-message flags so this endpoint does
     * not depend on the periodic analytics rollup being up to date.
     */
    async getCampaignFunnelAnalytics(campaignId, requesterUserId = null) {
        const [[campaign]] = await db.query(
            `SELECT
                pk_campaign_id AS campaignId,
                fk_user_id AS userId,
                campaign_name AS campaignName,
                channel,
                status
             FROM aks_user_campaign
             WHERE pk_campaign_id = ?
             LIMIT 1`,
            [campaignId]
        );

        if (!campaign) {
            return null;
        }

        if (requesterUserId !== null && requesterUserId !== undefined && String(requesterUserId).trim() !== '') {
            const resolvedPkId = await this.resolveUserPk(requesterUserId);
            if (!resolvedPkId || Number(campaign.userId) !== Number(resolvedPkId)) {
                return { forbidden: true, campaignId: Number(campaignId) };
            }
        }

        const [[audience]] = await db.query(
            `SELECT
                IFNULL(uploaded, 0) AS uploaded,
                IFNULL(duplicate, 0) AS duplicate
             FROM aks_campaign_analytics
             WHERE fk_campaign_id = ?
             ORDER BY pk_analytics_id DESC
             LIMIT 1`,
            [campaignId]
        );

        const [[counts]] = await db.query(
            `SELECT
                COUNT(*) AS logCount,
                COUNT(DISTINCT CASE
                    WHEN contact IS NOT NULL
                     AND TRIM(contact) <> ''
                     AND TRIM(contact) <> '0'
                     AND LOWER(TRIM(contact)) NOT IN ('campaign', 'null', 'undefined')
                     AND (
                         LOWER(IFNULL(status, '')) NOT IN ('submitted', 'skipped', 'pending', 'queued')
                         OR IFNULL(accepted, 0) > 0
                         OR IFNULL(sent, 0) > 0
                         OR IFNULL(delivered, 0) > 0
                         OR IFNULL(\`read\`, 0) > 0
                         OR IFNULL(failed, 0) > 0
                         OR (message_id IS NOT NULL AND TRIM(message_id) <> '')
                     )
                    THEN TRIM(contact)
                    ELSE NULL
                END) AS dispatchedMobiles,
                IFNULL(SUM(IFNULL(accepted, 0)), 0) AS accepted,
                IFNULL(SUM(IFNULL(sent, 0)), 0) AS sent,
                IFNULL(SUM(IFNULL(delivered, 0)), 0) AS delivered,
                IFNULL(SUM(IFNULL(\`read\`, 0)), 0) AS \`read\`,
                IFNULL(SUM(IFNULL(failed, 0)), 0) AS failed,
                IFNULL(SUM(IFNULL(responded, 0)), 0) AS responded
             FROM aks_whatsapp_logs
             WHERE campaign_id = ?
               AND (template_name IS NULL OR template_name <> ?)`,
            [campaignId, CAMPAIGN_CONSENT_TEMPLATE]
        );

        const uploaded = Number(audience?.uploaded || 0);
        const duplicate = Number(audience?.duplicate || 0);
        const targeted = Math.max(uploaded - duplicate, 0);
        const dispatchedMobiles = Number(counts?.dispatchedMobiles || 0);
        const submitted = dispatchedMobiles;

        return buildFunnelAnalyticsPayload({
            uploaded,
            duplicate,
            targeted,
            submitted,
            accepted: counts?.accepted,
            sent: counts?.sent,
            delivered: counts?.delivered,
            read: counts?.read,
            failed: counts?.failed,
            responded: counts?.responded
        }, campaign);
    },

    /**
     * Cross-channel overview for one merchant and inclusive date range.
     * Returns WhatsApp, SMS and Email in the same funnel response structure.
     */
    async getChannelAnalyticsOverview(userid, fromDate, toDate, timezone = 'Asia/Kolkata') {
        const [[user]] = await db.query(
            `SELECT pk_user_id, us_code
               FROM aks_user_login
              WHERE us_code = ? OR pk_user_id = ?
              LIMIT 1`,
            [userid, userid]
        );
        if (!user) return null;

        const userId = Number(user.pk_user_id);
        const { timezone: resolvedTimezone, offset: tzOffset } = resolveTenantTimezone(timezone);
        const dateParams = [userId, tzOffset, fromDate, toDate];

        const [[whatsappRow]] = await db.query(
            `SELECT
                COUNT(DISTINCT c.pk_campaign_id) AS total_campaigns,
                IFNULL(SUM(GREATEST(IFNULL(a.uploaded, 0) - IFNULL(a.duplicate, 0), 0)), 0) AS targeted,
                IFNULL(SUM(IFNULL(wl.dispatched_mobiles, 0)), 0) AS submitted,
                IFNULL(SUM(CASE WHEN wl.log_count > 0 THEN IFNULL(wl.accepted, 0) ELSE IFNULL(a.accepted, 0) END), 0) AS accepted,
                IFNULL(SUM(CASE WHEN wl.log_count > 0 THEN IFNULL(wl.sent, 0) ELSE IFNULL(a.sent, 0) END), 0) AS sent,
                IFNULL(SUM(CASE WHEN wl.log_count > 0 THEN IFNULL(wl.delivered, 0) + CASE WHEN IFNULL(wl.\`read\`, 0) > IFNULL(wl.delivered, 0) THEN IFNULL(wl.\`read\`, 0) - IFNULL(wl.delivered, 0) ELSE 0 END ELSE GREATEST(IFNULL(a.delivered, 0), IFNULL(a.\`read\`, 0)) END), 0) AS delivered,
                IFNULL(SUM(CASE WHEN wl.log_count > 0 THEN IFNULL(wl.\`read\`, 0) ELSE IFNULL(a.\`read\`, 0) END), 0) AS \`read\`,
                IFNULL(SUM(CASE WHEN wl.log_count > 0 THEN IFNULL(wl.failed, 0) ELSE IFNULL(a.failed, 0) END), 0) AS failed,
                IFNULL(SUM(CASE WHEN wl.log_count > 0 THEN IFNULL(wl.responded, 0) ELSE IFNULL(a.responded, 0) END), 0) AS responded,
                IFNULL(SUM(a.uploaded), 0) AS uploaded,
                IFNULL(SUM(a.duplicate), 0) AS duplicate
             FROM aks_user_campaign c
             LEFT JOIN (
                 SELECT analytics.*
                 FROM aks_campaign_analytics analytics
                 INNER JOIN (
                     SELECT fk_campaign_id, MAX(pk_analytics_id) AS latest_id
                     FROM aks_campaign_analytics
                     GROUP BY fk_campaign_id
                 ) latest ON latest.latest_id = analytics.pk_analytics_id
             ) a ON a.fk_campaign_id = c.pk_campaign_id
             LEFT JOIN (
                 SELECT campaign_id,
                        COUNT(*) AS log_count,
                        MAX(COALESCE(\`update\`, indate)) AS max_event_at,
                        COUNT(DISTINCT CASE
                            WHEN contact IS NOT NULL
                             AND TRIM(contact) <> ''
                             AND TRIM(contact) <> '0'
                             AND LOWER(TRIM(contact)) NOT IN ('campaign', 'null', 'undefined')
                             AND (
                                 LOWER(IFNULL(status, '')) NOT IN ('submitted', 'skipped', 'pending', 'queued')
                                 OR IFNULL(accepted, 0) > 0
                                 OR IFNULL(sent, 0) > 0
                                 OR IFNULL(delivered, 0) > 0
                                 OR IFNULL(\`read\`, 0) > 0
                                 OR IFNULL(failed, 0) > 0
                                 OR (message_id IS NOT NULL AND TRIM(message_id) <> '')
                             )
                            THEN TRIM(contact)
                            ELSE NULL
                        END) AS dispatched_mobiles,
                        IFNULL(SUM(IFNULL(accepted, 0)), 0) AS accepted,
                        IFNULL(SUM(IFNULL(sent, 0)), 0) AS sent,
                        IFNULL(SUM(IFNULL(delivered, 0)), 0) AS delivered,
                        IFNULL(SUM(IFNULL(\`read\`, 0)), 0) AS \`read\`,
                        IFNULL(SUM(IFNULL(failed, 0)), 0) AS failed,
                        IFNULL(SUM(IFNULL(responded, 0)), 0) AS responded
                   FROM aks_whatsapp_logs
                  WHERE campaign_id REGEXP '^[0-9]+$'
                    AND (template_name IS NULL OR template_name <> ?)
                  GROUP BY campaign_id
             ) wl ON wl.campaign_id = c.pk_campaign_id
             WHERE c.fk_user_id = ?
               AND DATE(COALESCE(CONVERT_TZ(COALESCE(wl.max_event_at, a.created_on, c.campaign_start, c.indate), @@session.time_zone, ?), COALESCE(wl.max_event_at, a.created_on, c.campaign_start, c.indate)))
                   BETWEEN DATE(?) AND DATE(?)`,
            [CAMPAIGN_CONSENT_TEMPLATE, ...dateParams]
        );

        const [[smsRow]] = await db.query(
            `SELECT
                COUNT(*) AS total_campaigns,
                IFNULL(SUM(total_recipients), 0) AS submitted,
                IFNULL(SUM(sent_count), 0) AS sent,
                IFNULL(SUM(failed_count), 0) AS failed
             FROM sms_campaign
             WHERE userid = ?
               AND DATE(COALESCE(CONVERT_TZ(created_at, @@session.time_zone, ?), created_at)) BETWEEN DATE(?) AND DATE(?)`,
            dateParams
        );

        let emailRow;
        try {
            const [rows] = await db.query(
                `SELECT
                    COUNT(*) AS total_campaigns,
                    IFNULL(SUM(total_recipients), 0) AS submitted,
                    IFNULL(SUM(sent_count), 0) AS sent,
                    IFNULL(SUM(failed_count), 0) AS failed,
                    IFNULL(SUM(opened_count), 0) AS \`read\`,
                    IFNULL(SUM(clicked_count), 0) AS clicked
                 FROM email_campaigns
                 WHERE userid = ?
                   AND DATE(COALESCE(CONVERT_TZ(created_at, @@session.time_zone, ?), created_at)) BETWEEN DATE(?) AND DATE(?)`,
                dateParams
            );
            emailRow = rows[0];
        } catch (error) {
            // Tracking columns are added by migration 012; zero-fill if absent.
            const [rows] = await db.query(
                `SELECT
                    COUNT(*) AS total_campaigns,
                    IFNULL(SUM(total_recipients), 0) AS submitted,
                    IFNULL(SUM(sent_count), 0) AS sent,
                    IFNULL(SUM(failed_count), 0) AS failed,
                    0 AS \`read\`,
                    0 AS clicked
                 FROM email_campaigns
                 WHERE userid = ?
                   AND DATE(COALESCE(CONVERT_TZ(created_at, @@session.time_zone, ?), created_at)) BETWEEN DATE(?) AND DATE(?)`,
                dateParams
            );
            emailRow = rows[0];
        }

        const whatsappTargeted = Number(whatsappRow?.targeted || 0);
        const whatsappSubmitted = Number(whatsappRow?.submitted || 0);
        const whatsappAccepted = Number(whatsappRow?.accepted || 0);
        const whatsappSent = Number(whatsappRow?.sent || 0);
        const whatsappFailed = Number(whatsappRow?.failed || 0);
        const smsSubmitted = Number(smsRow?.submitted || 0);
        const smsSent = Number(smsRow?.sent || 0);
        const smsFailed = Number(smsRow?.failed || 0);
        const emailSubmitted = Number(emailRow?.submitted || 0);
        const emailSent = Number(emailRow?.sent || 0);
        const emailFailed = Number(emailRow?.failed || 0);

        const whatsapp = addChannelDetails(
            buildFunnelAnalyticsPayload({
                uploaded: whatsappRow?.uploaded,
                duplicate: whatsappRow?.duplicate,
                targeted: whatsappTargeted,
                submitted: whatsappSubmitted,
                accepted: whatsappAccepted,
                sent: whatsappSent,
                delivered: whatsappRow?.delivered,
                read: whatsappRow?.read,
                failed: whatsappFailed,
                responded: whatsappRow?.responded
            }),
            {
                channel: 'WhatsApp',
                totalCampaigns: whatsappRow?.total_campaigns,
                pending: Math.max(whatsappSubmitted - whatsappAccepted, 0),
                availability: {
                    accepted: true,
                    sent: true,
                    delivered: true,
                    read: true,
                    failed: true,
                    responded: true,
                    clicked: false
                }
            }
        );

        const sms = addChannelDetails(
            buildFunnelAnalyticsPayload({
                uploaded: smsSubmitted,
                duplicate: 0,
                targeted: smsSubmitted,
                submitted: smsSubmitted,
                accepted: smsSent,
                sent: smsSent,
                delivered: 0,
                read: 0,
                failed: smsFailed,
                responded: 0
            }),
            {
                channel: 'SMS',
                totalCampaigns: smsRow?.total_campaigns,
                pending: Math.max(smsSubmitted - smsSent - smsFailed, 0),
                availability: {
                    accepted: true,
                    sent: true,
                    delivered: false,
                    read: false,
                    failed: true,
                    responded: false,
                    clicked: false
                }
            }
        );

        const emailRead = Number(emailRow?.read || 0);
        const emailClicked = Number(emailRow?.clicked || 0);
        const email = addChannelDetails(
            buildFunnelAnalyticsPayload({
                uploaded: emailSubmitted,
                duplicate: 0,
                targeted: emailSubmitted,
                submitted: emailSubmitted,
                accepted: emailSent,
                sent: emailSent,
                delivered: 0,
                read: emailRead,
                failed: emailFailed,
                responded: 0
            }),
            {
                channel: 'Email',
                totalCampaigns: emailRow?.total_campaigns,
                pending: Math.max(emailSubmitted - emailSent - emailFailed, 0),
                clicked: emailClicked,
                availability: {
                    accepted: true,
                    sent: true,
                    delivered: false,
                    read: true,
                    failed: true,
                    responded: false,
                    clicked: true
                }
            }
        );

        // Email has no delivery event; opens are measured against SMTP accepted.
        email.calculated.notRead = Math.max(emailSent - emailRead, 0);
        email.percentages.readOfSent = percentage(emailRead, emailSent);

        const overallTargeted = whatsappTargeted + smsSubmitted + emailSubmitted;
        const overallSubmitted = whatsappSubmitted + smsSubmitted + emailSubmitted;
        const overallAccepted = whatsappAccepted + smsSent + emailSent;
        const overallSent = whatsappSent + smsSent + emailSent;
        const overallFailed = whatsappFailed + smsFailed + emailFailed;

        return {
            asOf: new Date().toISOString(),
            timezone: resolvedTimezone,
            user: {
                userId,
                userid: user.us_code
            },
            period: {
                fromDate,
                toDate
            },
            overall: {
                totalCampaigns:
                    Number(whatsappRow?.total_campaigns || 0) +
                    Number(smsRow?.total_campaigns || 0) +
                    Number(emailRow?.total_campaigns || 0),
                counts: {
                    targeted: overallTargeted,
                    submitted: overallSubmitted,
                    accepted: overallAccepted,
                    sent: overallSent,
                    failed: overallFailed
                },
                percentages: {
                    acceptedOfSubmitted: percentage(overallAccepted, overallSubmitted),
                    sentOfSubmitted: percentage(overallSent, overallSubmitted),
                    failedOfSubmitted: percentage(overallFailed, overallSubmitted)
                }
            },
            channels: {
                whatsapp,
                sms,
                email
            }
        };
    },

    /**
     * Add campaign
     * @param {Object} req - Campaign request object
     * @returns {Promise<Array>} Add campaign response
     */
    async addCampaign(req) {
        const memberCount = req.members.length;
        const [rows] = await db.query(
            'CALL sp_anlook_add_campaign(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [req.userid, req.campaignName, req.startTime, req.endTime, req.interval, req.channel,
            JSON.stringify(req.members), req.template, JSON.stringify(req.headerParams),
            JSON.stringify(req.bodyParams), req.language_code, req.templateMetaId, req.purpose,
            req.instant, req.template_category, memberCount]
        );
        return rows[0] || [];
    },

    /**
     * Create campaign V2
     * @returns {Promise<Array>} Create campaign response
     */
    async createCampaignV2(userid, campaignName, startTime, endTime, interval, channel, members, template, headerParams, bodyParams, language_code, templateMetaId, purpose, instant, template_category, excelUrl) {
        const memberCount = members.length;
        const [rows] = await db.query(
            'CALL sp_anlook_add_campaign(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)',
            [userid, campaignName, startTime, endTime, interval, channel, JSON.stringify(members),
                template, headerParams, bodyParams, language_code, templateMetaId, purpose, instant,
                template_category, memberCount, excelUrl]
        );
        return rows[0] || [];
    },

    /**
     * Create campaign V22 (with excel URL and media)
     */
    async createCampaignV22(userid, campaignName, startTime, endTime, interval, channel, members, template, headerParams, bodyParams, language_code, templateMetaId, purpose, instant, template_category, excelUrl, media, templateFormat) {
        const memberCount = 0;
        const [rows] = await db.query(
            'CALL sp_anlook_create_campaign_v2(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, campaignName, startTime, endTime, interval, channel, JSON.stringify(members),
                template, headerParams, bodyParams, language_code, templateMetaId, purpose, instant,
                template_category, memberCount, excelUrl, media, templateFormat]
        );
        return rows[0] || [];
    },

    /**
     * Get campaign analytics V1
     */
    async getCampaignAnalyticsV1(userid, campaignId) {
        const [rows] = await db.query(
            'CALL sp_anlook_create_campaign_v2(?, ?)',
            [userid, campaignId]
        );
        return rows[0] || [];
    },

    /**
     * Edit campaign
     * @param {Object} req - Edit campaign request
     * @returns {Promise<Array>} Edit campaign response
     */
    async editCampaign(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_edit_campaign(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [req.campaignId, req.userid, req.campaignName, req.startTime, req.endTime, req.interval,
            req.channel, JSON.stringify(req.members), req.template, req.status,
            JSON.stringify(req.headerParams), JSON.stringify(req.bodyParams)]
        );
        return rows[0] || [];
    },

    /**
     * Delete campaign
     * @param {Object} req - Delete campaign request
     * @returns {Promise<Array>} Delete campaign response
     */
    async deleteCampaign(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_delete_campaign(?, ?)',
            [req.campaignId, req.userid]
        );
        return rows[0] || [];
    },

    /**
     * Change campaign status
     * @param {Object} req - Change status request
     * @returns {Promise<Array>} Status change response
     */
    async changeCampaignStatus(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_change_campaign_status(?, ?, ?, ?)',
            [req.userid, req.secret, req.campaignId, req.status]
        );
        return rows[0] || [];
    },

    /**
     * Update active campaign
     * @param {string} campaignId - Campaign ID
     * @param {string} status - New status
     * @returns {Promise<Array>} Update response
     */
    async updateActiveCampaign(campaignId, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_active_campaign(?, ?)',
            [campaignId, status]
        );
        return rows[0] || [];
    },

    /**
     * Insert WhatsApp logs
     */
    async insertWhatsappLogs(userid, contact, messageStatus, messageId, product, category) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_whatsapp_logs(?, ?, ?, ?, ?, ?)',
            [userid, contact, messageStatus, messageId, product, category]
        );
        return rows[0] || [];
    },

    /**
     * Get campaigns by userid and campaign name
     */
    async getCampaigns(userid, campaignName) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign(?, ?)',
            [userid, campaignName]
        );
        return rows[0] || [];
    },

    /**
     * Get campaigns V1
     */
    async getCampaignsV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get active campaigns
     */
    async getActiveCampaigns() {
        const [rows] = await db.query('CALL sp_anlook_get_active_campaign()');
        return rows[0] || [];
    },

    /**
     * Get active campaigns V1
     */
    async getActiveCampaignsV1() {
        const [rows] = await db.query('CALL sp_anlook_get_active_campaign_v1()');
        return rows[0] || [];
    },

    /**
     * Get whitelisted audience
     */
    async getWhiteListedAudience(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_whitelisted_audience(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
 * Get whitelisted audience
 */
    async insertWhatsappCampaignContacts(userid, campaign_id, mobile, name, variables) {
        const [rows] = await db.query(
            'CALL sp_whatsapp_campaign_insert_contacts(?,?,?,?,?)',
            [campaign_id, userid, mobile, name, variables]
        );
        return rows[0] || [];
    },

    async getWhatsappCampaignContacts(campaignId, userid, limit = 100, offset = 0) {
        const [rows] = await db.query(
            'CALL sp_whatsapp_campaign_contacts_get(?, ?, ?, ?)',
            [campaignId, userid, limit, offset]
        );

        const contactRows = Array.isArray(rows?.[0]) ? rows[0] : (Array.isArray(rows) ? rows : []);
        if (!contactRows || contactRows.length === 0) return [];

        const STATUS_PRIORITY = {
            READ: 100,
            DELIVERED: 90,
            SENT: 80,
            SKIPPED: 70,
            FAILED: 60,
            PROCESSING: 50,
            QUEUED: 40,
            RETRYING: 30,
            EXPIRED: 20,
            PENDING: 10
        };

        const dedupeMap = new Map();

        for (const row of contactRows) {
            if (!row) continue;
            const cid = String(row.campaign_id ?? campaignId ?? '');
            const rawMob = String(row.mobile ?? '');
            let normMob = rawMob.replace(/\D/g, '') || rawMob.trim();
            if (normMob.length === 10) {
                normMob = '91' + normMob;
            } else if (normMob.length === 11 && normMob.startsWith('0')) {
                normMob = '91' + normMob.slice(1);
            }
            const key = `${cid}:${normMob}`;

            if (!dedupeMap.has(key)) {
                dedupeMap.set(key, row);
                continue;
            }

            const existing = dedupeMap.get(key);
            const pExisting = STATUS_PRIORITY[String(existing.status || '').trim().toUpperCase()] || 0;
            const pCurrent = STATUS_PRIORITY[String(row.status || '').trim().toUpperCase()] || 0;

            if (pCurrent > pExisting) {
                dedupeMap.set(key, row);
            } else if (pCurrent === pExisting) {
                const timeExisting = existing.updated_at ? new Date(existing.updated_at).getTime() : 0;
                const timeCurrent = row.updated_at ? new Date(row.updated_at).getTime() : 0;

                if (!Number.isNaN(timeCurrent) && !Number.isNaN(timeExisting) && timeCurrent > timeExisting) {
                    dedupeMap.set(key, row);
                } else if (timeCurrent === timeExisting || Number.isNaN(timeCurrent) || Number.isNaN(timeExisting)) {
                    const idExisting = Number(existing.id) || 0;
                    const idCurrent = Number(row.id) || 0;
                    if (idCurrent > idExisting) {
                        dedupeMap.set(key, row);
                    }
                }
            }
        }

        return Array.from(dedupeMap.values());
    },

    async updateWhatsappCampaignContactStatus(recipientId, campaignId, status, errorMessage) {
        await db.query(
            'CALL sp_whatsapp_campaign_contact_update(?, ?, ?, ?)',
            [recipientId, campaignId, status, errorMessage || null]
        );
    },

    /**
     * Add whitelisted audience
     */
    async addWhiteListedAudience(userid, mobile, name) {
        const [rows] = await db.query(
            'CALL sp_anlook_add_whitelisted_audience_v1(?, ?, ?)',
            [userid, mobile, name]
        );
        return rows[0] || [];
    },

    /**
     * Get pricing plans
     */
    async getPricingPlans(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign(?, ?)',
            [req.userid, req.campaignName]
        );
        return rows[0] || [];
    },

    /**
     * Get campaign analytics
     */
    async getCampaignAnalytics(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign(?, ?)',
            [req.userid, req.campaignName]
        );
        return rows[0] || [];
    },

    /**
     * Get campaign templates
     */
    async getCampaignTemplates(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign_templates_for_analytics(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get campaign analytics with interval
     */
    async getCampaignAnalyticsWithInterval(userid, campaignId, interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign_analytics(?, ?, ?)',
            [userid, campaignId, interval]
        );
        return rows[0] || [];
    },

    /**
     * Calculate campaign analytics
     */
    async calculateCampaignAnalytics(campaignId) {
        // Always use flag-based v1 calc (old exclusive SP now delegates to v1 in DB).
        const [rows] = await db.query(
            'CALL sp_anlook_calculate_campaign_analytics_v1(?)',
            [campaignId]
        );
        return rows[0] || [];
    },

    /**
     * Insert campaign analytics V1
     */
    async insertCampaignAnalyticsV1(campaignId, userid, uploaded, duplicate) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_campaign_analytics_v1(?, ?, ?, ?)',
            [campaignId, userid, uploaded, duplicate]
        );
        return rows[0] || [];
    },

    /**
     * Get campaign analytics V11
     */
    async getCampaignAnalyticsV11(userid, interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign_analytics_v1(?, ?)',
            [userid, interval]
        );
        return rows[0] || [];
    },

    /**
     * Get today's campaigns V1
     */
    async getTodaysCampaignsV1(interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_todays_campaign(?)',
            [interval]
        );
        return rows[0] || [];
    }
};

module.exports = CampaignServices;
