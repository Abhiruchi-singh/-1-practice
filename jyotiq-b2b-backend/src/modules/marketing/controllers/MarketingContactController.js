

const express = require('express');
const router = express.Router();
const ContactServices = require('../services/ContactManagement/contactServices');
const PlacesService = require('../services/Google/PlacesService');
const PlacesService2 = require('../services/Google/PlacesService2');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');
const { restoreEmoji } = require('../utils/emojiUtility');

const CONTROLLER_NAME = 'MarketingContactController';

/**
 * POST /addContactToAudienceGroup
 * Body: { userid, groupId, mobile, name }
 */
router.post('/v1.0/addContactToAudienceGroup', async (req, res) => {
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

        const { userid, groupId, contactId } = req.body;
        const spResObj = await ContactServices.addContactToAudienceGroup(userid, groupId, contactId);
        requestLogger.logRequest(controllerName, 'addContactToAudienceGroup', userId, ipAddress, spResObj);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            response.responseMessage = first.Message;
            if (first.Id === 'Y') {
                response.responseCode = '00';

                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addContactToAudienceGroup', userId, ipAddress, error);
        response.response = error;
        return res.status(200).json(response);
    }
});

/**
 * POST /removeContactFromAudienceGroup
 * Body: { userid, groupId, contactId }
 */
router.post('/v1.0/removeContactFromAudienceGroup', async (req, res) => {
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
        const spResObj = await ContactServices.removeContactFromAudienceGroup(groupId, contactId);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            response.responseMessage = first.Message;
            if (first.Id === 'Y') {
                response.responseCode = '00';

                response.response = first;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'removeContactFromAudienceGroup', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getContacts
 * C#: getContactsV1(GetCampaignContactsV1Request req)
 */
router.post('/v1.0/getAudienceGroupContacts', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAudienceGroupContacts', userId, ipAddress, req.body);

        const { userid, groupId, pageIndex, recordPerPage } = req.body;
        const spResObj = await ContactServices.getAudienceGroupContacts(userid, groupId, pageIndex, recordPerPage);
        if (spResObj) {

            const contacts = spResObj.data.map((cc) => {
                return {
                    ...cc,
                    last_conversation: restoreEmoji(cc.last_conversation)
                }
            })
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = contacts;
            response.metadata = spResObj.metadata;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getContactsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getAudienceGroups', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAudienceGroups', userId, ipAddress, req.body);

        const { userid, pageIndex, recordPerPage, status } = req.body;
        const spResObj = await ContactServices.getAudienceGroups(
            userid,
            pageIndex,
            recordPerPage,
            status
        );

        if (spResObj) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj.data;
            response.metadata = spResObj.metadata;
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getAudienceGroups', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/createAudienceGroup', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    let userId = 0;

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'createAudienceGroup', userId, ipAddress, req.body);

        const { userid, groupName, description, members } = req.body;

        if (!userid || !groupName) {
            response.responseMessage = 'userid and groupName are required';
            return res.status(200).json(response);
        }

        const spResObj = await ContactServices.createAudienceGroup(userid, groupName, description);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;
            const groupId = spResult.Extra;

            for (const member of members) {
                await ContactServices.addContactToAudienceGroup(userid, groupId, member.contactId);
            }
            response.data = [{ groupId: spResult.Extra }];
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'createAudienceGroup', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/updateAudienceGroup', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', data: [] };
    let userId = 0;

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'updateAudienceGroup', userId, ipAddress, req.body);

        const { userid, groupId } = req.body;

        if (!userid || !groupId) {
            response.responseMessage = 'userid and groupId are required';
            return res.status(200).json(response);
        }

        const spResObj = await ContactServices.updateAudienceGroup(req.body, userid);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            response.responseCode = spResult.Id === 'Y' ? '00' : '01';
            response.responseMessage = spResult.Message;
            response.data = [{ groupId: spResult.Extra }];
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'updateAudienceGroup', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// controller: audienceController.js
router.post('/v1.0/getPlacesWithContacts', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getPlacesWithContacts', userId, ipAddress, req.body);

        let { address, country, limit, entity , radius = 0 } = req.body;

        if (!address) {
            response.responseCode = '01';
            response.responseMessage = 'address is required';
            return res.status(200).json(response);
        }

        let query = "";

        if(entity == null || entity ==""){
            query += "all businesses in"
        }
        /*
        if(radius && Number(radius) >0){
            query += "in "+ radius +" KM radius in "
        }else{
            query += "in "+ 5 +" KM radius in " 
        }
            */

        query += address;

        const parsedLimit = Math.min(parseInt(limit) || 10, 20);

        const spResObj = await PlacesService.getPlacesWithContacts(
            query,
            country || 'in',
            parsedLimit
        );

        if (spResObj) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj.data;
            response.metadata = spResObj.metadata;
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getPlacesWithContacts', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v2.0/getPlacesWithContacts', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getPlacesWithContacts', userId, ipAddress, req.body);

        let {
            address,
            country,
            limit,
            entity,
            radius = 0,
            pageIndex = 1
        } = req.body;

        if (!address) {
            response.responseCode = '01';
            response.responseMessage = 'address is required';
            return res.status(200).json(response);
        }

        let query = '';
        if (entity == null || entity === '') {
            query = `all businesses in ${address}`;
        } else {
            query = `${entity} in ${address}`;
        }

        const parsedLimit = Math.max(parseInt(limit) || 20, 1);
        const parsedPageIndex = Math.max(parseInt(pageIndex) || 1, 1);

        const spResObj = await PlacesService2.getPlacesWithContactsPaged({
            address,
            query,
            country: country || 'in',
            entity: entity || '',
            radius,
            pageIndex: parsedPageIndex,
            pageSize: parsedLimit,
            userId
        });

        if (spResObj) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj.data;
            response.metadata = spResObj.metadata;
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getPlacesWithContacts', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// controller: audienceController.js
router.post('/v1.0/getGeocodeDetails', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '00', responseMessage: 'SUCCESS', data: [] };
    let userId = 0;

    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getGeocodeDetails', userId, ipAddress, req.body);

        const { address } = req.body;

        if (!address) {
            response.responseCode = '01';
            response.responseMessage = 'address is required';
            return res.status(200).json(response);
        }

        const spResObj = await PlacesService.getGeocodeDetails(address);

        if (spResObj) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj.data;
            response.metadata = spResObj.metadata;
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getGeocodeDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


module.exports = router;
