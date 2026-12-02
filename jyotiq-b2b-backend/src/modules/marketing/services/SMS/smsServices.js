/**
 * smsServices.js
 * Handles template CRUD (incl. bulk Excel import), Airtel DLT SMS dispatch,
 * single template execution, and logs.
 */
const db = require('../../config/db');
const axios = require('axios');

function normalizeRow(row) {
    if (!row) return null;
    return Object.fromEntries(
        Object.entries(row).map(([k, v]) => [k.toLowerCase(), v])
    );
}

function normalizeRows(rows) {
    return Array.isArray(rows) ? rows.map(normalizeRow) : [];
}

function interpolate(template, variables = {}) {
    if (!template) return '';
    return template.replace(/\{\{(\s*[\w.]+\s*)\}\}/g, (match, key) => {
        const trimmed = key.trim();
        return Object.prototype.hasOwnProperty.call(variables, trimmed)
            ? variables[trimmed]
            : match;
    });
}

function sanitizeMobileNumber(number) {
    if (!number) return '';
    return String(number).replace(/\D/g, '');
}

const SmsServices = {

    // ── Templates ────────────────────────────────────────────────────────────

    async createTemplate(userid, templateName, dltTemplateId, message, variables = [], messageType) {
        const [rows] = await db.query(
            'CALL sp_sms_template_create(?, ?, ?, ?, ?, ?)',
            [
                userid,
                templateName,
                dltTemplateId,
                message,
                JSON.stringify(Array.isArray(variables) ? variables : []),
                messageType || null
            ]
        );
        return normalizeRow((rows[0] || [])[0]);
    },

    /**
     * Bulk import templates parsed from DLT Excel file.
     * @param {string} userid - alphanumeric us_code
     * @param {Array} templates - [{ templateName, dltTemplateId, message, variables, messageType }]
     */
    async bulkCreateTemplates(userid, templates = []) {
        const payload = Array.isArray(templates)
            ? templates.map(t => ({
                templateName: t.templateName || t.template_name || '',
                dltTemplateId: t.dltTemplateId || t.dlt_template_id || '',
                message: t.message || '',
                variables: Array.isArray(t.variables) ? t.variables : [],
                messageType: t.messageType || t.message_type || 'SERVICE_IMPLICIT'
            }))
            : [];

        const [rows] = await db.query(
            'CALL sp_sms_template_bulk_create(?, ?)',
            [userid, JSON.stringify(payload)]
        );

        return normalizeRow((rows[0] || [])[0]);
    },

    async updateTemplate(templateId, userid, templateName, dltTemplateId, message, variables = [], messageType) {
        const [rows] = await db.query(
            'CALL sp_sms_template_update(?, ?, ?, ?, ?, ?, ?)',
            [
                templateId,
                userid,
                templateName,
                dltTemplateId,
                message,
                JSON.stringify(Array.isArray(variables) ? variables : []),
                messageType || null
            ]
        );
        return normalizeRow((rows[0] || [])[0]);
    },

    async listTemplates(userid) {
        const [rows] = await db.query(
            'CALL sp_sms_template_list(?)',
            [userid]
        );
        return normalizeRows(rows[0]);
    },

    async getTemplate(templateId, userid) {
        const [rows] = await db.query(
            'CALL sp_sms_template_get(?, ?)',
            [templateId, userid]
        );
        return normalizeRow((rows[0] || [])[0]);
    },

    async deleteTemplate(templateId, userid) {
        const [rows] = await db.query(
            'CALL sp_sms_template_delete(?, ?)',
            [templateId, userid]
        );
        return normalizeRow((rows[0] || [])[0]);
    },

    // ── Airtel SMS Dispatch ──────────────────────────────────────────────────

    /**
     * Send one SMS using Airtel IQ SMS API.
     * Dynamic: destinationAddress, dltTemplateId, messageType, message
     * Static from env: URL, auth, customerId, entityId, sourceAddress
     */
    async sendAirtelSms(dltTemplateId, destinationAddress, message, messageType) {
        try {
            const cleanNumber = sanitizeMobileNumber(destinationAddress);

            const response = await axios.post(
                process.env.AIRTEL_SMS_URL,
                {
                    customerId: process.env.AIRTEL_CUSTOMER_ID,
                    destinationAddress: [cleanNumber],
                    dltTemplateId: dltTemplateId,
                    entityId: process.env.AIRTEL_ENTITY_ID,
                    message: message,
                    messageType: messageType || 'SERVICE_IMPLICIT',
                    sourceAddress: process.env.AIRTEL_SOURCE_ADDRESS
                },
                {
                    headers: {
                        accept: 'application/json',
                        'content-type': 'application/json',
                        Authorization: process.env.AIRTEL_AUTH_HEADER
                    },
                    timeout: 30000
                }
            );

            return {
                success: true,
                data: response.data
            };
        } catch (err) {
            return {
                success: false,
                error:
                    err.response?.data?.message ||
                    (typeof err.response?.data === 'string'
                        ? err.response.data
                        : JSON.stringify(err.response?.data || {})) ||
                    err.message
            };
        }
    },

    // ── Execute Template ─────────────────────────────────────────────────────

    /**
     * Execute a saved template and send SMS to single recipient.
     * @param {string} userid - alphanumeric us_code
     * @param {number} templateId
     * @param {string} contactNumber
     * @param {string|null} contactName
     * @param {Object} variableValues
     */
    async executeTemplate(userid, templateId, contactNumber, contactName = null, variableValues = {}) {
        const cleanNumber = sanitizeMobileNumber(contactNumber);

        if (!cleanNumber) {
            return { success: false, error: 'Invalid contact number' };
        }

        const template = await SmsServices.getTemplate(templateId, userid);
        if (!template) {
            return { success: false, error: 'Template not found or access denied' };
        }

        const renderedMessage = interpolate(
            template.message,
            variableValues && typeof variableValues === 'object' ? variableValues : {}
        );

        let status = 'sent';
        let errorMessage = null;
        let providerResponse = null;

        const result = await SmsServices.sendAirtelSms(
            template.dlt_template_id,
            cleanNumber,
            renderedMessage,
            template.message_type || 'SERVICE_IMPLICIT'
        );

        if (result.success) {
            providerResponse = result.data;
        } else {
            status = 'failed';
            errorMessage = result.error || 'SMS sending failed';
        }

        await SmsServices.insertLog(
            userid,
            null,
            templateId,
            cleanNumber,
            contactName || null,
            template.dlt_template_id,
            renderedMessage,
            template.message_type || 'SERVICE_IMPLICIT',
            status,
            errorMessage
        );

        if (status === 'sent') {
            return {
                success: true,
                providerResponse
            };
        }

        return {
            success: false,
            error: errorMessage
        };
    },

    // ── Logs ─────────────────────────────────────────────────────────────────

    async insertLog(
        userid,
        campaignId,
        templateId,
        contactNumber,
        contactName,
        dltTemplateId,
        message,
        messageType,
        status,
        errorMessage
    ) {
        await db.query(
            'CALL sp_sms_log_insert(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                userid,
                campaignId || null,
                templateId || null,
                sanitizeMobileNumber(contactNumber),
                contactName || null,
                dltTemplateId || null,
                message || null,
                messageType || null,
                status,
                errorMessage || null
            ]
        );
    },

    async getSendLogs(userid, limit = 50, offset = 0) {
        const [rows] = await db.query(
            'CALL sp_sms_log_list(?, ?, ?)',
            [userid, Number(limit) || 50, Number(offset) || 0]
        );
        return normalizeRows(rows[0]);
    }
};

module.exports = SmsServices;