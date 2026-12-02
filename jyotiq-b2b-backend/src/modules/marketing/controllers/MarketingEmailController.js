const express       = require('express');
const router        = express.Router();
const EmailServices = require('../services/Email/emailServices');
const EmailCampaignServices = require('../services/Email/emailCampaignServices');
const { getClientIp }  = require('../config/authMiddleware');
const requestLogger    = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingEmailController';

// ─────────────────────────────────────────────────────────────────────────────
//  SMTP CONFIG
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /email/smtp/save
 * Body: { userid, smtpHost, smtpPort, smtpUser, smtpPassword, fromName, fromEmail, useSsl }
 */
router.post('/smtp/save', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to save SMTP configuration', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'smtp/save', userId, ipAddress, req.body);

        const { userid, smtpHost, smtpPort, smtpUser, smtpPassword, fromName, fromEmail, useSsl } = req.body;

        if (!userid || !smtpHost || !smtpPort || !smtpUser || !smtpPassword || !fromEmail) {
            response.responseMessage = 'Invalid request: userid, smtpHost, smtpPort, smtpUser, smtpPassword and fromEmail are required';
            return res.status(200).json(response);
        }

        const result = await EmailServices.saveSmtpConfig(
            userid, smtpHost, Number(smtpPort), smtpUser, smtpPassword,
            fromName || null, fromEmail, useSsl ? 1 : 0
        );

        console.log(result);
        

        if (result && result.status === 'SUCCESS') {
            response.responseCode    = '00';
            response.responseMessage = result.message || 'SMTP configuration saved successfully';
            response.response        = result;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'smtp/save', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /email/smtp/get
 * Body: { userid }
 */
router.post('/smtp/get', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'SMTP configuration not found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'smtp/get', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const config = await EmailServices.getSmtpConfig(req.body.userid);
        if (config) {
            delete config.smtp_password; // never return password to client
            response.responseCode    = '00';
            response.responseMessage = 'SMTP configuration fetched successfully';
            response.response        = config;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'smtp/get', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ─────────────────────────────────────────────────────────────────────────────
//  EMAIL TEMPLATES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /email/template/create
 * Body: { userid, templateName, subject, bodyHtml, variables[] }
 *
 * Example bodyHtml:
 *   "<p>Hello {{name}}, your order {{order_id}} is confirmed.</p>"
 * Example variables:
 *   ["name", "order_id"]
 */
router.post('/template/create', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to create template', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'template/create', userId, ipAddress, req.body);

        const { userid, templateName, subject, bodyHtml, variables } = req.body;

        if (!userid || !templateName || !subject || !bodyHtml) {
            response.responseMessage = 'Invalid request: userid, templateName, subject and bodyHtml are required';
            return res.status(200).json(response);
        }

        const result = await EmailServices.createTemplate(
            userid, templateName, subject, bodyHtml,
            Array.isArray(variables) ? variables : []
        );

        if (result && result.status === 'SUCCESS') {
            response.responseCode    = '00';
            response.responseMessage = result.message || 'Template created successfully';
            response.response        = { templateId: result.template_id };
        } else if (result && result.message) {
            response.responseMessage = result.message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'template/create', userId, ipAddress, error);
        if (error && error.message) {
            response.responseMessage = `Failed to create template: ${error.message}`;
        }
        return res.status(200).json(response);
    }
});

/**
 * POST /email/template/update
 * Body: { userid, templateId, templateName, subject, bodyHtml, variables[] }
 */
router.post('/template/update', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to update template', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'template/update', userId, ipAddress, req.body);

        const { userid, templateId, templateName, subject, bodyHtml, variables } = req.body;

        if (!userid || !templateId || !templateName || !subject || !bodyHtml) {
            response.responseMessage = 'Invalid request: userid, templateId, templateName, subject and bodyHtml are required';
            return res.status(200).json(response);
        }

        const result = await EmailServices.updateTemplate(
            templateId, userid, templateName, subject, bodyHtml,
            Array.isArray(variables) ? variables : []
        );

        if (result && result.status === 'SUCCESS') {
            response.responseCode    = '00';
            response.responseMessage = result.message || 'Template updated successfully';
            response.response        = { templateId: result.template_id };
        } else if (result && result.status === 'NOT_FOUND') {
            response.responseMessage = result.message || 'Template not found or access denied';
        } else if (result && result.message) {
            response.responseMessage = result.message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'template/update', userId, ipAddress, error);
        if (error && error.message) {
            response.responseMessage = `Failed to update template: ${error.message}`;
        }
        return res.status(200).json(response);
    }
});

/**
 * POST /email/template/list
 * Body: { userid }
 */
router.post('/template/list', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No templates found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'template/list', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const templates = await EmailServices.listTemplates(req.body.userid);
        if (templates.length > 0) {
            response.responseCode    = '00';
            response.responseMessage = 'Templates fetched successfully';
            response.response        = templates;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'template/list', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /email/template/get
 * Body: { userid, templateId }
 */
router.post('/template/get', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Template not found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'template/get', userId, ipAddress, req.body);

        const { userid, templateId } = req.body;
        if (!userid || !templateId) {
            response.responseMessage = 'Invalid request: userid and templateId are required';
            return res.status(200).json(response);
        }

        const template = await EmailServices.getTemplate(templateId, userid);
        if (template) {
            response.responseCode    = '00';
            response.responseMessage = 'Template fetched successfully';
            response.response        = template;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'template/get', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /email/template/delete
 * Body: { userid, templateId }
 */
router.post('/template/delete', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to delete template', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'template/delete', userId, ipAddress, req.body);

        const { userid, templateId } = req.body;
        if (!userid || !templateId) {
            response.responseMessage = 'Invalid request: userid and templateId are required';
            return res.status(200).json(response);
        }

        const result = await EmailServices.deleteTemplate(templateId, userid);
        if (result && result.status === 'SUCCESS') {
            response.responseCode    = '00';
            response.responseMessage = result.message || 'Template deleted successfully';
        } else if (result && result.status === 'NOT_FOUND') {
            response.responseMessage = result.message || 'Template not found or access denied';
        } else if (result && result.message) {
            response.responseMessage = result.message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'template/delete', userId, ipAddress, error);
        if (error && error.message) {
            response.responseMessage = `Failed to delete template: ${error.message}`;
        }
        return res.status(200).json(response);
    }
});

// ─────────────────────────────────────────────────────────────────────────────
//  SEND EMAIL
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /email/send/template
 * Execute a saved template and dispatch the email.
 *
 * Body:
 * {
 *   userid     : 1,
 *   templateId : 5,
 *   toEmail    : "customer@example.com",
 *   toName     : "John Doe",            // optional
 *   variables  : {
 *     "name"     : "John Doe",
 *     "order_id" : "ORD-20240523"
 *   }
 * }
 */
router.post('/send/template', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to send email', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    console.log(ipAddress);
    

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'send/template', userId, ipAddress, req.body);

        const { userid, templateId, toEmail, toName, variables } = req.body;

        if (!userid || !templateId || !toEmail) {
            response.responseMessage = 'Invalid request: userid, templateId and toEmail are required';
            return res.status(200).json(response);
        }

        const result = await EmailServices.executeTemplate(
            userid, templateId, toEmail, toName || null,
            variables && typeof variables === 'object' ? variables : {}
        );

        if (result.success) {
            response.responseCode    = '00';
            response.responseMessage = 'Email sent successfully';
            response.response        = { messageId: result.messageId };
        } else {
            response.responseMessage = result.error || 'Email sending failed';
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'send/template', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /email/send/raw
 * Send a one-off email (no template) using user's stored SMTP config.
 * Body: { userid, toEmail, toName, subject, bodyHtml }
 */
router.post('/send/raw', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to send email', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'send/raw', userId, ipAddress, req.body);

        const { userid, toEmail, toName, subject, bodyHtml } = req.body;

        if (!userid || !toEmail || !subject || !bodyHtml) {
            response.responseMessage = 'Invalid request: userid, toEmail, subject and bodyHtml are required';
            return res.status(200).json(response);
        }

        const result = await EmailServices.sendRawEmail(userid, toEmail, toName || null, subject, bodyHtml);

        if (result.success) {
            response.responseCode    = '00';
            response.responseMessage = 'Email sent successfully';
            response.response        = { messageId: result.messageId };
        } else {
            response.responseMessage = result.error || 'Email sending failed';
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'send/raw', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ─────────────────────────────────────────────────────────────────────────────
//  SEND LOGS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /email/logs
 * Body: { userid, limit, offset }
 */
router.post('/logs', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No logs found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'logs', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const limit  = Number(req.body.limit)  || 50;
        const offset = Number(req.body.offset) || 0;

        const logs = await EmailServices.getSendLogs(req.body.userid, limit, offset);
        if (logs.length > 0) {
            response.responseCode    = '00';
            response.responseMessage = 'Logs fetched successfully';
            response.response        = logs;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'logs', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /api/Email/logs/byEmail
 * Body: {
 *   userid,
 *   email,                 // recipient mail id
 *   limit?, offset?,
 *   includeCampaigns?,     // default true
 *   status?                // optional: sent|failed|pending
 * }
 *
 * Returns transactional send-log rows + campaign emails sent to that address.
 */
router.post('/logs/byEmail', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No emails found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'logs/byEmail', userId, ipAddress, req.body);

        const userid = req.body?.userid || req.body?.us_code;
        const email = req.body?.email || req.body?.recipientEmail || req.body?.toEmail;

        if (!userid || !email) {
            response.responseMessage = 'Invalid request: userid and email are required';
            return res.status(200).json(response);
        }

        const result = await EmailServices.getEmailsByRecipient(userid, email, {
            limit: req.body.limit,
            offset: req.body.offset,
            includeCampaigns: req.body.includeCampaigns,
            status: req.body.status
        });

        if (!result.userFound) {
            response.responseMessage = 'User not found';
            return res.status(200).json(response);
        }

        const hasRows =
            (result.transactional && result.transactional.length > 0) ||
            (result.campaigns && result.campaigns.length > 0);

        response.responseCode = '00';
        response.responseMessage = hasRows
            ? 'Emails fetched successfully'
            : 'No emails found for this address';
        response.response = result;
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'logs/byEmail', userId, ipAddress, error);
        response.responseMessage = error.message || 'Failed to fetch emails';
        return res.status(200).json(response);
    }
});

// ─────────────────────────────────────────────────────────────────────────────
//  EMAIL CAMPAIGNS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/Email/campaign/create
 * Body:
 * {
 *   userid        : 1,
 *   campaignName  : "May Promo",
 *   templateId    : 5,
 *   scheduleType  : "instant" | "scheduled",
 *   scheduledAt   : "2026-05-26T10:00:00",   // only for scheduled
 *   variables     : { "promo_code": "SAVE20" }, // static vars for all recipients
 *   recipients    : [
 *     { email: "a@x.com", name: "Alice", variables: { "name": "Alice" } },
 *     { email: "b@x.com", name: "Bob",   variables: { "name": "Bob"   } }
 *   ]
 * }
 */
router.post('/campaign/create', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to create campaign', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'campaign/create', userId, ipAddress, req.body);

        const { userid, campaignName, templateId, scheduleType, scheduledAt, variables, recipients } = req.body;

        if (!userid || !campaignName || !templateId || !scheduleType) {
            response.responseMessage = 'Invalid request: userid, campaignName, templateId and scheduleType are required';
            return res.status(200).json(response);
        }

        if (scheduleType === 'scheduled') {
            if (!scheduledAt) {
                response.responseMessage = 'scheduledAt is required when scheduleType is "scheduled"';
                return res.status(200).json(response);
            }
            const when = new Date(scheduledAt);
            if (isNaN(when.getTime())) {
                response.responseMessage = 'scheduledAt is not a valid date/time';
                return res.status(200).json(response);
            }
            // Reject clearly-past times — otherwise a "scheduled" campaign fires
            // instantly on the next poller tick as a surprise blast.
            if (when.getTime() < Date.now() - 2 * 60 * 1000) {
                response.responseMessage = 'scheduledAt must be a future time';
                return res.status(200).json(response);
            }
        }

        if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
            response.responseMessage = 'At least one recipient is required';
            return res.status(200).json(response);
        }

        // 1. Create campaign
        const campaign = await EmailCampaignServices.createCampaign(
            userid, campaignName, templateId, scheduleType,
            scheduledAt || null, variables || {}
        );

        if (!campaign || campaign.status !== 'SUCCESS') {
            response.responseMessage = 'Something went wrong , Failed to create campaign';
            return res.status(200).json(response);
        }

        const campaignId = campaign.campaign_id;

        // 2. Bulk add recipients
        await EmailCampaignServices.addRecipientsBulk(campaignId, userid, recipients);

        // 3. Execute immediately if instant, else queue for scheduler
        if (scheduleType === 'instant') {
            // Fire and forget — don't block the API response
            EmailCampaignServices.executeCampaign(campaignId, userid)
                .catch(err => console.error(`[Campaign] Execution error id=${campaignId}:`, err.message));

            response.responseCode    = '00';
            response.responseMessage = 'Campaign created and dispatch started';
            response.response        = { campaignId, status: 'running' };
        } else {
            // Mark as queued — cron will pick it up at scheduledAt time
            await EmailCampaignServices.updateStatus(campaignId, userid, 'queued');
            response.responseCode    = '00';
            response.responseMessage = 'Campaign created and scheduled';
            response.response        = { campaignId, status: 'queued', scheduledAt };
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/create', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /api/Email/campaign/list
 * Body: { userid, limit, offset }
 */
router.post('/campaign/list', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No campaigns found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'campaign/list', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const limit  = Number(req.body.limit)  || 20;
        const offset = Number(req.body.offset) || 0;

        const campaigns = await EmailCampaignServices.listCampaigns(req.body.userid, limit, offset);
        if (campaigns.length > 0) {
            response.responseCode    = '00';
            response.responseMessage = 'Campaigns fetched successfully';
            response.response        = campaigns;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/list', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /api/Email/campaign/get
 * Body: { userid, campaignId }
 */
router.post('/campaign/get', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Campaign not found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'campaign/get', userId, ipAddress, req.body);

        const { userid, campaignId } = req.body;
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }

        const campaign = await EmailCampaignServices.getCampaign(campaignId, userid);
        if (campaign) {
            response.responseCode    = '00';
            response.responseMessage = 'Campaign fetched successfully';
            response.response        = campaign;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/get', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /api/Email/campaign/recipients
 * Body: { userid, campaignId, limit, offset }
 */
router.post('/campaign/recipients', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No recipients found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'campaign/recipients', userId, ipAddress, req.body);

        const { userid, campaignId } = req.body;
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }

        const limit  = Number(req.body.limit)  || 100;
        const offset = Number(req.body.offset) || 0;

        const recipients = await EmailCampaignServices.getCampaignRecipients(campaignId, userid, limit, offset);
        if (recipients.length > 0) {
            response.responseCode    = '00';
            response.responseMessage = 'Recipients fetched successfully';
            response.response        = recipients;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/recipients', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /api/Email/campaign/cancel
 * Body: { userid, campaignId }
 */
router.post('/campaign/cancel', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to cancel campaign', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'campaign/cancel', userId, ipAddress, req.body);

        const { userid, campaignId } = req.body;
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }

        const result = await EmailCampaignServices.cancelCampaign(campaignId, userid);
        if (result && result.status === 'SUCCESS') {
            response.responseCode    = '00';
            response.responseMessage = result.message || 'Campaign cancelled successfully';
        } else {
            response.responseMessage = result?.message || 'Failed to cancel campaign';
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/cancel', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /api/Email/campaign/delete
 * Body: { userid, campaignId }
 */
router.post('/campaign/delete', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to delete campaign', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'campaign/delete', userId, ipAddress, req.body);

        const { userid, campaignId } = req.body;
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }

        const result = await EmailCampaignServices.deleteCampaign(campaignId, userid);
        if (result && result.status === 'SUCCESS') {
            response.responseCode    = '00';
            response.responseMessage = result.message || 'Campaign deleted successfully';
        } else {
            response.responseMessage = result?.message || 'Only draft or queued campaigns can be deleted';
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/delete', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ─────────────────────────────────────────────────────────────────────────────
//  TRACKING (public — hit by email clients / browsers)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/Email/track/open/:token.gif
 * Open tracking pixel. Always returns a 1x1 GIF.
 */
router.get('/track/open/:token', async (req, res) => {
    try {
        const token = String(req.params.token || '').replace(/\.gif$/i, '');
        if (token) {
            await EmailCampaignServices.recordOpen(token);
        }
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'track/open', 0, getClientIp(req), error);
    }

    const gif = EmailCampaignServices.getTransparentGif();
    res.set({
        'Content-Type': 'image/gif',
        'Content-Length': gif.length,
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        Pragma: 'no-cache',
        Expires: '0'
    });
    return res.status(200).send(gif);
});

/**
 * GET /api/Email/track/click/:token?u=<encodedUrl>
 * Click tracking; redirects to original URL.
 */
router.get('/track/click/:token', async (req, res) => {
    const token = String(req.params.token || '');
    let target = req.query.u ? String(req.query.u) : '';

    try {
        if (token) {
            await EmailCampaignServices.recordClick(token);
        }
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'track/click', 0, getClientIp(req), error);
    }

    if (!EmailCampaignServices.isSafeRedirectUrl(target)) {
        return res.status(400).send('Invalid redirect URL');
    }

    return res.redirect(302, target);
});

/**
 * POST /api/Email/campaign/analytics
 * Body: { userid, campaignId }
 *
 * Same response structure as WhatsApp funnel analytics. Inbox delivery and
 * reply metrics are unavailable for SMTP and are returned as 0.
 */
router.post('/campaign/analytics', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Campaign not found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'campaign/analytics', userId, ipAddress, req.body);

        const { userid, campaignId } = req.body || {};
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }

        const analytics = await EmailCampaignServices.getCampaignAnalytics(campaignId, userid);
        if (!analytics) {
            return res.status(200).json(response);
        }

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.data = analytics;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'campaign/analytics', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /api/Email/campaign/stats
 * Body: { userid, campaignId }
 * Convenience: returns campaign row including opened_count / clicked_count
 */
router.post('/campaign/stats', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Campaign not found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'campaign/stats', userId, ipAddress, req.body);

        const { userid, campaignId } = req.body;
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }

        const campaign = await EmailCampaignServices.getCampaign(campaignId, userid);
        if (!campaign) {
            return res.status(200).json(response);
        }

        const recipients = await EmailCampaignServices.getCampaignRecipients(campaignId, userid, 5000, 0);
        const opened = recipients.filter((r) => r.opened_at).length;
        const clicked = recipients.filter((r) => r.clicked_at).length;
        const sent = recipients.filter((r) => r.status === 'sent').length;

        response.responseCode = '00';
        response.responseMessage = 'Campaign tracking stats fetched';
        response.response = {
            campaignId: campaign.id,
            campaignName: campaign.campaign_name,
            status: campaign.status,
            totalRecipients: Number(campaign.total_recipients || recipients.length || 0),
            sentCount: Number(campaign.sent_count || sent || 0),
            failedCount: Number(campaign.failed_count || 0),
            openedCount: Number(campaign.opened_count || opened || 0),
            clickedCount: Number(campaign.clicked_count || clicked || 0),
            openRate: sent > 0 ? Number(((opened / sent) * 100).toFixed(2)) : 0,
            clickRate: sent > 0 ? Number(((clicked / sent) * 100).toFixed(2)) : 0
        };
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/stats', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;