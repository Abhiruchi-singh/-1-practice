
const express = require('express');
const router = express.Router();
const SuperAdminServices = require('../services/SuperAdmin/superAdminServices');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingSuperAdminController';

// No RBAC middleware — routes are unprotected during frontend integration phase

router.post('/createClient', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'FAILED', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const useraName = req.userName || null;
        requestLogger.logRequest(controllerName, 'createClient', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, clientName, clientNumber, userType, onboardingType, billingName, allowedIp, firstName, lastName, password } = req.body;
        const spResObj = await SuperAdminServices.createClient(userid, clientName, clientNumber, userType, onboardingType, billingName, allowedIp, firstName, lastName, password);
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
        requestLogger.logError(controllerName, 'createClient', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/getClientList', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getClientList', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await SuperAdminServices.getClientList(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getClientList', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/editClientDetails', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'FAILED', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'editClientDetails', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, clientId, firstName, lastName, emailId, mobileNumber, billingName, expiredOn, allowedIp } = req.body;
        const spResObj = await SuperAdminServices.editClientDetails(userid, clientId, firstName, lastName, emailId, mobileNumber, billingName, expiredOn, allowedIp);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            }
            response.response = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'editClientDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Configuration Endpoints
// =============================================================================

/**
 * POST /getClientConfigurations
 * Body: { userid }
 */
router.post('/getClientConfigurations', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getClientConfigurations', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await SuperAdminServices.getClientConfigurations(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getClientConfigurations', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /editClientConfigurations
 * Body: { userid, clientId, serverCharges, monthlyReccuringCharges, otherCharges, chatsCount, liveChatCharges, accountType, receivedAmount, emailAlertLimit, minBalanceLimit, billedOn, gst, billingType, remarks, submissionPercentage }
 */
router.post('/editClientConfigurations', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'FAILED', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'editClientConfigurations', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await SuperAdminServices.editClientConfigurations(
            b.userid, b.clientId, b.serverCharges, b.monthlyReccuringCharges, b.otherCharges, b.chatsCount,
            b.liveChatCharges, b.accountType, b.receivedAmount, b.emailAlertLimit, b.minBalanceLimit,
            b.billedOn, b.gst, b.billingType, b.remarks, b.submissionPercentage
        );
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            }
            response.response = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'editClientConfigurations', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Whitelisted Audience Endpoints
// =============================================================================

/**
 * POST /getWhiteListedAudience
 * Body: { userid }
 */
router.post('/getWhiteListedAudience', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getWhiteListedAudience', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await SuperAdminServices.getWhiteListedAudience(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getWhiteListedAudience', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addWhiteListedAudience
 * Body: { userid, mobile, name }
 */
router.post('/addWhiteListedAudience', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addWhiteListedAudience', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await SuperAdminServices.addWhiteListedAudience(req.body.userid, req.body.mobile, req.body.name);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            } else {
                response.responseCode = '02';
                response.responseMessage = first.Message;
            }
            response.response = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addWhiteListedAudience', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /removeWhiteListedAudience
 * Body: { userid, audienceId }
 */
router.post('/removeWhiteListedAudience', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'removeWhiteListedAudience', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await SuperAdminServices.removeWhiteListedAudience(req.body.userid, req.body.audienceId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            } else {
                response.responseCode = '02';
                response.responseMessage = first.Message;
            }
            response.response = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'removeWhiteListedAudience', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Credit & Topup Endpoints
// =============================================================================

/**
 * POST /v1.0/creditTopup
 * Body: { adminId, userId, topupAmount, transactionReference, transactionRemarks }
 */
router.post('/v1.0/creditTopup', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'No Data Found', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'creditTopupV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.adminId) {
            response.responseMessage = 'Invalid request: adminId is required';
            return res.status(200).json(response);
        }

        const { adminId, userId: bodyUserId, topupAmount, transactionReference, transactionRemarks } = req.body;
        const spResObj = await SuperAdminServices.creditTopupV1(adminId, bodyUserId, topupAmount, transactionReference, transactionRemarks);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            } else {
                response.responseCode = '02';
                response.responseMessage = first.Message;
            }
            response.data = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'creditTopupV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/creditTopupReport
 * Body: { adminId, userId }
 */
router.post('/v1.0/creditTopupReport', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'No Data Found', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'creditTopupReportV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.adminId) {
            response.responseMessage = 'Invalid request: adminId is required';
            return res.status(200).json(response);
        }

        const spResObj = await SuperAdminServices.creditTopupReportV1(req.body.adminId, req.body.userId);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'creditTopupReportV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Campaign & User Management Endpoints
// =============================================================================

/**
 * POST /v1.0/getAllCampaigns
 * Body: { userid }
 */
router.post('/v1.0/getAllCampaigns', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Logs Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAllCampaignsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await SuperAdminServices.getCampaignsSuperAdminV1(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Campaigns Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAllCampaignsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/userActivateDeactivate
 * Body: { userid, status }
 */
router.post('/v1.0/userActivateDeactivate', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'FAILED', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'userActivateDeactivateV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await SuperAdminServices.userActivateDeactivateV1(req.body.userid, req.body.status);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            }
            response.response = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'userActivateDeactivateV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;
