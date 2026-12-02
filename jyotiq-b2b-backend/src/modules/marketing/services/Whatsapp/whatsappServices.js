/**
 * WhatsappServices - Node.js conversion of WhatsappServices.cs
 * Contains WhatsApp integration business logic for conversations, orders,
 * catalogs, analytics, templates, and messaging.
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const requestLogger = require('../../config/requestLogger');
const whatsappUtils = require('../../utils/whatsappUtils');

const CONTROLLER_NAME = 'WhatsappServices';

// Module-level schema cache for wamid column on aks_whatsapp_logs (Task #19)
let wamidColumnName = null;
async function getWamidColumn() {
    if (wamidColumnName) return wamidColumnName;
    try {
        const [cols] = await db.query(
            `SELECT COLUMN_NAME FROM information_schema.COLUMNS 
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'aks_whatsapp_logs' 
               AND COLUMN_NAME IN ('whatsapp_message_id', 'message_id')`
        );
        const colSet = new Set(cols.map(c => c.COLUMN_NAME));
        wamidColumnName = colSet.has('whatsapp_message_id') ? 'whatsapp_message_id' : 'message_id';
    } catch (_) {
        wamidColumnName = 'message_id';
    }
    return wamidColumnName;
}

// In-memory deduplication cache for unmatched webhook events (10s TTL)
const recentUnmatchedEvents = new Map();
const UNMATCHED_DEDUPE_TTL_MS = 10000;

const db = require('../../config/db');
const commonFunction = require('../../utils/commonFunction');
const { mirrorToLegacyConversation, resolveOwnerUserId } = require('./legacyConversationMirror');

const LOG_LOCATION = './logs/';

/**
 * Meta WhatsApp Business Platform messaging limit tiers.
 * Tiers represent unique recipient limits for business-initiated conversations
 * in a rolling 24-hour window (not simple calendar midnight-to-midnight messages).
 */
const TIER_MAPPINGS = {
    'TIER_50': { dailyLimit: 50, isUnlimited: false },
    'TIER_250': { dailyLimit: 250, isUnlimited: false },
    'TIER_1K': { dailyLimit: 1000, isUnlimited: false },
    'TIER_2K': { dailyLimit: 2000, isUnlimited: false },
    'TIER_10K': { dailyLimit: 10000, isUnlimited: false },
    'TIER_100K': { dailyLimit: 100000, isUnlimited: false },
    'TIER_UNLIMITED': { dailyLimit: null, isUnlimited: true },
    'UNTIERED': { dailyLimit: null, isUnlimited: false }
};

const KNOWN_LIMIT_TIERS = Object.keys(TIER_MAPPINGS);

const templateValidationCache = new Map();
const TEMPLATE_VALIDATION_TTL_MS = 60 * 1000; // 60 seconds TTL to avoid duplicate Meta calls during campaign batches

const WhatsappServices = {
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

    // ==================== WHATSAPP CREDENTIALS ====================

    async getWhatsappCredentials(userid, secret) {
        const [rows] = await db.query('CALL sp_anlook_get_whatsapp_credetials(?, ?)', [userid, secret]);
        return rows[0] || [];
    },
    async saveWhatsappTemplateVariableMap(userid, phoneNumberId, templateName, originalBody, variableOrderArray) {
        const variableOrderJson = JSON.stringify(variableOrderArray || []);
        const [rows] = await db.query(
            'CALL sp_save_whatsapp_template_variable_map(?, ?, ?, ?, ?)',
            [userid, phoneNumberId, templateName, originalBody, variableOrderJson]
        );
        return rows;
    },

    async getWhatsappTemplateVariableMap(userid, phoneNumberId) {
        const [rows] = await db.query(
            'CALL sp_get_whatsapp_template_variable_map(?, ?)',
            [userid, phoneNumberId]
        );
        // rows[0] = result set
        return rows[0] || [];
    },

    // Save / upsert a group
    async saveTemplateAttributeGroup(groupKey, groupName, description) {
        const [rows] = await db.query(
            'CALL sp_save_template_attribute_group(?, ?, ?)',
            [groupKey, groupName, description]
        );
        return rows[0] || [];
    },

    // Save / upsert a single attribute under a group
    async saveTemplateAttribute(groupKey, attrKey, attrLabel, description, sortOrder = 0) {
        const [rows] = await db.query(
            'CALL sp_save_template_attribute(?, ?, ?, ?, ?)',
            [groupKey, attrKey, attrLabel, description, sortOrder]
        );
        return rows[0] || [];
    },

    // Get all groups
    async getTemplateAttributeGroups() {
        const [rows] = await db.query(
            'CALL sp_get_template_attribute_groups()'
        );
        return rows[0] || [];
    },

    // Get attributes (optionally by groupKey)
    async getTemplateAttributes(groupKey = null) {
        const [rows] = await db.query(
            'CALL sp_get_template_attributes(?)',
            [groupKey]
        );
        return rows[0] || [];
    },

    // WhatsappServices.js (add alongside your existing functions)

    async saveWhatsappSystemTemplate(userid, phoneNumberId, templateName, description = null) {
        const [rows] = await db.query(
            'CALL sp_save_whatsapp_system_template(?, ?, ?, ?)',
            [userid, phoneNumberId, templateName, description]
        );
        return rows[0] || [];
    },

    async removeWhatsappSystemTemplate(userid, phoneNumberId, templateName) {
        const [rows] = await db.query(
            'CALL sp_remove_whatsapp_system_template(?, ?, ?)',
            [userid, phoneNumberId, templateName]
        );
        return rows[0] || [];
    },

    async getWhatsappSystemTemplates(userid, phoneNumberId) {
        const [rows] = await db.query(
            'CALL sp_get_whatsapp_system_templates(?, ?)',
            [userid, phoneNumberId]
        );
        return rows[0] || [];
    },

    async getWhatsappConsentTemplates(userid, phoneNumberId) {
        const [rows] = await db.query(
            'CALL sp_get_whatsapp_consent_templates(?, ?)',
            [userid, phoneNumberId]
        );
        return rows[0] || [];
    },

    async getWhatsappCredentialsV1(userid, secret) {
        const [rows] = await db.query('CALL sp_anlook_get_whatsapp_credentials_v1(?, ?)', [userid, secret]);
        return rows[0] || [];
    },

    async getWhatsappCredentials2(userid) {
        const [rows] = await db.query('CALL sp_anlook_get_whatsapp_credetials_2(?)', [userid]);
        return rows[0] || [];
    },

    async getWhatsappCredentialsV2(userid, phoneNumberId) {
        const [rows] = await db.query('CALL sp_anlook_get_whatsapp_credetials_v2(?, ?)', [userid, phoneNumberId]);
        return rows[0] || [];
    },

    /**
     * Look up a user's client code from their WhatsApp Business Account (WABA) ID.
     * Used by the template status webhook to resolve userid from entry.id.
     * @param {string} wabaId - The WABA ID from Meta webhook entry.id
     * @returns {Promise<string|null>} userid (client code) or null if not found
     */
    async getUserByWabaId(wabaId) {
        try {
            const [rows] = await db.query(
                `SELECT COALESCE(b.us_code, CAST(a.fk_user_id AS CHAR)) AS userid 
                 FROM aks_whatsapp_credentials a 
                 LEFT JOIN aks_user_login b ON b.pk_user_id = a.fk_user_id 
                 WHERE a.business_acc_id = ? LIMIT 1`,
                [wabaId]
            );
            return rows.length > 0 ? rows[0].userid : null;
        } catch (error) {
            console.error(`[WhatsappServices.getUserByWabaId] Error for wabaId ${wabaId}:`, error.message);
            return null;
        }
    },

    /**
     * Look up user + phone number ID by WABA ID.
     * Used to resolve the WS broadcast target (phoneNumberId) for
     * account-level webhook events that don't carry phone_number_id.
     * @param {string} wabaId - The WABA ID from Meta webhook entry.id
     * @returns {Promise<{userid:string, phone_no_id:string}|null>}
     */
    async getCredentialsByWabaId(wabaId) {
        try {
            const [rows] = await db.query(
                `SELECT COALESCE(b.us_code, CAST(a.fk_user_id AS CHAR)) AS userid, a.phone_no_id 
                 FROM aks_whatsapp_credentials a 
                 LEFT JOIN aks_user_login b ON b.pk_user_id = a.fk_user_id 
                 WHERE a.business_acc_id = ? LIMIT 1`,
                [wabaId]
            );
            return rows.length > 0 ? rows[0] : null;
        } catch (error) {
            console.error(`[WhatsappServices.getCredentialsByWabaId] Error for wabaId ${wabaId}:`, error.message);
            return null;
        }
    },

    /**
     * Look up user ID by WhatsApp Phone Number ID (Task #12).
     * @param {string} phoneNumberId - Meta phone_number_id
     * @returns {Promise<string|null>}
     */
    async getUserByPhoneNumberId(phoneNumberId) {
        if (!phoneNumberId) return null;
        try {
            const [rows] = await db.query(
                `SELECT COALESCE(b.us_code, CAST(a.fk_user_id AS CHAR)) AS userid 
                 FROM aks_whatsapp_credentials a 
                 LEFT JOIN aks_user_login b ON b.pk_user_id = a.fk_user_id 
                 WHERE a.phone_no_id = ? LIMIT 1`,
                [phoneNumberId]
            );
            return rows.length > 0 ? rows[0].userid : null;
        } catch (error) {
            console.error(`[WhatsappServices.getUserByPhoneNumberId] Error for phone_no_id ${phoneNumberId}:`, error.message);
            return null;
        }
    },

    /**
     * Retrieve the current Meta WhatsApp messaging limit for an authorized WABA.
     * Phase 1: Read-only retrieval and observability.
     *
     * Queries: GET https://graph.facebook.com/{version}/{wabaId}?fields=id,name,whatsapp_business_manager_messaging_limit,timezone_id
     *
     * Known Meta Enum values (Meta WhatsApp Business Platform):
     *   TIER_50, TIER_250, TIER_2K, TIER_10K, TIER_100K, TIER_UNLIMITED, UNTIERED
     *
     * @param {string} wabaId - Meta WhatsApp Business Account ID
     * @param {string} token - Meta Access Token (never logged or exposed)
     * @param {object} [options] - Optional overrides: { version, timeout, client }
     * @returns {Promise<{
     *   rawLimit: string|null,
     *   wabaId: string|null,
     *   wabaName?: string|null,
     *   timezoneId?: string|null,
     *   retrievalTimestamp: string,
     *   status: 'SUCCESS'|'UNRECOGNIZED_VALUE'|'MISSING_FIELD'|'PERMISSION_ERROR'|'RATE_LIMITED'|'TIMEOUT'|'UPSTREAM_ERROR'|'INVALID_WABA_ID'|'MISSING_CREDENTIALS',
     *   error?: { code?: string|number|null, message?: string }
     * }>}
     */
    async fetchWabaMessagingLimit(wabaId, token, options = {}) {
        const cleanWabaId = wabaId != null ? String(wabaId).trim() : '';
        const retrievalTimestamp = new Date().toISOString();

        if (!cleanWabaId || !/^\d{5,32}$/.test(cleanWabaId)) {
            return {
                rawLimit: null,
                dailyLimit: null,
                isUnlimited: false,
                wabaId: cleanWabaId || null,
                retrievalTimestamp,
                status: 'INVALID_WABA_ID',
                error: { code: 'INVALID_WABA_ID', message: 'Invalid or missing WABA ID' }
            };
        }

        if (!token || typeof token !== 'string' || !token.trim()) {
            return {
                rawLimit: null,
                dailyLimit: null,
                isUnlimited: false,
                wabaId: cleanWabaId,
                retrievalTimestamp,
                status: 'MISSING_CREDENTIALS',
                error: { code: 'MISSING_CREDENTIALS', message: 'Missing Meta access token' }
            };
        }

        const apiVersion = options.version || process.env.WHATSAPP_API_VERSION || 'v21.0';
        const url = `https://graph.facebook.com/${apiVersion}/${cleanWabaId}`;
        const params = { fields: 'id,name,whatsapp_business_manager_messaging_limit,timezone_id' };
        const httpClient = options.client || axios;
        const timeout = options.timeout || 10000;

        const redactToken = (input) => {
            if (!input || typeof input !== 'string') return input;
            let result = input;
            if (token && typeof token === 'string' && token.trim().length > 4) {
                result = result.split(token.trim()).join('[REDACTED]');
            }
            return result
                .replace(/Bearer\s+[A-Za-z0-9._~+/-]+/gi, 'Bearer [REDACTED]')
                .replace(/access_token=[A-Za-z0-9._~+/-]+/gi, 'access_token=[REDACTED]');
        };

        try {
            const metaRes = await httpClient.get(url, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                params,
                timeout,
                validateStatus: () => true
            });

            // 1. Upstream HTTP or Meta Graph API error
            if (metaRes.status >= 400 || metaRes.data?.error) {
                const metaErr = metaRes.data?.error || {};
                const code = metaErr.code;
                const rawMessage = metaErr.message || `Meta API error (HTTP ${metaRes.status})`;
                const message = redactToken(rawMessage);
                let status = 'UPSTREAM_ERROR';

                if (code === 4 || code === 17 || code === 32 || code === 613 || (message && message.toLowerCase().includes('rate limit'))) {
                    status = 'RATE_LIMITED';
                } else if (code === 100 || code === 200 || code === 190 || code === 10 || metaErr.type === 'OAuthException') {
                    status = 'PERMISSION_ERROR';
                }

                // Log error safely without leaking credentials
                commonFunction.writeLog(
                    LOG_LOCATION,
                    'WABA_MESSAGING_LIMIT',
                    `[FAILURE] wabaId=${cleanWabaId} status=${status} httpStatus=${metaRes.status} metaErrorCode=${code} metaErrorMessage=${message}`
                );

                return {
                    rawLimit: null,
                    dailyLimit: null,
                    isUnlimited: false,
                    wabaId: cleanWabaId,
                    retrievalTimestamp: new Date().toISOString(),
                    status,
                    error: { code: code || metaRes.status, message }
                };
            }

            // 2. Successful Meta HTTP response
            const returnedLimit = metaRes.data?.whatsapp_business_manager_messaging_limit;
            const wabaName = metaRes.data?.name || null;
            const timezoneId = metaRes.data?.timezone_id || null;

            if (typeof returnedLimit === 'string' && returnedLimit.trim().length > 0) {
                const trimmedLimit = returnedLimit.trim();
                const mapping = TIER_MAPPINGS[trimmedLimit];
                const isRecognized = Boolean(mapping);
                const status = isRecognized ? 'SUCCESS' : 'UNRECOGNIZED_VALUE';
                const dailyLimit = mapping ? mapping.dailyLimit : null;
                const isUnlimited = mapping ? mapping.isUnlimited : false;

                commonFunction.writeLog(
                    LOG_LOCATION,
                    'WABA_MESSAGING_LIMIT',
                    `[SUCCESS] wabaId=${cleanWabaId} rawLimit=${trimmedLimit} dailyLimit=${dailyLimit} isUnlimited=${isUnlimited} status=${status}`
                );

                return {
                    rawLimit: trimmedLimit,
                    dailyLimit,
                    isUnlimited,
                    wabaId: cleanWabaId,
                    wabaName,
                    timezoneId,
                    retrievalTimestamp: new Date().toISOString(),
                    status
                };
            }

            // Field missing or null in Meta payload
            commonFunction.writeLog(
                LOG_LOCATION,
                'WABA_MESSAGING_LIMIT',
                `[WARNING] wabaId=${cleanWabaId} field whatsapp_business_manager_messaging_limit missing or null in response`
            );

            return {
                rawLimit: null,
                dailyLimit: null,
                isUnlimited: false,
                wabaId: cleanWabaId,
                wabaName,
                timezoneId,
                retrievalTimestamp: new Date().toISOString(),
                status: 'MISSING_FIELD'
            };
        } catch (networkErr) {
            const rawMessage = networkErr.message || 'Network request failed';
            const message = redactToken(rawMessage);
            const isTimeout = networkErr.code === 'ECONNABORTED' ||
                (rawMessage && rawMessage.toLowerCase().includes('timeout'));
            const status = isTimeout ? 'TIMEOUT' : 'UPSTREAM_ERROR';

            commonFunction.writeLog(
                LOG_LOCATION,
                'WABA_MESSAGING_LIMIT',
                `[FAILURE] wabaId=${cleanWabaId} status=${status} error=${message}`
            );

            return {
                rawLimit: null,
                dailyLimit: null,
                isUnlimited: false,
                wabaId: cleanWabaId,
                retrievalTimestamp: new Date().toISOString(),
                status,
                error: { code: networkErr.code || null, message }
            };
        }
    },

    /**
     * Retrieves the current Meta approval and quality status of a message template.
     * Validates against Meta Graph API before campaign dispatch.
     *
     * @param {string} wabaId - WhatsApp Business Account ID
     * @param {string} token - Meta access token
     * @param {string} templateName - Template name to inspect
     * @param {Object} [options] - Options (languageCode, client, timeout, version)
     * @returns {Promise<Object>} Status payload ({ status, templateName, language, category, id, error })
     */
    /**
     * Clear the in-memory template validation cache (for test isolation).
     */
    clearTemplateValidationCache() {
        templateValidationCache.clear();
    },

    /**
     * Inspect Meta message_templates endpoint to verify approval status, language, and category.
     * Task #9: Verify APPROVED status + correct category before every send.
     * Caches successful/rejected validation decisions for 60 seconds to avoid duplicate
     * Meta API calls during multi-recipient campaign batch dispatches.
     *
     * @param {string} wabaId - WhatsApp Business Account ID
     * @param {string} token - Meta access token
     * @param {string} templateName - Template name to inspect
     * @param {Object} [options] - Options (languageCode, expectedCategory, client, timeout, version, bypassCache)
     * @returns {Promise<Object>} Status payload ({ status, templateName, language, category, id, error })
     */
    async fetchTemplateStatus(wabaId, token, templateName, options = {}) {
        const cleanWabaId = String(wabaId || '').trim();
        const cleanName = String(templateName || '').trim();
        const targetLang = options.languageCode ? String(options.languageCode).trim().toLowerCase() : null;
        const expectedCat = options.expectedCategory ? String(options.expectedCategory).trim().toUpperCase() : null;

        const cacheKey = `${cleanWabaId}:${cleanName}:${targetLang || '*'}:${expectedCat || '*'}`;

        // Return request-scoped cached result if still fresh
        if (!options.bypassCache && templateValidationCache.has(cacheKey)) {
            const cached = templateValidationCache.get(cacheKey);
            if (cached && cached.expiresAt > Date.now()) {
                return cached.result;
            }
            templateValidationCache.delete(cacheKey);
        }

        const redactToken = (input) => {
            if (!input || typeof input !== 'string') return input;
            let result = input;
            if (token && typeof token === 'string' && token.trim().length > 4) {
                result = result.split(token.trim()).join('[REDACTED]');
            }
            return result
                .replace(/Bearer\s+[A-Za-z0-9._~+/-]+/gi, 'Bearer [REDACTED]')
                .replace(/access_token=[A-Za-z0-9._~+/-]+/gi, 'access_token=[REDACTED]');
        };

        if (!cleanWabaId || !cleanName) {
            return {
                status: 'MISSING_PARAMS',
                templateName: cleanName || null,
                error: { code: 'MISSING_PARAMS', message: 'Missing WABA ID or template name' }
            };
        }

        if (!token || typeof token !== 'string' || !token.trim()) {
            return {
                status: 'MISSING_CREDENTIALS',
                templateName: cleanName,
                error: { code: 'MISSING_CREDENTIALS', message: 'Missing Meta access token' }
            };
        }

        const apiVersion = options.version || process.env.WHATSAPP_API_VERSION || 'v21.0';
        const url = `https://graph.facebook.com/${apiVersion}/${cleanWabaId}/message_templates`;
        const params = {
            name: cleanName,
            fields: 'id,name,status,language,category,components',
            limit: 100
        };
        const httpClient = options.client || axios;
        const timeout = options.timeout || 10000;

        try {
            const metaRes = await httpClient.get(url, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                params,
                timeout,
                validateStatus: () => true
            });

            if (metaRes.status >= 400 || metaRes.data?.error) {
                const metaErr = metaRes.data?.error || {};
                const message = redactToken(metaErr.message || `Meta API error (HTTP ${metaRes.status})`);
                commonFunction.writeLog(
                    LOG_LOCATION,
                    'TEMPLATE_VALIDATION',
                    `[FAILURE] wabaId=${cleanWabaId} templateName=${cleanName} status=UPSTREAM_ERROR error=${message}`
                );
                const upstreamResult = {
                    status: 'UPSTREAM_ERROR',
                    templateName: cleanName,
                    error: { code: metaErr.code || metaRes.status, message }
                };
                if (metaRes.status === 400 || metaRes.status === 404) {
                    templateValidationCache.set(cacheKey, { result: upstreamResult, expiresAt: Date.now() + TEMPLATE_VALIDATION_TTL_MS });
                }
                return upstreamResult;
            }

            const templates = metaRes.data?.data || [];
            if (!Array.isArray(templates) || templates.length === 0) {
                commonFunction.writeLog(
                    LOG_LOCATION,
                    'TEMPLATE_VALIDATION',
                    `[WARNING] wabaId=${cleanWabaId} templateName=${cleanName} not found on Meta`
                );
                const notFoundResult = {
                    status: 'NOT_FOUND',
                    templateName: cleanName,
                    error: { code: 'NOT_FOUND', message: `Template "${cleanName}" not found on Meta` }
                };
                templateValidationCache.set(cacheKey, { result: notFoundResult, expiresAt: Date.now() + TEMPLATE_VALIDATION_TTL_MS });
                return notFoundResult;
            }

            // Match by exact language if specified, with fallback only to same language prefix (e.g. en_US for en)
            let matched = null;
            if (targetLang) {
                matched = templates.find(t => t.name === cleanName && t.language && t.language.toLowerCase() === targetLang);
                if (!matched) {
                    matched = templates.find(t => t.name === cleanName && t.language && t.language.toLowerCase().startsWith(targetLang));
                }
                if (!matched) {
                    commonFunction.writeLog(
                        LOG_LOCATION,
                        'TEMPLATE_VALIDATION',
                        `[FAILURE] wabaId=${cleanWabaId} templateName=${cleanName} requested language "${targetLang}" not found`
                    );
                    const langMismatchResult = {
                        status: 'LANGUAGE_MISMATCH',
                        templateName: cleanName,
                        language: targetLang,
                        error: {
                            code: 'LANGUAGE_MISMATCH',
                            message: `Template "${cleanName}" is not available on Meta in requested language "${targetLang}"`
                        }
                    };
                    templateValidationCache.set(cacheKey, { result: langMismatchResult, expiresAt: Date.now() + TEMPLATE_VALIDATION_TTL_MS });
                    return langMismatchResult;
                }
            } else {
                matched = templates.find(t => t.name === cleanName) || templates[0];
            }

            // Task #9: Validate correct category
            if (expectedCat && matched.category && matched.category.toUpperCase() !== expectedCat) {
                commonFunction.writeLog(
                    LOG_LOCATION,
                    'TEMPLATE_VALIDATION',
                    `[FAILURE] wabaId=${cleanWabaId} templateName=${cleanName} category mismatch: expected "${expectedCat}", got "${matched.category}"`
                );
                const catMismatchResult = {
                    status: 'CATEGORY_MISMATCH',
                    templateName: matched.name,
                    language: matched.language,
                    category: matched.category,
                    expectedCategory: expectedCat,
                    templateId: matched.id,
                    error: {
                        code: 'CATEGORY_MISMATCH',
                        message: `Template "${cleanName}" category "${matched.category}" does not match expected category "${expectedCat}"`
                    }
                };
                templateValidationCache.set(cacheKey, { result: catMismatchResult, expiresAt: Date.now() + TEMPLATE_VALIDATION_TTL_MS });
                return catMismatchResult;
            }

            const rawStatus = String(matched.status || '').trim().toUpperCase();
            commonFunction.writeLog(
                LOG_LOCATION,
                'TEMPLATE_VALIDATION',
                `[SUCCESS] wabaId=${cleanWabaId} templateName=${cleanName} status=${rawStatus} language=${matched.language} category=${matched.category}`
            );

            const result = {
                status: rawStatus || 'UNKNOWN',
                templateName: matched.name,
                language: matched.language,
                category: matched.category,
                templateId: matched.id,
                components: matched.components || null
            };
            templateValidationCache.set(cacheKey, { result, expiresAt: Date.now() + TEMPLATE_VALIDATION_TTL_MS });
            return result;
        } catch (networkErr) {
            const rawMessage = networkErr.message || 'Network request failed';
            const message = redactToken(rawMessage);
            const isTimeout = networkErr.code === 'ECONNABORTED' || (rawMessage && rawMessage.toLowerCase().includes('timeout'));
            const status = isTimeout ? 'TIMEOUT' : 'UPSTREAM_ERROR';

            commonFunction.writeLog(
                LOG_LOCATION,
                'TEMPLATE_VALIDATION',
                `[FAILURE] wabaId=${cleanWabaId} templateName=${cleanName} status=${status} error=${message}`
            );

            return {
                status,
                templateName: cleanName,
                error: { code: networkErr.code || null, message }
            };
        }
    },

    /**
     * Task #41: Update template status in DB on incoming webhook event.
     * Updates aks_whatsapp_templates.status scoped to tenant (if wabaId provided) or template_name.
     *
     * @param {string} wabaId - Meta WABA ID
     * @param {string} templateName - Name of the WhatsApp template
     * @param {string} status - New status (e.g. APPROVED, REJECTED, PAUSED, PENDING)
     * @returns {Promise<boolean>} True if any row updated, false otherwise
     */
    async updateTemplateStatus(wabaId, templateName, status) {
        if (!templateName || !status) return false;
        try {
            let fkUserId = null;
            if (wabaId) {
                try {
                    const [credRows] = await db.query(
                        'SELECT fk_user_id FROM aks_whatsapp_credentials WHERE business_acc_id = ? LIMIT 1',
                        [wabaId]
                    );
                    fkUserId = credRows[0]?.fk_user_id || null;
                } catch (_) {}
            }
            const cleanStatus = String(status).toUpperCase();

            if (fkUserId) {
                const [res] = await db.query(
                    `UPDATE aks_whatsapp_templates 
                     SET status = ? 
                     WHERE template_name = ? AND fk_user_id = ?`,
                    [cleanStatus, templateName, fkUserId]
                );
                if (res?.affectedRows > 0) return true;
            }

            // Fallback by template_name
            const [res] = await db.query(
                `UPDATE aks_whatsapp_templates 
                 SET status = ? 
                 WHERE template_name = ?`,
                [cleanStatus, templateName]
            );
            return (res?.affectedRows || 0) > 0;
        } catch (err) {
            console.error('[WhatsappServices.updateTemplateStatus] Error:', err.message);
            return false;
        }
    },


    async addWhatsappCredentials(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_add_wa_credentials(?, ?, ?, ?, ?)',
            [req.userid, req.appId, req.businessAccId, req.token, req.phoneNoId]
        );
        return rows[0] || [];
    },

    // ==================== PRICING & SSO ====================

    async getPricingPlans(req) {
        const [rows] = await db.query('CALL sp_anlook_get_pricing_plans(?)', [req.userid]);
        return rows[0] || [];
    },

    async ssoLogin(profile, token) {
        const [rows] = await db.query(
            'CALL sp_anlook_login_sso(?, ?, ?, ?, ?, ?)',
            [profile.profile_id, token, profile.user_phone, profile.user_email, '', profile.user_name]
        );
        return rows[0] || [];
    },

    // ==================== CONVERSATIONS ====================

    async insertWhatsappConversation(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_whatsapp_conversation(?, ?, ?, ?, ?)',
            [req.userid, req.contact, req.message, req.meta, req.sender]
        );
        return rows[0] || [];
    },

    async insertWhatsappConversationV2(userid, contact, message, meta, sender) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_whatsapp_conversation(?, ?, ?, ?, ?)',
            [userid, contact, message, meta, sender]
        );
        return rows[0] || [];
    },

    async insertWhatsappConversationV3(userid, contact, message, messageId, sender, messageType, replyTo , headerMediaUrl ='' , headerMediaType = '', interactiveTemplate = '') {
        let rows = [[]];
        try {
            [rows] = await db.query(
                'CALL sp_anlook_insert_whatsapp_conversation_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [userid, contact, message, messageId, sender, messageType, replyTo, headerMediaUrl, headerMediaType , interactiveTemplate ]
            );
        } catch (err) {
            console.error('[whatsappServices] conversation SP insert failed:', err.message);
        }
        // Direct-write fallback: keeps the legacy chat tables fed where the SP
        // can't persist (missing/broken). Skipped when the SP returned rows —
        // that means it wrote already, and mirroring again could duplicate
        // messages written without a wamid. Fails silently either way.
        const spWrote = Array.isArray(rows?.[0]) && rows[0].length > 0;
        if (!spWrote) {
            try {
                const ownerUserId = await resolveOwnerUserId(userid);
                if (ownerUserId) {
                    await mirrorToLegacyConversation({
                        ownerUserId,
                        contact,
                        message,
                        metaMessageId: messageId,
                        sender,
                        messageType,
                        replyToMetaId: replyTo
                    });
                }
            } catch (err) {
                console.error('[whatsappServices] conversation fallback insert failed:', err.message);
            }
        }
        return rows[0] || [];
    },

    async getWhatsappConversation(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_whatsapp_conversation(?, ?)',
            [req.userid, req.contact]
        );
        return rows[0] || [];
    },

    async getWhatsappConversationV1(userid, contact, pageIndex, recordPerPage) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_whatsapp_conversation_v1(?, ?, ?, ?)',
            [userid, contact, pageIndex, recordPerPage]
        );
        // Opening a conversation marks it read — clear the contact's unread
        // badge. Fail-open: never let this break message loading.
        try {
            await db.query(
                `UPDATE aks_user_contacts c
                 JOIN aks_user_login u ON u.pk_user_id = c.fk_user_id
                   SET c.unread_count = 0
                 WHERE (u.us_code = ? OR u.pk_user_id = ?)
                   AND RIGHT(CONCAT(COALESCE(c.country_code, ''), c.contact_number), 10) = RIGHT(?, 10)`,
                [userid, userid, contact]
            );
        } catch (err) {
            console.error('[whatsappServices] unread reset failed:', err.message);
        }
        const list = rows[0] || [];
        // reply_to stores the quoted message's Meta id (wamid). Resolve it to
        // the referenced row's text so the chat UI can show a readable quote
        // instead of the raw id. Additive fields, fail-open.
        try {
            const replyIds = [...new Set(
                list.map((r) => r?.reply_to)
                    .filter((v) => v != null && String(v).trim() !== '')
                    .map(String)
            )];
            if (replyIds.length) {
                const ownerUserId = await resolveOwnerUserId(userid);
                if (ownerUserId) {
                    const [refs] = await db.query(
                        `SELECT a.message_id,
                            CASE
                                WHEN a.message_type = 'template'
                                    THEN COALESCE(
                                        (SELECT template_data
                                           FROM aks_whatsapp_templates
                                          WHERE template_name = a.message
                                          LIMIT 1),
                                        a.message
                                    )
                                ELSE a.message
                            END AS message,
                            a.message_type,
                            a.sender
                         FROM aks_user_conversation a
                         WHERE a.fk_client_id = ? AND a.message_id IN (?)`,
                        [ownerUserId, replyIds]
                    );
                    const byId = new Map((refs || []).map((r) => [String(r.message_id), r]));
                    for (const row of list) {
                        const ref = byId.get(String(row.reply_to));
                        if (ref) {
                            row.reply_to_preview = ref.message;
                            row.reply_to_preview_type = ref.message_type;
                            row.reply_to_preview_sender = ref.sender;
                        }
                    }
                }
            }
        } catch (err) {
            console.error('[whatsappServices] reply preview lookup failed:', err.message);
        }
        return list;
    },

    /**
     * All WhatsApp conversations for a merchant (no contact/mobile filter).
     * Same column shape as sp_anlook_get_whatsapp_conversation_v1.
     */
    async getAllWhatsappConversations(userid, pageIndex = 1, recordPerPage = 50) {
        const page = Math.max(Number(pageIndex) || 1, 1);
        const limit = Math.min(Math.max(Number(recordPerPage) || 50, 1), 500);
        const offset = (page - 1) * limit;

        const [[user]] = await db.query(
            `SELECT pk_user_id
               FROM aks_user_login
              WHERE us_code = ? OR pk_user_id = ?
              LIMIT 1`,
            [userid, userid]
        );

        const pkId = user?.pk_user_id;
        if (!pkId) {
            return { userFound: false, rows: [], total: 0, pageIndex: page, recordPerPage: limit };
        }

        const [[totalRow]] = await db.query(
            `SELECT COUNT(*) AS total
               FROM aks_user_conversation
              WHERE fk_client_id = ?`,
            [pkId]
        );

        const [rows] = await db.query(
            `SELECT
                a.pk_conversation_id AS message_id,
                CASE
                    WHEN a.message_type = 'template'
                        THEN COALESCE(
                            (SELECT template_data
                               FROM aks_whatsapp_templates
                              WHERE template_name = a.message
                              LIMIT 1),
                            '{}'
                        )
                    ELSE a.message
                END AS message,
                a.indate AS datetime,
                a.\`update\` AS update_on,
                b.contact_number,
                b.contact_name,
                b.contact_email,
                'Y' AS Id,
                a.sender,
                a.message_type,
                a.reply_to_message AS reply_to,
                a.template_header_media_url AS template_header,
                a.status AS message_status,
                a.interactive_message_template
             FROM aks_user_conversation a
             LEFT JOIN aks_user_contacts b
               ON b.pk_contact_id = a.fk_contact_id
             WHERE a.fk_client_id = ?
             ORDER BY a.pk_conversation_id DESC
             LIMIT ? OFFSET ?`,
            [pkId, limit, offset]
        );

        return {
            userFound: true,
            rows: rows || [],
            total: Number(totalRow?.total || 0),
            pageIndex: page,
            recordPerPage: limit
        };
    },

    // ==================== CATALOG ORDERS ====================

    async insertCatelogOrder(userid, catalogid, productid, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, phoneNumberId, trackId) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_catalog_order(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, catalogid, productid, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, phoneNumberId, trackId]
        );
        return rows[0] || [];
    },

    async generateOrder(userid, custMobile) {
        const [rows] = await db.query('CALL sp_anlook_generate_categolue_order_no(?, ?)', [userid, custMobile]);
        return rows[0] || [];
    },

    async generateOrderV1(userid, custMobile, orderType, orderTrack) {
        const [rows] = await db.query(
            'CALL sp_anlook_generate_catalog_order_no_v1(?, ?, ?, ?)',
            [userid, custMobile, orderType, orderTrack]
        );
        return rows[0] || [];
    },

    async getDinningOrderNumber(phoneNumberId, custMobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_dining_order_no_v1(?, ?)',
            [phoneNumberId, custMobile]
        );
        return rows[0] || [];
    },

    async updateCatelogOrderLocation(userid, custMobile, latitude, longitude, type, custName = '') {
        const [rows] = await db.query(
            'CALL sp_anlook_update_catalog_order_location(?, ?, ?, ?, ?, ?)',
            [userid, custMobile, latitude, longitude, type, custName]
        );
        return rows[0] || [];
    },

    async getCatalogOrders(userid, secret, status, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_catalog_order(?, ?, ?, ?, ?)',
            [userid, secret, status, fromDate, toDate]
        );
        return rows[0] || [];
    },

    async getCatalogOrdersByPartner(userid, partner, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_catalog_order_by_partner(?, ?, ?, ?)',
            [userid, partner, fromDate, toDate]
        );
        return rows[0] || [];
    },

    async changeCatelogOrderStatus(userid, orderid, productid, status, time, payment, remark) {
        const [rows] = await db.query(
            'CALL sp_anlook_change_catalog_order_status(?, ?, ?, ?, ?, ?, ?)',
            [userid, orderid, productid, status, time, payment, remark]
        );
        return rows[0] || [];
    },

    // ==================== DASHBOARD & ANALYTICS ====================

    async getDashboardData(userid, secret) {
        const [rows] = await db.query('CALL sp_anlook_dashboard_data(?, ?)', [userid, secret]);
        return rows[0] || [];
    },

    async getWhatsappAnalytics(userid, secret) {
        const [rows] = await db.query('CALL sp_anlook_get_whatsapp_analytics(?, ?)', [userid, secret]);
        return rows[0] || [];
    },

    async getDashboardAnalytics(userid, interval) {
        const [rows] = await db.query('CALL sp_anlook_get_dashboard_analytics(?, ?)', [userid, interval]);
        return rows[0] || [];
    },

    async getWhastappMessageAnalytics(userid) {
        const [rows] = await db.query('CALL sp_anlook_get_whatsapp_messages_analytics(?)', [userid]);
        return rows[0] || [];
    },

    async getWhatsappMessageAnalytics(userid) {
        return this.getWhastappMessageAnalytics(userid);
    },

    // ==================== CATALOG ITEMS ====================

    async insertCatalogItemUpload(req) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_catalog_item_upload(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [req.userid, req.title, req.description, req.availability, req.condition, req.price, req.link,
            req.image_link, req.brand, req.google_product_category, req.fb_product_category,
            req.quantity_to_sell_on_facebook, req.sale_price, req.sale_price_effective_date,
            req.item_group_id, req.gender, req.color, req.size, req.age_group, req.material,
            req.pattern, req.shipping, req.shipping_weight, req.videoUrl, req.videoTag, req.style]
        );
        return rows[0] || [];
    },

    async deleteCatalogItemUpload(req) {
        const [rows] = await db.query('CALL sp_anlook_delete_catalog_item_upload(?, ?)', [req.userid, req.itemId]);
        return rows[0] || [];
    },

    async getAllCatalogItemUpload(req) {
        const [rows] = await db.query('CALL sp_anlook_get_catalog_item_upload(?, ?)', [req.userid, req.secret]);
        return rows[0] || [];
    },

    // ==================== WHATSAPP LOGS ====================

    async getAllWhatsappLogs(userid, fromDate, toDate, page, offset) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_all_whatsapp_logs(?, ?, ?, ?, ?)',
            [userid, fromDate, toDate, page, offset]
        );
        return rows[0] || [];
    },

    async getAllWhatsappLogsV1(userid, campaignId, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_all_whatsapp_logs_v1(?, ?, ?)',
            [userid, campaignId, status]
        );
        return rows[0] || [];
    },

    async insertWhatsappLogs(userid, contact, messageStatus, messageId, product, category, campaign_id, template_name, actualStatus, error = '', errorCode = '', businessId = '', phoneNumberId = '') {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_whatsapp_logs(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, contact, messageStatus, messageId, product, category, campaign_id, template_name, actualStatus, error, errorCode, businessId, phoneNumberId]
        );
        return rows[0] || [];
    },

    async updateWhatsappLogs(userid, contact, messageStatus, messageId, error, messageType, errorCode) {
        let uId = userid, cNo = contact, mStatus = messageStatus, mId = messageId, err = error, mType = messageType, errCode = errorCode;
        // Support flexible calling: updateWhatsappLogs(wamid, status, errorInfo)
        if (typeof uId === 'string' && uId.startsWith('wamid.') && !mId) {
            mId = uId;
            mStatus = cNo;
            err = typeof err === 'object' ? JSON.stringify(err) : (err || '');
            uId = '';
            cNo = '';
        }
        const [rows] = await db.query(
            'CALL sp_anlook_update_whatsapp_logs(?, ?, ?, ?, ?, ?, ?)',
            [uId || '', cNo || '', mStatus || '', mId || '', err || '', mType || '', errCode || '']
        );
        return rows[0] || [];
    },

    async updateWhatsappLogsV1(userid, contact, messageStatus, messageId, error, messageType, errorCode) {
        let uId = userid, cNo = contact, mStatus = messageStatus, mId = messageId, err = error, mType = messageType, errCode = errorCode;
        // Support flexible calling: updateWhatsappLogsV1(wamid, status, recipientId, businessId, errorInfo)
        if (typeof uId === 'string' && uId.startsWith('wamid.') && !mId) {
            mId = uId;
            mStatus = cNo;
            err = typeof err === 'object' ? JSON.stringify(err) : (err || '');
            uId = '';
            cNo = '';
        }
        const [rows] = await db.query(
            'CALL sp_anlook_update_whatsapp_logs_v1(?, ?, ?, ?, ?, ?, ?)',
            [uId || '', cNo || '', mStatus || '', mId || '', err || '', mType || '', errCode || '']
        );
        return rows[0] || [];
    },

    /**
     * AA Task #12: Safe upsert and sticky status resolution for WhatsApp status webhooks.
     * Prevents status regression (read -> delivered -> sent) and ensures missing wamids
     * are inserted into aks_whatsapp_logs rather than silently dropped.
     */
    async upsertWhatsappLogStatus({
        businessId = '',
        contact = '',
        status = '',
        messageId = '',
        error = '',
        messageType = '',
        errorCode = '',
        phoneNumberId = '',
        wabaId = ''
    }) {
        if (!messageId) return { updated: false, inserted: false, effectiveStatus: status };

        const STATUS_RANK = {
            'accepted': 1,
            'submitted': 1,
            'sent': 2,
            'delivered': 3,
            'read': 4,
            'responded': 5
        };

        const normalizedIncoming = String(status || '').toLowerCase();
        const incomingRank = STATUS_RANK[normalizedIncoming] || 0;

        let effectiveStatus = status;
        let inserted = false;
        let updated = false;

        try {
            const [rows] = await db.query(
                'SELECT pk_log_id, status, actual_status, accepted, sent, delivered, `read`, failed, fk_user_id, business_acc_id FROM aks_whatsapp_logs WHERE message_id = ? LIMIT 1',
                [messageId]
            );

            if (rows && rows.length > 0) {
                const existing = rows[0];
                const normalizedExisting = String(existing.status || '').toLowerCase();
                const currentRank = STATUS_RANK[normalizedExisting] ||
                    (existing.read ? 4 : existing.delivered ? 3 : existing.sent ? 2 : existing.accepted ? 1 : 0);

                // Enforce sticky status: never regress read to delivered/sent, or delivered to sent
                if (currentRank > incomingRank && incomingRank > 0) {
                    effectiveStatus = existing.status || (existing.read ? 'read' : existing.delivered ? 'delivered' : existing.sent ? 'sent' : status);
                } else if (existing.read && normalizedIncoming !== 'read') {
                    effectiveStatus = 'read';
                } else if (existing.delivered && ['sent', 'accepted', 'submitted'].includes(normalizedIncoming)) {
                    effectiveStatus = 'delivered';
                }

                // Sticky bit flags: 1 never regresses to 0
                const shouldSetRead = (existing.read || normalizedIncoming === 'read') ? 1 : 0;
                const shouldSetDelivered = (existing.delivered || shouldSetRead || ['delivered', 'read'].includes(normalizedIncoming)) ? 1 : 0;
                const shouldSetSent = (existing.sent || shouldSetDelivered || ['sent', 'delivered', 'read'].includes(normalizedIncoming)) ? 1 : 0;
                const shouldSetFailed = (existing.failed || normalizedIncoming === 'failed') ? 1 : 0;

                await db.query(
                    `UPDATE aks_whatsapp_logs
                     SET status = ?, actual_status = ?, \`update\` = NOW(),
                         error = IF(? != '', ?, error), error_code = IF(? != '', ?, error_code),
                         message_category = IF(? != '', ?, message_category),
                         accepted = 1, sent = ?, delivered = ?, \`read\` = ?, failed = ?
                     WHERE message_id = ?`,
                    [
                        effectiveStatus, effectiveStatus,
                        error, error, errorCode, errorCode,
                        messageType, messageType,
                        shouldSetSent, shouldSetDelivered, shouldSetRead, shouldSetFailed,
                        messageId
                    ]
                );
                updated = true;
            } else {
                // Missing log row: perform safe insert so event is not silently dropped
                const isRead = normalizedIncoming === 'read' ? 1 : 0;
                const isDelivered = (isRead || ['delivered', 'read'].includes(normalizedIncoming)) ? 1 : 0;
                const isSent = (isDelivered || ['sent', 'delivered', 'read'].includes(normalizedIncoming)) ? 1 : 0;
                const isFailed = normalizedIncoming === 'failed' ? 1 : 0;

                await db.query(
                    `INSERT INTO aks_whatsapp_logs (
                        contact, status, actual_status, fk_user_id, indate, \`update\`,
                        message_id, product, category, message_category, business_acc_id, phone_no_id,
                        accepted, sent, delivered, \`read\`, failed, error, error_code
                    ) VALUES (?, ?, ?, ?, NOW(), NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        contact || '',
                        status,
                        status,
                        businessId || '',
                        messageId,
                        'whatsapp',
                        'MESSAGE',
                        messageType || 'marketing',
                        wabaId || '',
                        phoneNumberId || '',
                        1, // accepted
                        isSent,
                        isDelivered,
                        isRead,
                        isFailed,
                        error || '',
                        errorCode || ''
                    ]
                );
                inserted = true;
            }
        } catch (err) {
            console.error(`[WhatsappServices.upsertWhatsappLogStatus] Error for messageId ${messageId}:`, err.message);
        }

        return { effectiveStatus, inserted, updated };
    },

    // ==================== TEMPLATES ====================

    async getTemplateFromLibrary(userid, eventName) {
        const [rows] = await db.query('CALL sp_anlook_get_template_from_library(?, ?)', [userid, eventName]);
        return rows[0] || [];
    },

    async getLibraryTemplates(userid) {
        const [rows] = await db.query('CALL sp_anlook_get_library_templates(?)', [userid]);
        return rows[0] || [];
    },

    async getLibraryTemplatesV1(userid) {
        const [rows] = await db.query('CALL sp_anlook_get_library_templates_v1(?)', [userid]);
        return rows[0] || [];
    },

    async createLibraryTemplatesV1(userid, templateBody, templateImage, templateType, language, category) {
        // _userid VARCHAR(20) , _templateBody VARCHAR(200) , 
        // _templateImage VARCHAR(200) , _templateType VARCHAR(200) , _language VARCHAR(200) , _category  VARCHAR(200)
        const [rows] = await db.query('CALL sp_anlook_create_library_templates_v1(?,?,?,?,?,?)', [userid, templateBody, templateImage, templateType, language, category]);
        return rows[0] || [];
    },

    async saveWhatsappTemplate(userid, phoneNumberId, templateName, templateData) {
        const [rows] = await db.query(
            'CALL sp_anlook_save_whatsapp_template_v1(?, ?, ?, ?)',
            [userid, phoneNumberId, templateName, templateData]
        );
        return rows[0] || [];
    },

    // ==================== ORDERS ====================

    async getOrderDetails(orderid) {
        const [rows] = await db.query('CALL sp_anlook_get_order_details(?)', [orderid]);
        return rows[0] || [];
    },

    async setReceiptDetailsV1(orderid) {
        const [rows] = await db.query('CALL sp_anlook_order_send_receipt_details_v1(?)', [orderid]);
        return rows[0] || [];
    },

    async updateOrderType(messageId, type, p1 = '', p2 = '', p3 = '') {
        const [rows] = await db.query(
            'CALL sp_anlook_update_order_type(?, ?, ?, ?, ?)',
            [messageId, type, p1, p2, p3]
        );
        return rows[0] || [];
    },

    async updateCarNumberV1(userId, orderId, carNumber) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_car_number_v1(?, ?, ?)',
            [userId, orderId, carNumber]
        );
        return rows[0] || [];
    },

    async checkOrderingStatusV1(userId) {
        const [rows] = await db.query('CALL sp_anlook_check_ordering_status_v1(?)', [userId]);
        return rows[0] || [];
    },

    async deliveryDetailsV1(orderId, type, p1 = '', p2 = '', p3 = '') {
        const [rows] = await db.query(
            'CALL sp_anlook_order_delivery_details_v1(?, ?, ?, ?, ?)',
            [orderId, type, p1, p2, p3]
        );
        return rows[0] || [];
    },

    async placeOrderV1(orderId, type, p1 = '', p2 = '', p3 = '') {
        const [rows] = await db.query(
            'CALL sp_anlook_order_place_order_v1(?, ?, ?, ?, ?)',
            [orderId, type, p1, p2, p3]
        );
        return rows[0] || [];
    },

    async updateOrderTrackId(orderId, trackId, response) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_order_track_id(?, ?, ?)',
            [orderId, trackId, response]
        );
        return rows[0] || [];
    },

    async updateOrderTrackIdResponse(trackId, type, response) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_track_id_response(?, ?, ?)',
            [trackId, type, response]
        );
        return rows[0] || [];
    },

    async attachOrderTrackingId(orderid, trackId, type) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_attach_track_id(?, ?, ?)',
            [orderid, trackId, type]
        );
        return rows[0] || [];
    },

    async getOrderDetailsForDoordash(orderid) {
        const [rows] = await db.query('CALL sp_anlook_doordash_get_order_details(?)', [orderid]);
        return rows[0] || [];
    },

    // ==================== CONTACTS & USERS ====================

    async insertContactFromWhatsappResponse(userid, custMobile, custName) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_contact_from_response(?, ?, ?)',
            [userid, custMobile, custName]
        );
        return rows[0] || [];
    },

    async checkForBlockedUser(userid, mobile) {
        const [rows] = await db.query('CALL sp_anlook_check_wa_blocked_user(?, ?)', [userid, mobile]);
        return rows[0] || [];
    },

    // ==================== CATALOG STATUS ====================

    async getCatelogueStatus(userid) {
        const [rows] = await db.query('CALL sp_anlook_get_catalogue_status(?)', [userid]);
        return rows[0] || [];
    },

    async updateCatelogueStatus(userid, status) {
        const [rows] = await db.query('CALL sp_anlook_update_catalogue_status(?, ?)', [userid, status]);
        return rows[0] || [];
    },

    // ==================== CHAT LABELS & TEAM ====================

    async assignLabelToChat(userid, contactId, contactNumber, label) {
        const [rows] = await db.query(
            'CALL sp_anlook_assign_chat_label_to_whatsapp(?, ?, ?, ?)',
            [userid, contactId, contactNumber, label]
        );
        return rows[0] || [];
    },

    async getChatLabelsV1(userid) {
        const [rows] = await db.query('CALL sp_anlook_get_chat_labels(?)', [userid]);
        return rows[0] || [];
    },

    async assignTeamMemberToChat(userid, contactId, teamMemberId) {
        const [rows] = await db.query(
            'CALL sp_anlook_assign_user_to_whatsapp_chat(?, ?, ?)',
            [userid, contactId, teamMemberId]
        );
        return rows[0] || [];
    },

    // ==================== QR CODES ====================

    async getWhatsappQrCode(userid, qr) {
        const [rows] = await db.query('CALL sp_anlook_get_whatsapp_qr_code(?, ?)', [userid, qr]);
        return rows[0] || [];
    },

    async generateWhatsappQrCode(userid, qrLink, deepLink) {
        const [rows] = await db.query(
            'CALL sp_anlook_r_generate_qr_v1(?, ?, ?)',
            [userid, qrLink, deepLink]
        );
        return rows[0] || [];
    },

    // ==================== TABLES & RESERVATIONS ====================

    async reserveOrderTable(userid, contactNo, tableNo) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_reserve_table(?, ?, ?)',
            [userid, contactNo, tableNo]
        );
        return rows[0] || [];
    },

    // ==================== MESSAGE QUEUE ====================

    async getQueuedWhatsappMessages() {
        const [rows] = await db.query('CALL sp_anlook_get_all_queued_wa_messages()');
        return rows[0] || [];
    },

    async updateQueuedWhatsappMessages(messageId, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_queued_wa_messages(?, ?)',
            [messageId, status]
        );
        return rows[0] || [];
    },

    // ==================== MEDIA ====================

    async insertMedia(userid, mediaUrl, mediaId, mediaType, metaId, step) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_user_media(?, ?, ?, ?, ?, ?)',
            [userid, mediaUrl, mediaId, mediaType, metaId, step]
        );
        return rows[0] || [];
    },

    async getUploadedMedia(userid, page, offset) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_user_media(?, ?, ?)',
            [userid, page, offset]
        );
        return rows[0] || [];
    },

    async getUploadedMediaById(userid, mediaId) {
        const [rows] = await db.query('CALL sp_anlook_get_user_media_by_id(?, ?)', [userid, mediaId]);
        return rows[0] || [];
    },

    // ==================== STATUS LOGS ====================

    async getWhatsappMessagesStatusLogs(userid, interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign_messages_status(?, ?)',
            [userid, interval]
        );
        const logs = rows[0] || [];
        if (!logs || logs.length === 0) {
            return [];
        }

        try {
            const logIds = logs.map(l => l.id).filter(Boolean);
            if (logIds.length > 0) {
                const userPk = logs[0].userid;
                const chunkSize = 1000;
                const campaignInfoMap = new Map();

                for (let i = 0; i < logIds.length; i += chunkSize) {
                    const chunk = logIds.slice(i, i + chunkSize);
                    let queryStr = `SELECT l.pk_log_id, l.campaign_id, c.campaign_name
                         FROM aks_whatsapp_logs l
                         LEFT JOIN aks_user_campaign c ON c.pk_campaign_id = l.campaign_id AND c.fk_user_id = l.fk_user_id
                         WHERE l.pk_log_id IN (?)`;
                    const params = [chunk];
                    if (userPk) {
                        queryStr += ' AND l.fk_user_id = ?';
                        params.push(String(userPk));
                    }
                    const [enrichRows] = await db.query(queryStr, params);
                    for (const row of enrichRows) {
                        campaignInfoMap.set(row.pk_log_id, {
                            campaign_id: row.campaign_id || null,
                            campaign_name: row.campaign_name || null
                        });
                    }
                }

                for (const log of logs) {
                    const info = campaignInfoMap.get(log.id);
                    if (info) {
                        log.campaign_id = info.campaign_id;
                        log.campaign_name = info.campaign_name;
                    } else {
                        if (log.campaign_id === undefined) log.campaign_id = null;
                        if (log.campaign_name === undefined) log.campaign_name = null;
                    }
                }
            }
        } catch (enrichErr) {
            // Graceful fallback: ensure campaign_id / campaign_name fields exist even if enrichment query fails
            for (const log of logs) {
                if (log.campaign_id === undefined) log.campaign_id = null;
                if (log.campaign_name === undefined) log.campaign_name = null;
            }
        }

        return logs;
    },

    // ==================== WALLET & BILLING ====================

    async getParentWallet(userid) {
        const [rows] = await db.query('CALL sp_anlook_get_wallet_details_v1(?)', [userid]);
        return rows[0] || [];
    },

    async getBillingLedgerV1(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_billing_ledger_v1(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    // ==================== LANGUAGES ====================

    async getLanguagesV1(userid, secret) {
        const [rows] = await db.query('CALL sp_anlook_get_languages_v1(?, ?)', [userid, secret]);
        return rows[0] || [];
    },

    // ==================== MESSAGE COUNT ====================

    async orderMessagesCountV1(phoneNumberId, custMobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_count_order_messages_v1(?, ?)',
            [phoneNumberId, custMobile]
        );
        return rows[0] || [];
    },

    // =========================================================================
    // TASK #19: UNMATCHED STATUS WEBHOOK PERSISTENCE, REPLAY & RECONCILIATION
    // =========================================================================

    /**
     * Check if a WhatsApp message ID (wamid) exists in aks_whatsapp_logs (Task #19).
     * @param {string} wamid
     * @returns {Promise<boolean>}
     */
    async verifyWebhookWamidExists(wamid) {
        if (!wamid || typeof wamid !== 'string') return false;
        try {
            const trimmed = wamid.trim();
            if (!trimmed) return false;

            const col = await getWamidColumn();
            const [rows] = await db.query(
                `SELECT pk_log_id, status FROM aks_whatsapp_logs WHERE \`${col}\` = ? LIMIT 1`,
                [trimmed]
            );
            return Array.isArray(rows) && rows.length > 0;
        } catch (error) {
            console.warn('[WhatsappServices.verifyWebhookWamidExists] Error checking wamid:', error.message);
            return false;
        }
    },

    /**
     * Persist unmatched webhook status event to dead-letter JSONL file (Task #19).
     * Never throws.
     * @param {Object} eventData
     * @returns {Promise<Object|null>}
     */
    async recordUnmatchedWebhookEvent({ wamid, status, recipientId, businessId, timestamp, errorInfo, rawPayload }) {
        try {
            if (!wamid) return null;

            // Deduplicate recent identical wamid + status events within 10 seconds
            const dedupeKey = `${wamid}_${status || ''}`;
            const now = Date.now();
            if (recentUnmatchedEvents.has(dedupeKey)) {
                const recordedTime = recentUnmatchedEvents.get(dedupeKey);
                if (now - recordedTime < UNMATCHED_DEDUPE_TTL_MS) {
                    return null;
                }
            }
            recentUnmatchedEvents.set(dedupeKey, now);

            if (recentUnmatchedEvents.size > 2000) {
                for (const [k, v] of recentUnmatchedEvents.entries()) {
                    if (now - v >= UNMATCHED_DEDUPE_TTL_MS) recentUnmatchedEvents.delete(k);
                }
            }

            const logFilePath = process.env.UNMATCHED_WEBHOOK_LOG_PATH || path.join(process.cwd(), 'logs', 'unmatched_whatsapp_webhooks.jsonl');
            fs.mkdirSync(path.dirname(logFilePath), { recursive: true });

            const record = {
                id: `unm_${now}_${Math.random().toString(36).substring(2, 9)}`,
                wamid: String(wamid).trim(),
                status: String(status || '').toLowerCase(),
                recipientId: recipientId ? String(recipientId) : '',
                businessId: businessId ? String(businessId) : '',
                eventTimestamp: timestamp || null,
                recordedAt: new Date(now).toISOString(),
                attempts: 0,
                replayed: false,
                errorInfo: errorInfo || null,
                payload: rawPayload || null
            };

            // Structured logging via requestLogger or fallback
            try {
                if (requestLogger && typeof requestLogger.logRequest === 'function') {
                    requestLogger.logRequest(
                        CONTROLLER_NAME,
                        'whatsapp-webhook-unmatched-wamid',
                        businessId || 0,
                        '',
                        { wamid: record.wamid, status: record.status, recipientId: record.recipientId }
                    );
                } else {
                    console.warn(`[whatsapp-webhook-unmatched-wamid] Unmatched status event recorded: wamid=${record.wamid}, status=${record.status}`);
                }
            } catch (_) {}

            fs.appendFileSync(logFilePath, JSON.stringify(record) + '\n', 'utf8');
            return record;
        } catch (err) {
            console.error('[WhatsappServices.recordUnmatchedWebhookEvent] Error recording event:', err.message);
            return null;
        }
    },

    /**
     * Replay previously unmatched status webhook events against aks_whatsapp_logs (Task #19).
     * @param {Object} [options]
     * @param {number} [options.maxBatch=100]
     * @param {number} [options.maxAttempts=10]
     * @returns {Promise<{ totalChecked: number, replayedCount: number, stillUnmatchedCount: number, errorsCount: number }>}
     */
    async replayUnmatchedWebhookEvents({ maxBatch = 100, maxAttempts = 10 } = {}) {
        const result = { totalChecked: 0, replayedCount: 0, stillUnmatchedCount: 0, errorsCount: 0 };
        const logFilePath = process.env.UNMATCHED_WEBHOOK_LOG_PATH || path.join(process.cwd(), 'logs', 'unmatched_whatsapp_webhooks.jsonl');

        try {
            if (!fs.existsSync(logFilePath)) {
                return result;
            }

            const content = fs.readFileSync(logFilePath, 'utf8');
            if (!content || !content.trim()) {
                return result;
            }

            const lines = content.split('\n').filter(l => l.trim().length > 0);
            const allRecords = [];
            for (const line of lines) {
                try {
                    allRecords.push(JSON.parse(line));
                } catch (_) {}
            }

            let batchProcessed = 0;
            for (const record of allRecords) {
                if (record.replayed || record.abandoned) {
                    continue;
                }

                if (batchProcessed >= maxBatch) {
                    break;
                }

                result.totalChecked++;
                batchProcessed++;

                try {
                    const matched = await this.verifyWebhookWamidExists(record.wamid);
                    if (matched) {
                        const errorMsg = record.errorInfo?.message || (typeof record.errorInfo === 'string' ? record.errorInfo : '');
                        const errorCode = record.errorInfo?.code || '';

                        await this.updateWhatsappLogs(
                            record.businessId || '',
                            record.recipientId || '',
                            record.status,
                            record.wamid,
                            errorMsg,
                            '',
                            errorCode
                        );

                        await this.updateWhatsappLogsV1(
                            record.businessId || '',
                            record.recipientId || '',
                            record.status,
                            record.wamid,
                            errorMsg,
                            '',
                            errorCode
                        );

                        record.replayed = true;
                        record.replayedAt = new Date().toISOString();
                        result.replayedCount++;
                    } else {
                        record.attempts = (record.attempts || 0) + 1;
                        record.lastAttemptAt = new Date().toISOString();
                        if (record.attempts >= maxAttempts) {
                            record.abandoned = true;
                        }
                        result.stillUnmatchedCount++;
                    }
                } catch (recErr) {
                    record.attempts = (record.attempts || 0) + 1;
                    record.lastError = recErr.message;
                    result.errorsCount++;
                }
            }

            // Write back updated records atomically
            const tmpPath = `${logFilePath}.tmp.${Date.now()}`;
            const updatedContent = allRecords.map(r => JSON.stringify(r)).join('\n') + '\n';
            fs.writeFileSync(tmpPath, updatedContent, 'utf8');
            fs.renameSync(tmpPath, logFilePath);

            return result;
        } catch (err) {
            console.error('[WhatsappServices.replayUnmatchedWebhookEvents] Error replaying events:', err.message);
            result.errorsCount++;
            return result;
        }
    },

    /**
     * Fetch conversation analytics from Meta Graph API for a WABA (Task #19).
     * @param {string} businessAccId - Meta WABA ID
     * @param {string} accessToken - Meta access token
     * @param {number} startUnix - Start unix timestamp
     * @param {number} endUnix - End unix timestamp
     * @returns {Promise<{ totalConversations: number, cost: number, status: string, error?: string, raw?: any }>}
     */
    async getFacebookConversationAnalytics(businessAccId, accessToken, startUnix, endUnix) {
        if (!businessAccId || !accessToken) {
            return { totalConversations: 0, cost: 0, status: 'MISSING_CREDENTIALS', raw: null };
        }
        try {
            const url = `https://graph.facebook.com/v18.0/${businessAccId}/conversation_analytics?metric=conversation_cost_by_category&start=${startUnix}&end=${endUnix}&access_token=${accessToken}&granularity=DAILY`;
            const rawResponse = await whatsappUtils.whatsappTemplates(url, accessToken);
            const data = typeof rawResponse === 'string' ? JSON.parse(rawResponse) : rawResponse;

            let totalConversations = 0;
            let cost = 0;
            if (data?.data && Array.isArray(data.data)) {
                for (const item of data.data) {
                    if (item.data_points && Array.isArray(item.data_points)) {
                        for (const dp of item.data_points) {
                            totalConversations += Number(dp.conversation || dp.conversations || dp.count || 0);
                            cost += Number(dp.cost || 0);
                        }
                    }
                }
            }

            return {
                totalConversations,
                cost,
                status: 'SUCCESS',
                raw: data
            };
        } catch (err) {
            console.warn(`[WhatsappServices.getFacebookConversationAnalytics] Error for WABA ${businessAccId}:`, err.message);
            return {
                totalConversations: 0,
                cost: 0,
                status: 'TOKEN_OR_API_ERROR',
                error: err.message
            };
        }
    },

    /**
     * Nightly Meta vs. Local Analytics Reconciliation (Task #19).
     * Compares Meta Graph conversation_analytics against local aks_whatsapp_logs counts.
     * @param {Object} [options]
     * @param {number|string|null} [options.userId=null] - Optional specific user ID (pk_user_id or us_code)
     * @param {number} [options.lookbackDays=7] - Number of days to inspect (default 7)
     * @returns {Promise<{ window: Object, replaySummary: Object, merchantsChecked: number, discrepanciesFound: number, results: Array }>}
     */
    async reconcileMetaConversationAnalytics({ userId = null, lookbackDays = 7 } = {}) {
        // 1. First trigger replay of unmatched webhook events so any raced webhooks are applied first
        const replaySummary = await this.replayUnmatchedWebhookEvents({ maxBatch: 100 });

        // 2. Compute date window
        const lookback = Math.max(1, Number(lookbackDays) || 7);
        const endMs = Date.now();
        const startMs = endMs - (lookback * 24 * 60 * 60 * 1000);
        const startUnix = Math.floor(startMs / 1000);
        const endUnix = Math.floor(endMs / 1000);

        // 3. Resolve merchants to check
        let merchants = [];
        if (userId) {
            let pkId = userId;
            if (typeof userId === 'string' && isNaN(Number(userId))) {
                const [uRows] = await db.query('SELECT pk_user_id FROM aks_user_login WHERE us_code = ? LIMIT 1', [userId]);
                if (uRows.length > 0) pkId = uRows[0].pk_user_id;
            }
            const [credRows] = await db.query(
                `SELECT fk_user_id, business_acc_id, token, phone_no, phone_no_id 
                 FROM aks_whatsapp_credentials 
                 WHERE fk_user_id = ? AND business_acc_id IS NOT NULL AND business_acc_id != ''
                 LIMIT 1`,
                [Number(pkId)]
            );
            if (credRows.length > 0) {
                merchants = credRows;
            } else {
                merchants = [{ fk_user_id: Number(pkId), business_acc_id: null, token: null }];
            }
        } else {
            const [credRows] = await db.query(
                `SELECT DISTINCT c.fk_user_id, c.business_acc_id, c.token, c.phone_no, c.phone_no_id 
                 FROM aks_whatsapp_credentials c 
                 WHERE c.business_acc_id IS NOT NULL AND c.business_acc_id != '' 
                   AND (c.status = 'Y' OR c.status IS NULL)`
            );
            merchants = credRows || [];
        }

        const results = [];
        let discrepanciesFound = 0;

        for (const m of merchants) {
            try {
                // Query local counts in the exact window
                const [localRows] = await db.query(
                    `SELECT COUNT(*) AS totalLocalLogs,
                            SUM(CASE WHEN LOWER(status) IN ('delivered', 'read', 'responded') OR delivered = 1 OR \`read\` = 1 THEN 1 ELSE 0 END) AS localDeliveredCount,
                            SUM(CASE WHEN LOWER(status) = 'failed' OR failed = 1 THEN 1 ELSE 0 END) AS localFailedCount
                     FROM aks_whatsapp_logs
                     WHERE fk_user_id = ? AND indate >= FROM_UNIXTIME(?) AND indate <= FROM_UNIXTIME(?)`,
                    [m.fk_user_id, startUnix, endUnix]
                );

                const totalLocalLogs = Number(localRows[0]?.totalLocalLogs || 0);
                const localDeliveredCount = Number(localRows[0]?.localDeliveredCount || 0);
                const localFailedCount = Number(localRows[0]?.localFailedCount || 0);

                // Fetch Meta conversation analytics
                const metaResult = await this.getFacebookConversationAnalytics(
                    m.business_acc_id,
                    m.token,
                    startUnix,
                    endUnix
                );

                const metaCount = metaResult.totalConversations || 0;
                const delta = metaCount - localDeliveredCount;
                const absDelta = Math.abs(delta);

                let driftPct = 0;
                if (localDeliveredCount > 0) {
                    driftPct = Number(((absDelta / localDeliveredCount) * 100).toFixed(2));
                } else if (metaCount > 0) {
                    driftPct = 100.0;
                }

                const hasDiscrepancy = absDelta > 0;
                if (hasDiscrepancy) {
                    discrepanciesFound++;
                    try {
                        if (requestLogger && typeof requestLogger.logRequest === 'function') {
                            requestLogger.logRequest(
                                CONTROLLER_NAME,
                                'whatsapp-reconciliation-discrepancy',
                                m.fk_user_id,
                                '',
                                {
                                    wabaId: m.business_acc_id,
                                    metaCount,
                                    localDeliveredCount,
                                    delta,
                                    driftPct
                                }
                            );
                        } else {
                            console.warn(`[whatsapp-reconciliation-discrepancy] Merchant ${m.fk_user_id} (WABA: ${m.business_acc_id}) discrepancy: Meta=${metaCount}, Local=${localDeliveredCount}, Delta=${delta}, Drift=${driftPct}%`);
                        }
                    } catch (_) {}
                }

                results.push({
                    userId: m.fk_user_id,
                    businessAccId: m.business_acc_id || null,
                    local: {
                        totalLocalLogs,
                        deliveredCount: localDeliveredCount,
                        failedCount: localFailedCount
                    },
                    meta: {
                        status: metaResult.status,
                        conversations: metaCount,
                        cost: metaResult.cost || 0,
                        error: metaResult.error || null
                    },
                    reconciliation: {
                        delta,
                        driftPct,
                        hasDiscrepancy
                    }
                });
            } catch (mErr) {
                console.error(`[WhatsappServices.reconcileMetaConversationAnalytics] Error checking merchant ${m.fk_user_id}:`, mErr.message);
                results.push({
                    userId: m.fk_user_id,
                    businessAccId: m.business_acc_id || null,
                    error: mErr.message,
                    reconciliation: {
                        delta: 0,
                        driftPct: 0,
                        hasDiscrepancy: false
                    }
                });
            }
        }

        return {
            window: {
                lookbackDays: lookback,
                startDate: new Date(startMs).toISOString(),
                endDate: new Date(endMs).toISOString(),
                startUnix,
                endUnix
            },
            replaySummary,
            merchantsChecked: results.length,
            discrepanciesFound,
            results
        };
    }
};

module.exports = WhatsappServices;
