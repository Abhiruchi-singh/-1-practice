const express = require('express');
const router = express.Router();
const SmsServices = require('../services/SMS/smsServices');
const SmsCampaignServices = require('../services/SMS/smsCampaignServices');
const { getClientIp } = require('../config/authMiddleware');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingSmsController';

// ── TEMPLATES ────────────────────────────────────────────────────────────────

/** POST /sms/template/bulk-import
 * Body: { userid, templates: [{ templateName, dltTemplateId, message, variables, messageType }] }
 * (parsed server-side from the Excel file downloaded from the DLT portal) */
router.post('/template/bulk-import', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to import templates', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'template/bulk-import', userId, ipAddress, req.body);

        const { userid, templates } = req.body;
        if (!userid || !Array.isArray(templates) || templates.length === 0) {
            response.responseMessage = 'Invalid request: userid and templates[] are required';
            return res.status(200).json(response);
        }

        const result = await SmsServices.bulkCreateTemplates(userid, templates);
        response.responseCode = '00';
        response.responseMessage = 'Templates imported successfully';
        response.response = result;
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'template/bulk-import', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/** POST /sms/template/list — Body: { userid } */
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
        const templates = await SmsServices.listTemplates(req.body.userid);
        if (templates.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Templates fetched successfully';
            response.response = templates;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'template/list', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/** POST /sms/template/delete — Body: { userid, templateId } */
router.post('/template/delete', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to delete template', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const { userid, templateId } = req.body;
        if (!userid || !templateId) {
            response.responseMessage = 'Invalid request: userid and templateId are required';
            return res.status(200).json(response);
        }
        const result = await SmsServices.deleteTemplate(templateId, userid);
        if (result && result.status === 'SUCCESS') {
            response.responseCode = '00';
            response.responseMessage = result.message;
        } else {
            response.responseMessage = result?.message || 'Template not found or access denied';
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'template/delete', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /sms/send/template
 * Execute a saved SMS template and dispatch the SMS.
 *
 * Body:
 * {
 *   userid        : "USR0001",          // alphanumeric us_code
 *   templateId    : 5,
 *   contactNumber : "9876543210",
 *   contactName   : "John Doe",         // optional
 *   variables     : {
 *     "name"      : "John Doe",
 *     "order_id"  : "ORD-20260709"
 *   }
 * }
 */
router.post('/send/template', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to send SMS', response: null };
    const ipAddress = getClientIp(req);
    let userId = '';

    try {
        userId = req.userId || req.body.userid || '';
        requestLogger.logRequest(CONTROLLER_NAME, 'send/template', userId, ipAddress, req.body);

        const { userid, templateId, contactNumber, contactName, variables } = req.body;

        if (!userid || !templateId || !contactNumber) {
            response.responseMessage = 'Invalid request: userid, templateId and contactNumber are required';
            return res.status(200).json(response);
        }

        const result = await SmsServices.executeTemplate(
            userid,
            templateId,
            contactNumber,
            contactName || null,
            variables && typeof variables === 'object' ? variables : {}
        );

        if (result.success) {
            response.responseCode = '00';
            response.responseMessage = 'SMS sent successfully';
            response.response = {
                providerResponse: result.providerResponse || null
            };
        } else {
            response.responseMessage = result.error || 'SMS sending failed';
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'send/template', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ── CAMPAIGNS ────────────────────────────────────────────────────────────────

/** POST /sms/campaign/create
 * Body: {
 *   userid, campaignName, templateId,
 *   scheduleType: "instant"|"scheduled", scheduledAt,
 *   contacts: [{ contact_name, contact_number }, ...]
 * } */
router.post('/campaign/create', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to create campaign', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'campaign/create', userId, ipAddress, req.body);

        const { userid, campaignName, templateId, scheduleType, scheduledAt, contacts } = req.body;

        if (!userid || !campaignName || !templateId || !scheduleType) {
            response.responseMessage = 'Invalid request: userid, campaignName, templateId and scheduleType are required';
            return res.status(200).json(response);
        }
        if (scheduleType === 'scheduled' && !scheduledAt) {
            response.responseMessage = 'scheduledAt is required when scheduleType is "scheduled"';
            return res.status(200).json(response);
        }
        if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
            response.responseMessage = 'At least one contact is required';
            return res.status(200).json(response);
        }

        const campaign = await SmsCampaignServices.createCampaign(
            userid, campaignName, templateId, scheduleType, scheduledAt || null
        );
        if (!campaign || campaign.status !== 'SUCCESS') {
            response.responseMessage = 'Something went wrong, failed to create campaign';
            return res.status(200).json(response);
        }

        const campaignId = campaign.campaign_id;
        await SmsCampaignServices.addRecipientsBulk(campaignId, userid, contacts);

        if (scheduleType === 'instant') {
            SmsCampaignServices.executeCampaign(campaignId, userid)
                .catch(err => console.error(`[SMS Campaign] Execution error id=${campaignId}:`, err.message));

            response.responseCode = '00';
            response.responseMessage = 'Campaign created and dispatch started';
            response.response = { campaignId, status: 'running' };
        } else {
            await SmsCampaignServices.updateStatus(campaignId, userid, 'queued');
            response.responseCode = '00';
            response.responseMessage = 'Campaign created and scheduled';
            response.response = { campaignId, status: 'queued', scheduledAt };
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/create', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/** POST /sms/campaign/list — Body: { userid, limit, offset } */
router.post('/campaign/list', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No campaigns found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }
        const limit = Number(req.body.limit) || 20;
        const offset = Number(req.body.offset) || 0;
        const campaigns = await SmsCampaignServices.listCampaigns(req.body.userid, limit, offset);
        if (campaigns.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Campaigns fetched successfully';
            response.response = campaigns;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/list', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/** POST /sms/campaign/get — Body: { userid, campaignId } */
router.post('/campaign/get', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Campaign not found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const { userid, campaignId } = req.body;
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }
        const campaign = await SmsCampaignServices.getCampaign(campaignId, userid);
        if (campaign) {
            response.responseCode = '00';
            response.responseMessage = 'Campaign fetched successfully';
            response.response = campaign;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/get', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/** POST /sms/campaign/recipients — Body: { userid, campaignId, limit, offset } */
router.post('/campaign/recipients', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No recipients found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const { userid, campaignId } = req.body;
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }
        const limit = Number(req.body.limit) || 100;
        const offset = Number(req.body.offset) || 0;
        const recipients = await SmsCampaignServices.getCampaignRecipients(campaignId, userid, limit, offset);
        if (recipients.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Recipients fetched successfully';
            response.response = recipients;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/recipients', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /api/Sms/campaign/analytics
 * Body: { userid, campaignId }
 *
 * Same response structure as WhatsApp funnel analytics. Unsupported SMS
 * provider metrics are returned as 0 and marked false in availability.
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

        const analytics = await SmsCampaignServices.getCampaignAnalytics(campaignId, userid);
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

/** POST /sms/campaign/cancel — Body: { userid, campaignId } */
router.post('/campaign/cancel', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to cancel campaign', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const { userid, campaignId } = req.body;
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }
        const result = await SmsCampaignServices.cancelCampaign(campaignId, userid);
        if (result && result.status === 'SUCCESS') {
            response.responseCode = '00';
            response.responseMessage = result.message;
        } else {
            response.responseMessage = result?.message || 'Failed to cancel campaign';
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/cancel', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/** POST /sms/campaign/delete — Body: { userid, campaignId } */
router.post('/campaign/delete', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to delete campaign', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const { userid, campaignId } = req.body;
        if (!userid || !campaignId) {
            response.responseMessage = 'Invalid request: userid and campaignId are required';
            return res.status(200).json(response);
        }
        const result = await SmsCampaignServices.deleteCampaign(campaignId, userid);
        if (result && result.status === 'SUCCESS') {
            response.responseCode = '00';
            response.responseMessage = result.message;
        } else {
            response.responseMessage = result?.message || 'Only draft or queued campaigns can be deleted';
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'campaign/delete', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/** POST /sms/logs — Body: { userid, limit, offset } */
router.post('/logs', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No logs found', response: null };
    const ipAddress = getClientIp(req);
    let userId = '';

    try {
        userId = req.userId || req.body.userid || '';
        requestLogger.logRequest(CONTROLLER_NAME, 'logs', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const limit = Number(req.body.limit) || 50;
        const offset = Number(req.body.offset) || 0;

        const logs = await SmsServices.getSendLogs(req.body.userid, limit, offset);

        if (logs.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Logs fetched successfully';
            response.response = logs;
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'logs', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;