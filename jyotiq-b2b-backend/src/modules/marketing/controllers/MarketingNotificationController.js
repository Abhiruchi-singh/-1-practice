

const express = require('express');
const router = express.Router();
const NotificationServices = require('../services/Notification/notificationServices');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingNotificationController';

// No RBAC middleware — routes are unprotected during frontend integration phase


router.post('/getNotificationProviders', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Providers Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getNotificationProviders', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await NotificationServices.getNotificationProviders(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Providers Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getNotificationProviders', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/addNotificationProvider', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Provider Not Added', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addNotificationProvider', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, providerName, providerType, apiKey, apiSecret, senderId } = req.body;
        const spResObj = await NotificationServices.addNotificationProvider(userid, providerName, providerType, apiKey, apiSecret, senderId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addNotificationProvider', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateNotificationProvider
 * Body: { userid, providerId, providerName, providerType, apiKey, apiSecret, senderId }
 */
router.post('/updateNotificationProvider', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Provider Not Updated', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateNotificationProvider', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, providerId, providerName, providerType, apiKey, apiSecret, senderId } = req.body;
        const spResObj = await NotificationServices.updateNotificationProvider(userid, providerId, providerName, providerType, apiKey, apiSecret, senderId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateNotificationProvider', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Template Endpoints
// =============================================================================

/**
 * POST /getNotificationTemplates
 * Body: { userid }
 */
router.post('/getNotificationTemplates', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Templates Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getNotificationTemplates', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await NotificationServices.getNotificationTemplates(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Templates Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getNotificationTemplates', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addNotificationTemplate
 * Body: { userid, templateName, templateBody, templateType, providerId }
 */
router.post('/addNotificationTemplate', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Template Not Added', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addNotificationTemplate', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, templateName, templateBody, templateType, providerId } = req.body;
        const spResObj = await NotificationServices.addNotificationTemplate(userid, templateName, templateBody, templateType, providerId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addNotificationTemplate', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Log Endpoints
// =============================================================================

/**
 * POST /getNotificationLogs
 * Body: { userid, fromDate, toDate }
 */
router.post('/getNotificationLogs', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Logs Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getNotificationLogs', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, fromDate, toDate } = req.body;
        const spResObj = await NotificationServices.getNotificationLogs(userid, fromDate, toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Logs Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getNotificationLogs', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Channel Endpoints
// =============================================================================

/**
 * POST /getNotificationChannels
 * Body: { userid }
 */
router.post('/getNotificationChannels', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Channels Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getNotificationChannels', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await NotificationServices.getNotificationChannels(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Channels Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getNotificationChannels', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addNotificationChannel
 * Body: { userid, channelName, channelType }
 */
router.post('/addNotificationChannel', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Channel Not Added', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addNotificationChannel', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, channelName, channelType } = req.body;
        const spResObj = await NotificationServices.addNotificationChannel(userid, channelName, channelType);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addNotificationChannel', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Trigger Endpoints
// =============================================================================

/**
 * POST /getNotificationTriggers
 * Body: { userid }
 */
router.post('/getNotificationTriggers', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Triggers Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getNotificationTriggers', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await NotificationServices.getNotificationTriggers(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Triggers Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getNotificationTriggers', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addNotificationTrigger
 * Body: { userid, triggerName, triggerType, channelId, templateId }
 */
router.post('/addNotificationTrigger', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Trigger Not Added', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addNotificationTrigger', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, triggerName, triggerType, channelId, templateId } = req.body;
        const spResObj = await NotificationServices.addNotificationTrigger(userid, triggerName, triggerType, channelId, templateId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addNotificationTrigger', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateNotificationTrigger
 * Body: { userid, triggerId, triggerName, triggerType, channelId, templateId, status }
 */
router.post('/updateNotificationTrigger', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Trigger Not Updated', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateNotificationTrigger', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, triggerId, triggerName, triggerType, channelId, templateId, status } = req.body;
        const spResObj = await NotificationServices.updateNotificationTrigger(userid, triggerId, triggerName, triggerType, channelId, templateId, status);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateNotificationTrigger', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteNotificationTrigger
 * Body: { userid, triggerId }
 */
router.post('/deleteNotificationTrigger', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Trigger Not Deleted', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'deleteNotificationTrigger', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await NotificationServices.deleteNotificationTrigger(req.body.userid, req.body.triggerId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deleteNotificationTrigger', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /sendNotification
 * Body: { userid, triggerId, recipients, data }
 */
router.post('/sendNotification', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Notification Not Sent', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'sendNotification', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, triggerId, recipients, data } = req.body;
        const spResObj = await NotificationServices.sendNotification(userid, triggerId, recipients, data);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = first.Message;
                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'sendNotification', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Converted from C# — editNotificationTemplate, getNotificationTemplatesByTriggerName,
//                      executeTrigger, executeTemplate
// =============================================================================

/**
 * POST /editNotificationTemplate
 * Edit an existing notification template
 * Body: { pk_template_id, template_id, telemarketer, template_name, template_type,
 *         header, category, ttype, consent_type, template_message, adminId, template_status }
 */
router.post('/editNotificationTemplate', async (req, res) => {
    let response = { status: '1', msg: 'Failed', data: {} };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'editNotificationTemplate', userId, ipAddress, req.body);

        const spResObj = await NotificationServices.editNotificationTemplate(req.body);
        if (spResObj.length > 0) {
            if (spResObj[0].Id === 'Y') {
                response = { status: '0', msg: 'Success', data: spResObj[0] };
            } else {
                response = { status: '1', msg: 'Failed', data: spResObj[0] };
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'editNotificationTemplate', userId, ipAddress, error);
        response.msg = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getNotificationTemplatesByTriggerName
 * Get notification templates associated with a trigger name
 * Body: { triggerName }
 */
router.post('/getNotificationTemplatesByTriggerName', async (req, res) => {
    let response = { status: '1', msg: 'Failed', data: [] };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getNotificationTemplatesByTriggerName', userId, ipAddress, req.body);

        const spResObj = await NotificationServices.getNotificationTemplatesByTriggerName(req.body);
        if (spResObj.length > 0) {
            response = { status: '0', msg: 'Success', data: spResObj };
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'getNotificationTemplatesByTriggerName', userId, ipAddress, error);
        response.msg = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /executeTrigger
 * Execute a trigger — fetches associated templates (SMS sending requires external integration)
 * Body: { triggerName, mobile, vars }
 */
router.post('/executeTrigger', async (req, res) => {
    let response = { status: '1', msg: 'Failed', data: [] };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'executeTrigger', userId, ipAddress, req.body);

        const spResObj = await NotificationServices.executeTrigger(req.body);
        if (spResObj.length > 0) {
            response = { status: '0', msg: 'Success', data: spResObj };
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'executeTrigger', userId, ipAddress, error);
        response.msg = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /executeTemplate
 * Execute a template by ID — fetches the template (SMS sending requires external integration)
 * Body: { templateId, mobile, vars }
 */
router.post('/executeTemplate', async (req, res) => {
    let response = { status: '1', msg: 'Template Execution Failed', data: [] };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'executeTemplate', userId, ipAddress, req.body);

        const spResObj = await NotificationServices.executeTemplate(req.body);
        if (spResObj.length > 0) {
            response = { status: '0', msg: 'Template Executed Successfully', data: spResObj };
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'executeTemplate', userId, ipAddress, error);
        response.msg = error.message;
        return res.status(200).json(response);
    }
});

module.exports = router;
