/**
 * EmailServices
 * Handles SMTP config persistence, template CRUD, template execution, and email dispatch.
 */

const db = require('../../config/db');
const nodemailer = require('nodemailer');
const { encodeHtmlNonLatin, decodeHtmlNonLatin } = require('../../utils/emojiUtility');

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Replace {{variable}} placeholders in a string with provided values.
 * @param {string} template  - raw string containing {{varName}} tokens
 * @param {Object} variables - key-value map of variable replacements
 * @returns {string}
 */
function interpolate(template, variables = {}) {
    return template.replace(/\{\{(\s*[\w.]+\s*)\}\}/g, (match, key) => {
        const trimmed = key.trim();
        return Object.prototype.hasOwnProperty.call(variables, trimmed)
            ? variables[trimmed]
            : match; // leave unreplaced tokens intact so callers can detect missing vars
    });
}

/**
 * Build a nodemailer transporter from a DB smtp config row.
 * @param {Object} cfg - row from email_smtp_config
 * @returns {import('nodemailer').Transporter}
 */
function buildTransporter(cfg) {
    return nodemailer.createTransport({
        host: cfg.smtp_host,
        port: cfg.smtp_port,
        secure: Boolean(cfg.use_ssl), // true → SSL/TLS (465), false → STARTTLS
        auth: {
            user: cfg.smtp_user,
            pass: cfg.smtp_password,
        },
        tls: { rejectUnauthorized: false },
    });
}

// ── EmailServices object ───────────────────────────────────────────────────────

const EmailServices = {

    // ── SMTP Configuration ─────────────────────────────────────────────────────

    async saveSmtpConfig(userid, smtpHost, smtpPort, smtpUser, smtpPassword, fromName, fromEmail, useSsl) {
        const [rows] = await db.query(
            'CALL sp_email_smtp_save(?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, smtpHost, smtpPort, smtpUser, smtpPassword, fromName, fromEmail, useSsl ? 1 : 0]
        );

        return rows[0]?.[0] || [];
    },

    async getSmtpConfig(userid) {
        const [rows] = await db.query('CALL sp_email_smtp_get(?)', [userid]);
        return (rows[0] || [])[0] || null;
    },

    // ── Email Templates ────────────────────────────────────────────────────────

    /**
     * Create a new email template.
     * @param {number}   userid
     * @param {string}   templateName
     * @param {string}   subject        - may contain {{variables}}
     * @param {string}   bodyHtml       - HTML body with {{variables}}
     * @param {string[]} variables      - declared variable names e.g. ['name', 'order_id']
     */
    async createTemplate(userid, templateName, subject, bodyHtml, variables = []) {
        const safeHtml = encodeHtmlNonLatin(bodyHtml);
        const safeSubject = encodeHtmlNonLatin(subject);

        const [rows] = await db.query(
            'CALL sp_email_template_create(?, ?, ?, ?, ?)',
            [userid, templateName, safeSubject, safeHtml, JSON.stringify(variables)]
        );
        return (rows[0] || [])[0] || {};
    },

    async updateTemplate(templateId, userid, templateName, subject, bodyHtml, variables = []) {
        const safeHtml = encodeHtmlNonLatin(bodyHtml);
        const safeSubject = encodeHtmlNonLatin(subject);

        const [rows] = await db.query(
            'CALL sp_email_template_update(?, ?, ?, ?, ?, ?)',
            [templateId, userid, templateName, safeSubject, safeHtml, JSON.stringify(variables)]
        );
        return (rows[0] || [])[0] || {};
    },

    async listTemplates(userid) {
        const [rows] = await db.query('CALL sp_email_template_list(?)', [userid]);
        const templates = rows[0] || [];
        return templates.map(t => ({
            ...t,
            subject: decodeHtmlNonLatin(t.subject),
            body_html: decodeHtmlNonLatin(t.body_html),
        }));
    },

    async getTemplate(templateId, userid) {
        const [rows] = await db.query('CALL sp_email_template_get(?, ?)', [templateId, userid]);
        const t = (rows[0] || [])[0];
        if (!t) return null;

        return {
            ...t,
            subject: decodeHtmlNonLatin(t.subject),
            body_html: decodeHtmlNonLatin(t.body_html),
        };
    },

    async deleteTemplate(templateId, userid) {
        const [rows] = await db.query('CALL sp_email_template_delete(?, ?)', [templateId, userid]);
        return (rows[0] || [])[0] || {};
    },

    // ── Execute Template & Send Email ──────────────────────────────────────────

    /**
     * Execute a template: interpolate variables then send via user's SMTP config.
     *
     * @param {number} userid
     * @param {number} templateId
     * @param {string} toEmail          - recipient email address
     * @param {string} toName           - recipient display name (optional)
     * @param {Object} variableValues   - { varName: 'value', ... }
     */
    async executeTemplate(userid, templateId, toEmail, toName, variableValues = {}) {
        const smtpConfig = await EmailServices.getSmtpConfig(userid);
        if (!smtpConfig) {
            return { success: false, error: 'SMTP configuration not found for this user' };
        }

        const template = await EmailServices.getTemplate(templateId, userid);
        if (!template) {
            return { success: false, error: 'Template not found or access denied' };
        }

        console.log(JSON.stringify(template));
        console.log(JSON.stringify(variableValues));

        const renderedSubject = interpolate(template.subject, variableValues);
        const renderedBody = interpolate(template.body_html, variableValues);

        console.log(renderedBody);
        console.log(smtpConfig);


        const transporter = buildTransporter(smtpConfig);
        const fromLabel = smtpConfig.smtp_from_name
            ? `"${smtpConfig.smtp_from_name}" <${smtpConfig.smtp_from_email}>`
            : smtpConfig.smtp_from_email;
        const toLabel = toName ? `"${toName}" <${toEmail}>` : toEmail;

        let status = 'sent';
        let errorMsg = null;
        let messageId = null;

        try {
            const info = await transporter.sendMail({
                from: fromLabel,
                to: toLabel,
                subject: renderedSubject,
                html: renderedBody,
            });
            messageId = info.messageId;
        } catch (err) {
            status = 'failed';
            errorMsg = err.message;
            console.log(err);

        }

        await db.query(
            'CALL sp_email_log_insert(?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, templateId, toEmail, toName || null, renderedSubject,
                JSON.stringify(variableValues), status, errorMsg]
        );

        return status === 'sent'
            ? { success: true, messageId }
            : { success: false, error: errorMsg };
    },

    /**
     * Send a raw (non-template) email using user's stored SMTP config.
     */
    async sendRawEmail(userid, toEmail, toName, subject, bodyHtml) {
        const smtpConfig = await EmailServices.getSmtpConfig(userid);
        if (!smtpConfig) {
            return { success: false, error: 'SMTP configuration not found for this user' };
        }

        const transporter = buildTransporter(smtpConfig);
        const fromLabel = smtpConfig.smtp_from_name
            ? `"${smtpConfig.smtp_from_name}" <${smtpConfig.smtp_from_email}>`
            : smtpConfig.smtp_from_email;
        const toLabel = toName ? `"${toName}" <${toEmail}>` : toEmail;

        let status = 'sent';
        let errorMsg = null;
        let messageId = null;

        try {
            const info = await transporter.sendMail({ from: fromLabel, to: toLabel, subject, html: bodyHtml });
            messageId = info.messageId;
        } catch (err) {
            status = 'failed';
            errorMsg = err.message;
        }

        await db.query(
            'CALL sp_email_log_insert(?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, null, toEmail, toName || null, subject, null, status, errorMsg]
        );

        return status === 'sent'
            ? { success: true, messageId }
            : { success: false, error: errorMsg };
    },

    // ── Send Log ───────────────────────────────────────────────────────────────

    async getSendLogs(userid, limit = 50, offset = 0) {
        const [rows] = await db.query('CALL sp_email_log_list(?, ?, ?)', [userid, limit, offset]);
        return rows[0] || [];
    },

    /**
     * Resolve aks_user_login.pk_user_id from us_code or pk id.
     */
    async resolveUserPk(userid) {
        const [rows] = await db.query(
            'SELECT pk_user_id FROM aks_user_login WHERE pk_user_id = ? OR us_code = ? LIMIT 1',
            [userid, userid]
        );
        return rows[0]?.pk_user_id || null;
    },

    /**
     * Get emails sent to a particular recipient address for this merchant.
     * Combines transactional send log + campaign recipient rows.
     *
     * @param {string|number} userid
     * @param {string} email
     * @param {object} options
     * @param {number} [options.limit=50]
     * @param {number} [options.offset=0]
     * @param {boolean} [options.includeCampaigns=true]
     * @param {string} [options.status] - optional filter: sent|failed|pending
     */
    async getEmailsByRecipient(userid, email, options = {}) {
        const pkId = await EmailServices.resolveUserPk(userid);
        if (!pkId) {
            return { userFound: false, email: null, transactional: [], campaigns: [], total: 0 };
        }

        const recipientEmail = String(email || '').trim().toLowerCase();
        if (!recipientEmail) {
            return { userFound: true, email: recipientEmail, transactional: [], campaigns: [], total: 0 };
        }

        const limit = Math.min(Math.max(Number(options.limit) || 50, 1), 500);
        const offset = Math.max(Number(options.offset) || 0, 0);
        const includeCampaigns = options.includeCampaigns !== false;
        const statusFilter = options.status ? String(options.status).toLowerCase() : null;

        const logParams = [pkId, recipientEmail];
        let logSql = `
            SELECT
                l.id,
                l.template_id,
                t.template_name,
                l.recipient_email,
                l.recipient_name,
                l.subject,
                l.status,
                l.error_message,
                l.sent_at,
                'transactional' AS source
            FROM email_send_log l
            LEFT JOIN email_templates t ON t.id = l.template_id
            WHERE l.userid = ?
              AND LOWER(l.recipient_email) = ?
        `;
        if (statusFilter && ['sent', 'failed'].includes(statusFilter)) {
            logSql += ' AND l.status = ?';
            logParams.push(statusFilter);
        }
        logSql += ' ORDER BY l.sent_at DESC LIMIT ? OFFSET ?';
        logParams.push(limit, offset);

        const [transactional] = await db.query(logSql, logParams);

        let campaigns = [];
        if (includeCampaigns) {
            const campaignParams = [pkId, recipientEmail];
            let campaignSql = `
                SELECT
                    r.id,
                    r.campaign_id,
                    c.campaign_name,
                    c.template_id,
                    t.template_name,
                    r.email AS recipient_email,
                    r.name AS recipient_name,
                    r.status,
                    r.error_message,
                    r.sent_at,
                    r.opened_at,
                    r.open_count,
                    r.clicked_at,
                    r.click_count,
                    r.created_at,
                    'campaign' AS source
                FROM email_campaign_recipients r
                INNER JOIN email_campaigns c ON c.id = r.campaign_id
                LEFT JOIN email_templates t ON t.id = c.template_id
                WHERE r.userid = ?
                  AND LOWER(r.email) = ?
            `;
            if (statusFilter && ['pending', 'sent', 'failed'].includes(statusFilter)) {
                campaignSql += ' AND r.status = ?';
                campaignParams.push(statusFilter);
            }
            campaignSql += ' ORDER BY COALESCE(r.sent_at, r.created_at) DESC LIMIT ? OFFSET ?';
            campaignParams.push(limit, offset);

            const [campaignRows] = await db.query(campaignSql, campaignParams);
            campaigns = campaignRows || [];
        }

        // Counts (independent of pagination)
        const [[logCountRow]] = await db.query(
            `SELECT COUNT(*) AS cnt
               FROM email_send_log
              WHERE userid = ? AND LOWER(recipient_email) = ?`,
            [pkId, recipientEmail]
        );
        const [[campaignCountRow]] = includeCampaigns
            ? await db.query(
                `SELECT COUNT(*) AS cnt
                   FROM email_campaign_recipients
                  WHERE userid = ? AND LOWER(email) = ?`,
                [pkId, recipientEmail]
            )
            : [[{ cnt: 0 }]];

        return {
            userFound: true,
            email: recipientEmail,
            transactional: transactional || [],
            campaigns,
            totals: {
                transactional: Number(logCountRow?.cnt || 0),
                campaigns: Number(campaignCountRow?.cnt || 0),
                all: Number(logCountRow?.cnt || 0) + Number(campaignCountRow?.cnt || 0)
            },
            pagination: { limit, offset }
        };
    },
};

module.exports = EmailServices;