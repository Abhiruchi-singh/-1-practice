

const express = require('express');
const router = express.Router();
const LeadManagementServices = require('../services/LeadManagement/leadManagementServices');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingLeadManagementController';

// No RBAC middleware — routes are unprotected during frontend integration phase


router.post('/getLeads', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Leads Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getLeads', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await LeadManagementServices.getLeads(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Leads Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getLeads', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/updateLeadStatus', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateLeadStatus', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, leadId, status } = req.body;
        const spResObj = await LeadManagementServices.updateLeadStatus(userid, leadId, status);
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
        requestLogger.logError(controllerName, 'updateLeadStatus', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/createAudienceGroup', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'createAudienceGroup', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        // C# passes: req.userid, req.audienceGroupName, JsonConvert.SerializeObject(req.members)
        const { userid, audienceGroupName, members } = req.body;
        const spResObj = await LeadManagementServices.createAudienceGroup(userid, audienceGroupName, JSON.stringify(members));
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
        requestLogger.logError(controllerName, 'createAudienceGroup', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getAudienceGroups
 * Body: { userid }
 */
router.post('/getAudienceGroups', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Groups Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAudienceGroups', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await LeadManagementServices.getAudienceGroups(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Groups Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAudienceGroups', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getAudienceGroupContacts
 * Body: { userid, groupId }
 */
router.post('/getAudienceGroupContacts', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Contacts Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAudienceGroupContacts', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await LeadManagementServices.getAudienceGroupContacts(req.body.userid, req.body.groupId);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Contacts Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAudienceGroupContacts', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addContactToAudienceGroup
 * Body: { userid, groupId, mobile, name }
 */
router.post('/addContactToAudienceGroup', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Add Contact Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addContactToAudienceGroup', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, groupId, mobile, name } = req.body;
        const spResObj = await LeadManagementServices.addContactToAudienceGroup(userid, groupId, mobile, name);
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
        requestLogger.logError(controllerName, 'addContactToAudienceGroup', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /removeContactFromAudienceGroup
 * Body: { userid, groupId, contactId }
 */
router.post('/removeContactFromAudienceGroup', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Remove Contact Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'removeContactFromAudienceGroup', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, groupId, contactId } = req.body;
        const spResObj = await LeadManagementServices.removeContactFromAudienceGroup(userid, groupId, contactId);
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
        requestLogger.logError(controllerName, 'removeContactFromAudienceGroup', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// C# Parity Routes — converted from LeadManagementController.cs
// =============================================================================

router.post('/getLeadsByCampaign', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getLeadsByCampaign', userId, ipAddress, req.body);
        // C# joins req.status[] array into comma-separated string
        const commaSeparatedStatuses = (req.body.status || []).join(',');
        const spRes = await LeadManagementServices.getLeadsByCampaign(req.body.userid, req.body.campaignId, commaSeparatedStatuses);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getLeadsByCampaign', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/getAudienceGroup', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAudienceGroup', userId, ipAddress, req.body);
        const spRes = await LeadManagementServices.getAudienceGroup(req.body.userid);
        if (spRes.length > 0) {
            // C# deserializes each row's members JSON field into a list
            const data = spRes.map(e => ({
                id: e.id,
                audience_group_name: e.audience_group_name,
                members: (() => { try { return JSON.parse(e.members); } catch (_) { return []; } })(),
                status: e.status,
                created_on: e.created_on
            }));
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = data;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getAudienceGroup', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;
