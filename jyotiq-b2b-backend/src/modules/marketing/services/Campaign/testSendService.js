/**
 * testSendService.js
 * Handles Task #47 (Detailed Test Send Result & Tracking)
 * and Meta Error Code / Template Rejection Reason Classifications (Tasks #40 & #32).
 */

const db = require('../../config/db');

const META_ERROR_MAP = {
    '133010': {
        title: 'Account Not Registered',
        readable: 'Your WhatsApp Business Account or sender phone number is not registered on WhatsApp Cloud API.',
        category: 'SENDER_NOT_REGISTERED',
        permanent: true,
        suggestedFix: 'Your account is not registered. Please register the phone number in Meta Business Manager or use an active registered WhatsApp Business number.'
    },
    '131026': {
        title: 'Undeliverable / Dead Number',
        readable: 'The recipient phone number is not registered on WhatsApp or has blocked incoming business messages.',
        category: 'RECIPIENT_INVALID',
        permanent: true,
        suggestedFix: 'Verify the recipient mobile number and ensure country code is included.'
    },
    '131047': {
        title: 'Customer Service Window Expired',
        readable: 'The 24-hour service window has expired. You cannot send freeform text; use an approved utility or marketing template to re-engage this contact.',
        category: 'WINDOW_EXPIRED',
        permanent: false,
        suggestedFix: 'Send an approved WhatsApp template to start a new 24-hour conversation.'
    },
    '131049': {
        title: 'Recipient Message Cap Reached',
        readable: 'Meta has frequency-capped this recipient to protect user experience. Additional marketing messages cannot be delivered right now.',
        category: 'ENGAGEMENT_CAP',
        permanent: false,
        suggestedFix: 'Wait a few hours before attempting to message this contact again.'
    },
    '131056': {
        title: 'Pairing Rate Limit Exceeded',
        readable: 'Too many messages were sent between this business number and the recipient in a short period.',
        category: 'PAIR_RATE_LIMIT',
        permanent: false,
        suggestedFix: 'Pace your outbound messages or retry in 15 minutes.'
    },
    '132000': {
        title: 'Template Parameter Count Mismatch',
        readable: 'The number of variable parameters provided does not match what the template requires.',
        category: 'TEMPLATE_PARAMS',
        permanent: true,
        suggestedFix: 'Check the template body and button variable inputs in Step 1.'
    },
    '132001': {
        title: 'Template Not Found or Language Mismatch',
        readable: 'The template does not exist under your WABA or is not approved in the selected language code.',
        category: 'TEMPLATE_NOT_FOUND',
        permanent: true,
        suggestedFix: 'Ensure the template is approved in Meta Business Manager for this language.'
    },
    '132007': {
        title: 'Template Paused or Disabled',
        readable: 'This template has been paused or disabled by Meta due to low quality rating or high block rate.',
        category: 'TEMPLATE_PAUSED',
        permanent: true,
        suggestedFix: 'Check Template Health or submit a revised template in Meta Business Manager.'
    },
    '368': {
        title: 'Temporarily Blocked by Meta',
        readable: 'The WhatsApp Business Account has been temporarily restricted for policy or spam violations.',
        category: 'POLICY_VIOLATION',
        permanent: true,
        suggestedFix: 'Check Account Quality in Meta Business Suite.'
    },
    '130429': {
        title: 'Throughput Rate Limit Hit',
        readable: 'Your messaging rate exceeded the Cloud API tier throughput (messages per second).',
        category: 'RATE_LIMIT',
        permanent: false,
        suggestedFix: 'Enable campaign pacing with jitter to smooth traffic bursts.'
    },
    '100': {
        title: 'Invalid Parameter Format',
        readable: 'A required parameter or recipient phone format is invalid.',
        category: 'VALIDATION',
        permanent: true,
        suggestedFix: 'Check recipient format (e.g., +91 98765 43210) and parameter values.'
    }
};

const TEMPLATE_REJECTION_MAP = {
    'ABUSIVE_CONTENT': {
        title: 'Policy Violation: Abusive Content',
        description: "Meta rejected the template for containing threatening, hateful, or abusive content.",
        fix: 'Review wording to ensure it is professional and complies with WhatsApp Commerce Policy.'
    },
    'INVALID_FORMAT': {
        title: 'Formatting Error',
        description: 'Variable brackets are unbalanced or variables are at the start/end without surrounding text.',
        fix: 'Ensure all variables are formatted like {{1}}, {{2}} with text surrounding them.'
    },
    'PROMOTIONAL': {
        title: 'Promotional Language in Non-Marketing Category',
        description: 'Template submitted as Utility or Authentication contains promotional or discount copy.',
        fix: 'Re-categorize the template as MARKETING or remove promotional copy.'
    },
    'TAG_CONTENT_MISMATCH': {
        title: 'Category Mismatch',
        description: 'The selected category does not match the actual content of the message.',
        fix: 'Change category to MARKETING or UTILITY in Meta Business Manager.'
    },
    'SCAM': {
        title: 'Flagged as Deceptive/Scam',
        description: 'Meta AI flagged the template for potential financial, lottery, or identity phishing.',
        fix: 'Avoid urgency keywords like "urgent prize", "lottery", or unofficial banking links.'
    }
};

const TestSendService = {
    /**
     * Translate raw Meta error code and message into human-readable diagnostics.
     */
    classifyMetaError(code, rawMessage = '') {
        const strCode = String(code || '').trim();
        const found = META_ERROR_MAP[strCode];
        if (found) {
            return {
                code: strCode,
                title: found.title,
                readable: found.readable,
                category: found.category,
                permanent: Boolean(found.permanent),
                suggestedFix: found.suggestedFix
            };
        }

        const lowerMsg = String(rawMessage || '').toLowerCase();
        if (strCode === '133010' || lowerMsg.includes('account not registered')) {
            return {
                code: '133010',
                title: 'Account Not Registered',
                readable: 'Your WhatsApp Business Account or sender phone number is not registered on WhatsApp Cloud API.',
                category: 'SENDER_NOT_REGISTERED',
                permanent: true,
                suggestedFix: 'Your account is not registered. Please register the phone number in Meta Business Manager or use an active registered WhatsApp Business number.'
            };
        }
        if (lowerMsg.includes('not a valid whatsapp user') || lowerMsg.includes('not a valid user')) {
            return {
                code: strCode || '131026',
                title: 'Undeliverable / Dead Number',
                readable: 'The recipient phone number is not registered on WhatsApp.',
                category: 'RECIPIENT_INVALID',
                permanent: true,
                suggestedFix: 'Verify the mobile number and retry.'
            };
        }

        return {
            code: strCode || 'UNKNOWN',
            title: 'Meta API Error',
            readable: rawMessage || `Error code ${strCode || 'UNKNOWN'} received from Meta WhatsApp API.`,
            category: 'GENERAL',
            permanent: false,
            suggestedFix: 'Review the message parameters and try again.'
        };
    },

    /**
     * Translate raw Meta template rejection reason into structured explanation and suggested fix.
     */
    classifyTemplateRejection(reason) {
        if (!reason) return null;
        const upperReason = String(reason).trim().toUpperCase();
        if (!upperReason || upperReason === 'NONE' || upperReason === 'NULL' || upperReason === 'UNDEFINED') {
            return null;
        }
        const found = TEMPLATE_REJECTION_MAP[upperReason];
        if (found) {
            return {
                rawReason: upperReason,
                title: found.title,
                description: found.description,
                suggestedFix: found.fix
            };
        }
        return {
            rawReason: upperReason,
            title: `Policy/Content Issue: ${upperReason}`,
            description: `Meta rejected this template with reason code: ${upperReason}.`,
            suggestedFix: 'Edit the template to meet Meta WhatsApp messaging guidelines and resubmit.'
        };
    },

    /**
     * Record a test send initiation in aks_whatsapp_test_send_logs.
     */
    async recordTestSend({
        userId = null,
        tenantId = null,
        templateName,
        languageCode = 'en_US',
        recipientPhone,
        wamid = null,
        status = 'QUEUED',
        errorCode = null,
        errorTitle = null,
        readableError = null,
        rawResponse = null
    }) {
        try {
            const [res] = await db.query(
                `INSERT INTO aks_whatsapp_test_send_logs (
                    user_id, tenant_id, template_name, language_code, recipient_phone,
                    wamid, status, error_code, error_title, readable_error, raw_response, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
                [
                    userId,
                    tenantId,
                    templateName,
                    languageCode,
                    recipientPhone,
                    wamid,
                    status,
                    errorCode,
                    errorTitle,
                    readableError,
                    rawResponse ? JSON.stringify(rawResponse) : null
                ]
            );
            return res?.insertId || null;
        } catch (err) {
            console.error('[TestSendService.recordTestSend] Error:', err.message);
            return null;
        }
    },

    /**
     * Update test send status on webhook receipt (sent, delivered, read, failed).
     */
    async updateTestSendByWamid(wamid, metaStatus, errorObj = null) {
        if (!wamid) return null;
        try {
            let normalizedStatus = String(metaStatus || '').toUpperCase();
            if (normalizedStatus === 'ACCEPTED') normalizedStatus = 'SENT';

            let errorCode = null;
            let errorTitle = null;
            let readableError = null;

            if (errorObj) {
                errorCode = String(errorObj.code || '');
                const classified = this.classifyMetaError(errorCode, errorObj.message || errorObj.title);
                errorTitle = classified.title;
                readableError = classified.readable;
            }

            const updates = ['status = ?', 'updated_at = NOW()'];
            const params = [normalizedStatus];

            if (errorCode) {
                updates.push('error_code = ?', 'error_title = ?', 'readable_error = ?');
                params.push(errorCode, errorTitle, readableError);
            }

            params.push(wamid);
            const sql = `UPDATE aks_whatsapp_test_send_logs SET ${updates.join(', ')} WHERE wamid = ?`;
            const [res] = await db.query(sql, params);

            if (res?.affectedRows > 0) {
                const [rows] = await db.query(
                    'SELECT * FROM aks_whatsapp_test_send_logs WHERE wamid = ? LIMIT 1',
                    [wamid]
                );
                return rows[0] || null;
            }
            return null;
        } catch (err) {
            console.error('[TestSendService.updateTestSendByWamid] Error:', err.message);
            return null;
        }
    },

    /**
     * Retrieve status for a test send by ID.
     */
    async getTestSendStatus(id, userId = null) {
        if (!id) return null;
        try {
            const params = [id];
            let userClause = '';
            if (userId) {
                userClause = ' AND user_id = ?';
                params.push(userId);
            }

            const [rows] = await db.query(
                `SELECT * FROM aks_whatsapp_test_send_logs WHERE id = ?${userClause} LIMIT 1`,
                params
            );
            if (!rows || rows.length === 0) return null;

            const row = rows[0];
            let parsedRaw = null;
            if (row.raw_response) {
                try {
                    parsedRaw = typeof row.raw_response === 'string'
                        ? JSON.parse(row.raw_response)
                        : row.raw_response;
                } catch (_) {}
            }

            const stepOrder = ['QUEUED', 'ACCEPTED', 'SENT', 'DELIVERED', 'READ'];
            const currentStepIdx = stepOrder.indexOf(row.status);

            return {
                id: row.id,
                userId: row.user_id,
                tenantId: row.tenant_id,
                templateName: row.template_name,
                languageCode: row.language_code,
                recipientPhone: row.recipient_phone,
                wamid: row.wamid,
                status: row.status,
                isFinal: ['READ', 'FAILED'].includes(row.status),
                isSuccess: ['ACCEPTED', 'SENT', 'DELIVERED', 'READ'].includes(row.status),
                isFailed: row.status === 'FAILED',
                error: row.error_code ? {
                    code: row.error_code,
                    title: row.error_title,
                    readable: row.readable_error,
                    suggestedFix: this.classifyMetaError(row.error_code, row.readable_error).suggestedFix
                } : null,
                currentStepIndex: currentStepIdx >= 0 ? currentStepIdx : (row.status === 'FAILED' ? -1 : 0),
                rawResponse: parsedRaw,
                createdAt: row.created_at,
                updatedAt: row.updated_at
            };
        } catch (err) {
            console.error('[TestSendService.getTestSendStatus] Error:', err.message);
            return null;
        }
    }
};

module.exports = TestSendService;
