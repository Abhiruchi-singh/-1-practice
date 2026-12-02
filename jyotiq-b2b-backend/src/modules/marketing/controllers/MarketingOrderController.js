

const express = require('express');
const router = express.Router();
const OrderServices = require('../services/Orders/orderServices');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requireEntitlement = require('../config/requireEntitlement');
const requestLogger = require('../config/requestLogger');
const whatsappUtils = require('../utils/whatsappUtils');
const utilFunction = require('../utils/utilFunction');
const orderUtils = require('../utils/orderUtils');
const WhatsappServices = require('../services/Whatsapp/whatsappServices');
const coreMessagingGuard = require('../../core-sso/core-messaging-guard');

const CONTROLLER_NAME = 'MarketingOrderController';

// No RBAC middleware — routes are unprotected during frontend integration phase

router.post('/addRestaurantTable', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addRestaurantTableV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.addRestaurantTableV1(req.body.userid, req.body.table);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addRestaurantTableV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});


router.post('/getRestaurantTable', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getRestaurantTableV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getRestaurantTablesV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getRestaurantTableV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});


router.post('/getOrderDataV1', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderDataV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderDataV1(req.body.userid, req.body.secret || '', req.body.orderId || '', req.body.status || '', req.body.fromDate || '', req.body.toDate || '');

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderDataV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getOrderAnalyticsV1
 * Body: { userid }
 */
router.post('/getOrderAnalyticsV1', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderAnalyticsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderAnalyticsV1(req.body.userid, req.body.interval || '');

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderAnalyticsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getOrderSummaryReport
 * Body: { userid, fromDate, toDate }
 */
router.post('/getOrderSummaryReport', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderSummaryReport', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderSummaryReport(req.body.userid, req.body.fromDate, req.body.toDate);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderSummaryReport', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getOrderSummaryReport
 * Body: { userid, fromDate, toDate }
 */
router.post('/v1.0/getOrderSummaryReport', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderSummaryReportV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderSummaryReportV1(req.body.userid, req.body.fromDate, req.body.toDate);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderSummaryReportV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/Pos/getOrderSummaryReport
 * Body: { userid, fromDate, toDate }
 */
router.post('/v1.0/Pos/getOrderSummaryReport', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosOrderSummaryReportV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosOrderSummaryReportV1(req.body.userid, req.body.fromDate, req.body.toDate);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosOrderSummaryReportV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Receipt & Delivery Endpoints
// =============================================================================

/**
 * POST /editReceiptData
 * Body: { userid, address, phone_no, gst, tagLine1, tagLine2, watermark1, watermark2 }
 */
router.post('/editReceiptData', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'editReceiptData', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.editReceiptData(req.body.userid, req.body.address, req.body.phone_no, req.body.gst, req.body.tagLine1, req.body.tagLine2, req.body.watermark1, req.body.watermark2);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'editReceiptData', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteDeliveryPerson
 * Body: { deliveryPerson }
 */
router.post('/deleteDeliveryPerson', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'deleteDeliveryPerson', userId, ipAddress, req.body);

        if (!req.body || !req.body.deliveryPerson) {
            response.responseMessage = 'Invalid request: deliveryPerson is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.deleteDeliveryPerson(req.body.deliveryPerson);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deleteDeliveryPerson', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Configuration Endpoints
// =============================================================================

/**
 * POST /updateDeliveryProvider
 * Body: { userid, deliveryProvider }
 */
router.post('/updateDeliveryProvider', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateDeliveryProvider', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateDeliveryProvider(req.body.userid, req.body.deliveryProvider);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateDeliveryProvider', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getDeliveryProvider
 * Body: { userid, secret }
 */
router.post('/getDeliveryProvider', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getDeliveryProvider', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid || !req.body.secret) {
            response.responseMessage = 'Invalid request: userid and secret are required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getDeliveryProvider(req.body.userid, req.body.secret);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Extra && spResult.Extra.includes('|')) {
                const configArr = spResult.Extra.split('|');
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
                response.response = {
                    deliveryPartner: configArr[0],
                    paymentProvider: configArr[1]
                };
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getDeliveryProvider', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updatePrintConfig
 * Body: { userid, config }
 */
router.post('/v1.0/updatePrintConfig', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updatePrintConfig', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updatePrintConfig(req.body.userid, req.body.config);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updatePrintConfig', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getSettlementConfig
 * Body: { userid }
 */
router.post('/v1.0/getSettlementConfig', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getSettlementConfigV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getSettlementConfigV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getSettlementConfigV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Pending Orders Endpoints
// =============================================================================

/**
 * POST /getPendingOrders
 * Body: { status }
 */
router.post('/getPendingOrders', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPendingOrders', userId, ipAddress, req.body);

        if (!req.body || !req.body.status) {
            response.responseMessage = 'Invalid request: status is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPendingOrders(req.body.status);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPendingOrders', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /updatePendingOrders
 * Body: { orderid, status, statusType }
 */
router.post('/updatePendingOrders', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updatePendingOrders', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updatePendingOrders(req.body.orderid, req.body.status, req.body.statusType);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updatePendingOrders', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Delivery Charges & Discount Endpoints
// =============================================================================

/**
 * POST /v1.0/updateDeliveryPartnerDetails
 * Body: { orderid, deliveryPartner, deliveryPartnerStatus, deliveryPersonName, deliveryPersonMobile }
 */
router.post('/v1.0/updateDeliveryPartnerDetails', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateDeliveryPartnerDetailsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateDeliveryPartnerDetailsV1(req.body.orderid, req.body.deliveryPartner, req.body.deliveryPartnerStatus, req.body.deliveryPersonName, req.body.deliveryPersonMobile);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateDeliveryPartnerDetailsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/calculateDeliveryChargesAndDiscount
 * Body: { orderid, orderType }
 */
router.post('/v1.0/calculateDeliveryChargesAndDiscount', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'calculateDeliveryChargesAndDiscountV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.calculateDeliveryChargesAndDiscountV1(req.body.orderid, req.body.orderType);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'calculateDeliveryChargesAndDiscountV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getOrderDetailsByOrderId
 * Body: { orderid }
 */
router.post('/v1.0/getOrderDetailsByOrderId', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderDetailsByOrderIdV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderDetailsByOrderIdV1(req.body.orderid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderDetailsByOrderIdV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updateDeliveryCharges
 * Body: { userid, charges, fromAmount, toAmount, chargeType }
 */
router.post('/v1.0/updateDeliveryCharges', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateDeliveryChargesV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateDeliveryChargesV1(req.body.userid, req.body.charges, req.body.fromAmount, req.body.toAmount, req.body.chargeType);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateDeliveryChargesV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updateDiscount
 * Body: { userid, charges, fromAmount, toAmount, chargeType, orderType, maxDiscount }
 */
router.post('/v1.0/updateDiscount', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateDiscountV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateDiscountV1(req.body.userid, req.body.charges, req.body.fromAmount, req.body.toAmount, req.body.chargeType, req.body.orderType, req.body.maxDiscount);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateDiscountV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getOrderDiscount
 * Body: { userid }
 */
router.post('/v1.0/getOrderDiscount', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderDiscountV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderDiscountV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderDiscountV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getDeliveryCharges
 * Body: { userid }
 */
router.post('/v1.0/getDeliveryCharges', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getDeliveryChargesV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getDeliveryChargesV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getDeliveryChargesV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/deleteDiscount
 * Body: { userid, discountId }
 */
router.post('/v1.0/deleteDiscount', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'deleteDiscountV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.deleteDiscountV1(req.body.userid, req.body.discountId);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deleteDiscountV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/deleteDeliveryCharges
 * Body: { userid, discountId }
 */
router.post('/v1.0/deleteDeliveryCharges', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'deleteDeliveryChargesV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.deleteDeliveryChargesV1(req.body.userid, req.body.discountId);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deleteDeliveryChargesV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Order Charges Configuration Endpoints
// =============================================================================

/**
 * POST /v1.0/updateOrderCharges
 * Body: { userid, charges, fromAmount, toAmount, chargeType, chargeOn }
 */
router.post('/v1.0/updateOrderCharges', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateOrderChargesV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateOrderChargesV1(req.body.userid, req.body.charges, req.body.fromAmount, req.body.toAmount, req.body.chargeType, req.body.chargeOn);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateOrderChargesV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getOrderCharges
 * Body: { userid }
 */
router.post('/v1.0/getOrderCharges', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderChargesV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderChargesV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderChargesV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Free Items & Coupon Endpoints
// =============================================================================

/**
 * POST /v1.0/addFreeItems
 * Body: { userid, minAmount, itemId, item, singleUse }
 */
router.post('/v1.0/addFreeItems', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addFreeItemsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.addFreeItemsV1(req.body.userid, req.body.minAmount, req.body.itemId, req.body.item, req.body.singleUse);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addFreeItemsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getFreeItems
 * Body: { userid, amount, orderType }
 */
router.post('/v1.0/getFreeItems', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getFreeItemsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getFreeItemsV1(req.body.userid, req.body.amount, req.body.orderType);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getFreeItemsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCouponCodes
 * Body: { userid, amount, orderType }
 */
router.post('/v1.0/getCouponCodes', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getCouponCodesV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getCouponCodesV1(req.body.userid, req.body.amount, req.body.orderType);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCouponCodesV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getMerchantOffers
 * Body: { userid }
 */
router.post('/v1.0/getMerchantOffers', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getMerchantOffersV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getMerchantOffersV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getMerchantOffersV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getMerchantCouponCodes
 * Body: { userid }
 */
router.post('/v1.0/getMerchantCouponCodes', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getMerchantCouponCodesV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getMerchantCouponCodesV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getMerchantCouponCodesV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/createMerchantCouponCode
 * Body: { userid, couponCode, discount, discountType, minAmount, maxDiscount, couponTitle, couponDescription, singleUse }
 */
router.post('/v1.0/createMerchantCouponCode', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'createMerchantCouponCodeV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.createMerchantCouponCodeV1(req.body.userid, req.body.couponCode, req.body.discount, req.body.discountType, req.body.minAmount, req.body.maxDiscount, req.body.couponTitle, req.body.couponDescription, req.body.singleUse);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'createMerchantCouponCodeV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/disableMerchantCouponCode
 * Body: { userid, couponId, operation }
 */
router.post('/v1.0/disableMerchantCouponCode', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'disableMerchantCouponCodeV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.disableMerchantCouponCodeV1(req.body.userid, req.body.couponId, req.body.operation);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'disableMerchantCouponCodeV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/applyCouponCode
 * Body: { orderid, couponCode }
 */
router.post('/v1.0/applyCouponCode', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'applyCouponCodeV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.applyCouponCodeV1(req.body.orderid, req.body.couponCode);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'applyCouponCodeV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Loyalty Points Endpoints
// =============================================================================

/**
 * POST /v1.0/getMerchantLoyaltyPointsConfig
 * Body: { userid }
 */
router.post('/v1.0/getMerchantLoyaltyPointsConfig', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getMerchantLoyaltyPointsConfigV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getMerchantLoyaltyPointsConfigV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getMerchantLoyaltyPointsConfigV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updateMerchantLoyaltyPointsConfig
 * Body: { userid, points, value }
 */
router.post('/v1.0/updateMerchantLoyaltyPointsConfig', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateMerchantLoyaltyPointsConfigV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateMerchantLoyaltyPointsConfigV1(req.body.userid, req.body.points, req.body.value);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateMerchantLoyaltyPointsConfigV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getLoyaltyPoints
 * Body: { userid, custMobile }
 */
router.post('/v1.0/getLoyaltyPoints', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getLoyaltyPointsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getLoyaltyPointsV1(req.body.userid, req.body.custMobile);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getLoyaltyPointsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/applyLoyaltyPoints
 * Body: { orderid, couponCode }
 */
router.post('/v1.0/applyLoyaltyPoints', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'applyLoyaltyPointsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.applyLoyaltyPointsV1(req.body.orderid, req.body.couponCode);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'applyLoyaltyPointsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Restaurant Timing Endpoints
// =============================================================================

/**
 * POST /v1.0/updateRestaurantTiming
 * Body: { userid, opening, closing, weekOff }
 */
router.post('/v1.0/updateRestaurantTiming', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateRestaurantTimingV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateRestaurantTimingV1(req.body.userid, req.body.opening, req.body.closing, req.body.weekOff);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateRestaurantTimingV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getRestaurantTiming
 * Body: { userid }
 */
router.post('/v1.0/getRestaurantTiming', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getRestaurantTimingV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getRestaurantTimingV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getRestaurantTimingV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Catalog Item Endpoints
// =============================================================================

/**
 * POST /v1.0/changeItemAvailability
 * Body: { userid, itemId, homeDelivery, takeaway, dining }
 */
router.post('/v1.0/changeItemAvailability', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'changeItemAvailabilityV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.changeItemAvailabilityV1(req.body.userid, req.body.itemId, req.body.available || req.body.homeDelivery || '', req.body.price || req.body.takeaway || '', req.body.taxAmount || req.body.dining || '');

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'changeItemAvailabilityV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/insertCatalogItem
 * Body: { userid, item_name, item_id, status, item_description, dish, photo, item_name_trans, item_description_trans, category, ratings, price, discount, discount_price, size, size_id, size_trans, icon_dish, position, cat_id, category_name, sub_category, category_description, customizations }
 */
router.post('/v1.0/insertCatalogItem', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'insertCatalogItemV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.insertCatalogItemV1(req.body.userid, req.body.item_name, req.body.item_id, req.body.status, req.body.item_description, req.body.dish, req.body.photo, req.body.item_name_trans, req.body.item_description_trans, req.body.category, req.body.ratings, req.body.price, req.body.discount, req.body.discount_price, req.body.size, req.body.size_id, req.body.size_trans, req.body.icon_dish, req.body.position, req.body.cat_id, req.body.category_name, req.body.sub_category, req.body.category_description, req.body.customizations);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'insertCatalogItemV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCatalogItems
 * Body: { userid, orderType }
 */
router.post('/v1.0/getCatalogItems', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getCatalogItemsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getCatalogItemsV1(req.body.userid, req.body.orderType);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCatalogItemsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updateCatalogItems
 * Body: { userid, itemId, sizeId, itemName, category, size, sellingPrice, homeDeliveryPrice, takeawayPrice, diningPrice, taxPercentage }
 */
router.post('/v1.0/updateCatalogItems', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Item Addition Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateCatalogItemsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateCatalogItemsV1(req.body.userid, req.body.itemId, req.body.sizeId, req.body.itemName, req.body.category, req.body.size, req.body.sellingPrice, req.body.homeDeliveryPrice, req.body.takeawayPrice, req.body.diningPrice, req.body.taxPercentage);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateCatalogItemsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// POS Order Endpoints
// =============================================================================

/**
 * POST /v1.0/getPosOrderDetails
 * Body: { orderid }
 */
router.post('/v1.0/getPosOrderDetails', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Order Not Found', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosOrderDetailsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosOrderDetailsV1(req.body.orderid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosOrderDetailsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getPosOrders
 * Body: { userid, status, fromDate, toDate }
 */
router.post('/v1.0/getPosOrders', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosOrdersOrdersV2', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosOrdersOrdersV2(req.body.userid, req.body.status, req.body.fromDate, req.body.toDate);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosOrdersOrdersV2', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v3.0/getPosOrders
 * Body: { userid, status, fromDate, toDate, pageIndex, recordsPerPage }
 */
router.post('/v3.0/getPosOrders', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosOrdersV3', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosOrdersV3(req.body.userid, req.body.status, req.body.fromDate, req.body.toDate, req.body.pageIndex, req.body.recordsPerPage);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosOrdersV3', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/setDefaultDeliveryAddress
 * Body: { userid, custMobile, address }
 */
router.post('/v1.0/setDefaultDeliveryAddress', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'setDefaultDeliveryAddressV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.setDefaultDeliveryAddressV1(req.body.userid, req.body.custMobile, req.body.address);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'setDefaultDeliveryAddressV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getPosDiscountList
 * Body: { userid, amount, orderType }
 */
router.post('/v1.0/getPosDiscountList', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosDiscountListV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosDiscountListV1(req.body.userid, req.body.amount, req.body.orderType);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosDiscountListV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v2.0/getPosDiscountList
 * Body: { userid }
 */
router.post('/v2.0/getPosDiscountList', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosDiscountListV2', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosDiscountListV2(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosDiscountListV2', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/selectDiscountPosOrder
 * Body: { orderId, discountId }
 */
router.post('/v1.0/selectDiscountPosOrder', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'selectDiscountPosOrderV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderId) {
            response.responseMessage = 'Invalid request: orderId is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.selectDiscountPosOrderV1(req.body.orderId, req.body.discountId);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'selectDiscountPosOrderV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/removeDiscountPosOrder
 * Body: { orderId, discountId }
 */
router.post('/v1.0/removeDiscountPosOrder', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'removeDiscountPosOrderV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderId) {
            response.responseMessage = 'Invalid request: orderId is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.removeDiscountPosOrderV1(req.body.orderId, req.body.discountId);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'removeDiscountPosOrderV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getOrderTypeOptions
 * Body: { userid }
 * NOTE: Always returns success
 */
router.post('/v1.0/getOrderTypeOptions', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderTypeOptionsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderTypeOptionsV1(req.body.userid);
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.data = spResObj;

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderTypeOptionsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updateOrderTypeOptions
 * Body: { userid, orderType, status }
 */
router.post('/v1.0/updateOrderTypeOptions', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateOrderTypeOptionsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateOrderTypeOptionsV1(req.body.userid, req.body.orderType, req.body.status);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateOrderTypeOptionsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updateCustomerName
 * Body: { userid, custMobile, custName, billingName, address, orderId }
 */
router.post('/v1.0/updateCustomerName', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateCustomerNameV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateCustomerNameV1(req.body.userid, req.body.custMobile, req.body.custName, req.body.billingName, req.body.address, req.body.orderId);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateCustomerNameV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getBestSellingProducts
 * Body: { userid, interval, platform }
 */
router.post('/v1.0/getBestSellingProducts', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getBestSellingProductsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getBestSellingProductsV1(req.body.userid, req.body.interval, req.body.platform);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getBestSellingProductsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getRestaurantRooms
 * Body: { userid }
 */
router.post('/v1.0/getRestaurantRooms', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getRestaurantRoomsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getRestaurantRoomsV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getRestaurantRoomsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/addRestaurantRoom
 * Body: { userid, roomNumber }
 */
router.post('/v1.0/addRestaurantRoom', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addRestaurantRoomV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.addRestaurantRoomV1(req.body.userid, req.body.roomNumber);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addRestaurantRoomV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getPosOrderOptions
 * Body: { userid }
 * NOTE: Always returns success
 */
router.post('/v1.0/getPosOrderOptions', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosOrderOptionsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        // Hardcoded list matching C# implementation (no DB call needed)
        const list = [
            { label: 'DINE IN', value: 'dining' },
            { label: 'TAKEAWAY', value: 'takeway' },
            { label: 'HOME DELIVERY', value: 'home_delivery' }
        ];
        if (req.body.userid === 'A1189') {
            list.push({ label: 'ROOM ORDER', value: 'room_order' });
        }
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.data = list;

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosOrderOptionsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Payment Endpoints
// =============================================================================

/**
 * POST /v1.0/addPaymentMethodToPosOrder
 * Body: { orderid, paymentMethod }
 */
router.post('/v1.0/addPaymentMethodToPosOrder', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addPaymentMethodToPosOrderV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.addPaymentMethodToPosOrderV1(req.body.orderid, req.body.paymentMethod);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addPaymentMethodToPosOrderV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getPosPaymentMethods
 * Body: { userid }
 */
router.post('/v1.0/getPosPaymentMethods', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosPaymentMethodsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosPaymentMethodsV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosPaymentMethodsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/changePaymentMode
 * Body: { orderid, paymentMode, collectedBy, remark }
 */
router.post('/v1.0/changePaymentMode', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'changePaymentMode', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.changePaymentMode(req.body.orderid, req.body.paymentMode, req.body.collectedBy, req.body.remark);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'changePaymentMode', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/generatePaymentLink
 * Body: { userid, orderid }
 */
router.post('/v1.0/generatePaymentLink', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'generatePaymentLinkV2', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.generatePaymentLinkV2(req.body.userid, req.body.orderid);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'generatePaymentLinkV2', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Cart, Receipt & Order Info Endpoints
// =============================================================================

/**
 * POST /getReceiptData
 * Body: { orderid }
 */
router.post('/getReceiptData', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getReceiptData', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getReceiptData(req.body.orderid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getReceiptData', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCartDetails
 * Body: { orderid }
 */
router.post('/v1.0/getCartDetails', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Order Not Found', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getCartDetailsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getCartDetailsV1(req.body.orderid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCartDetailsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getOrderDeliveryInfo
 * Body: { userid, orderid, platform }
 */
router.post('/v1.0/getOrderDeliveryInfo', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderDeliveryInfo', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderDeliveryInfo(req.body.userid, req.body.orderid, req.body.platform);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderDeliveryInfo', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Stock, Customization & Print Settings Endpoints
// =============================================================================

/**
 * POST /v1.0/updateStock
 * Body: { userid, id, type, stock, inStock }
 */
router.post('/v1.0/updateStock', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateStockV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateStockV1(req.body.userid, req.body.id, req.body.type, req.body.stock, req.body.inStock);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateStockV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updateCustomization
 * Body: { userid, itemId, customization }
 */
router.post('/v1.0/updateCustomization', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateCustomizationV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateCustomizationV1(req.body.userid, req.body.itemId, req.body.type || '', req.body.customization);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateCustomizationV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updatePrintSettings
 * Body: { userid, printSettings }
 */
router.post('/v1.0/updatePrintSettings', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updatePrintSettingsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updatePrintConfig(req.body.userid, JSON.stringify(req.body.printSettings || req.body.config || ''));

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updatePrintSettingsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Delivery Address Endpoints
// =============================================================================

/**
 * POST /v1.0/addDeliveryAddress
 * Body: { userid, custMobile, custName, address, addressJson }
 */
router.post('/v1.0/addDeliveryAddress', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addDeliveryAddress', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.addDeliveryAddress(req.body.userid, req.body.custMobile, req.body.custName, req.body.address, req.body.addressJson);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addDeliveryAddress', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getDeliveryAddress
 * Body: { userid, custMobile }
 */
router.post('/v1.0/getDeliveryAddress', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getDeliveryAddressV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getDeliveryAddressV1(req.body.userid, req.body.custMobile);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getDeliveryAddressV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// POS Cart & Order Management Endpoints
// =============================================================================

/**
 * POST /v1.0/clearCartPos
 * Body: { orderId }
 */
router.post('/v1.0/clearCartPos', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'clearCartPosV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderId) {
            response.responseMessage = 'Invalid request: orderId is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.clearCartPosV1(req.body.orderId);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'clearCartPosV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/generateDailyOrderNumber
 * Body: { userid }
 */
router.post('/v1.0/generateDailyOrderNumber', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'generateDailyOrderNumberV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.generateDailyOrderNumberV1(req.body.userid);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
            response.response = spResObj;
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'generateDailyOrderNumberV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/cancelPosOrder
 * Body: { orderId }
 */
router.post('/v1.0/cancelPosOrder', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'cancelPosOrderV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderId) {
            response.responseMessage = 'Invalid request: orderId is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.cancelPosOrderV1(req.body.orderId, req.body.reason || '', req.body.platform || '');

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'cancelPosOrderV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Image Gallery Endpoints
// =============================================================================

/**
 * POST /v1.0/insertImageGallery
 * Body: { userid, filename, filecode, parentid, fileurl, filetype }
 */
router.post('/v1.0/insertImageGallery', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'insertImageGalleryV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.insertImageGalleryV1(req.body.userid, req.body.filename, req.body.filecode, req.body.parentid, req.body.fileurl, req.body.filetype);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'insertImageGalleryV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updateImageGallery
 * Body: { userid, filecode }
 */
router.post('/v1.0/updateImageGallery', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updateImageGalleryV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updateImageGalleryV1(req.body.userid, req.body.filecode);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateImageGalleryV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Cart Management Endpoints (Complex Loop Logic)
// =============================================================================

/**
 * POST /addToCart
 * Body: { userid, items[], orderId, custMobile, custName, currency }
 * Loops through items, calls addItemToCart for each
 */
router.post('/addToCart', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addToCart', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, items, orderId, custMobile, custName, currency } = req.body;
        const insertObjs = [];

        for (const item of (items || [])) {
            if (item.itemPrice && parseFloat(item.itemPrice) > 0) {
                const result = await OrderServices.addItemToCart(
                    userid,
                    item.productId,
                    item.productName,
                    String(item.quantity),
                    String(item.itemPrice),
                    currency,
                    custMobile,
                    custName,
                    JSON.stringify(req.body),
                    orderId,
                    item.sizeId || '',
                    '',
                    'add',
                    item.itemImage || '',
                    item.actualName || '',
                    item.sizeWords || '',
                    item.customization || ''
                );
                if (result.length > 0) insertObjs.push(result[0]);
            }
        }

        if (insertObjs.length > 0 && insertObjs[0].Extra && insertObjs[0].Extra.includes('|')) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addToCart', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /removeFromCart
 * Body: { userid, items[], orderId, custMobile, custName, currency }
 * Loops through items, calls removeItemFromCart for each
 */
router.post('/removeFromCart', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'removeFromCart', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, items, orderId, custMobile, custName, currency } = req.body;
        const insertObjs = [];

        for (const item of (items || [])) {
            if (item.itemPrice && parseFloat(item.itemPrice) > 0) {
                const result = await OrderServices.removeItemFromCart(
                    userid,
                    item.productId,
                    item.productName,
                    String(item.quantity),
                    String(item.itemPrice),
                    currency,
                    custMobile,
                    custName,
                    JSON.stringify(req.body),
                    orderId,
                    item.sizeId || '',
                    '',
                    'remove',
                    item.itemImage || '',
                    item.actualName || '',
                    item.sizeWords || '',
                    item.customization || ''
                );
                if (result.length > 0) insertObjs.push(result[0]);
            }
        }

        if (insertObjs.length > 0 && insertObjs[0].Extra && insertObjs[0].Extra.includes('|')) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'removeFromCart', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /removeItemFromCart
 * Body: { userid, itemId, orderId }
 */
router.post('/removeItemFromCart', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'removeItemFromCart', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const result = await OrderServices.removeItemFromCart(
            req.body.userid,
            req.body.itemId,
            '', '', '', '', '', '',
            JSON.stringify(req.body),
            req.body.orderId,
            '', '', 'remove_item', '', '', '', ''
        );

        if (result.length > 0) {
            if (result[0].Id === 'Y') {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            } else {
                response.responseCode = '02';
                response.responseMessage = 'Item Deletion Failed';
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'removeItemFromCart', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /clearCart
 * Body: { userid, orderId }
 */
router.post('/clearCart', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Clear Cart Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'clearCart', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const result = await OrderServices.removeItemFromCart(
            req.body.userid,
            '', '', '', '', '', '', '',
            JSON.stringify(req.body),
            req.body.orderId,
            '', '', 'clear', '', '', '', ''
        );

        if (result.length > 0 && result[0].Extra && result[0].Extra.includes('|')) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'clearCart', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Complex Data Aggregation Endpoints
// =============================================================================

/**
 * POST /v1.0/generateOrderNumber
 * Body: { userid, custMobile, orderType, orderTrack }
 */
router.post('/v1.0/generateOrderNumber', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'generateOrderV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.generateOrderV1(req.body.userid, req.body.custMobile, req.body.orderType, req.body.orderTrack);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'generateOrderV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getReceiptPrintData
 * Body: { orderid }
 * Returns receipt data grouped by orderid with items
 */
router.post('/getReceiptPrintData', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPrintReceiptData', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPrintReceiptData(req.body.orderid);

        if (spResObj.length > 0) {
            // Group by orderid
            const grouped = {};
            for (const row of spResObj) {
                if (!grouped[row.orderid]) {
                    grouped[row.orderid] = { ...row, items: [] };
                }
                grouped[row.orderid].items.push({
                    id: row.id,
                    item_price: row.item_price,
                    product_id: row.product_id,
                    quantity: row.quantity,
                    total_price: row.total_price,
                    item_id: row.item_id,
                    item_name: row.item_name,
                    currency: 'INR',
                    size_id: row.size_id,
                    itemImage: row.item_image,
                    actualName: row.actual_name,
                    sizeWords: row.size_words
                });
            }

            response.responseCode = '00';
            response.responseMessage = 'Order Details Fetched Successfully';
            response.response = Object.values(grouped);
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPrintReceiptData', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /getReceiptPrintDataV2
 * Body: { orderid }
 * Returns receipt data V2 grouped by orderid with items
 */
router.post('/getReceiptPrintDataV2', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Order Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPrintReceiptDataV2', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPrintReceiptDataV2(req.body.orderid);

        if (spResObj.length > 0) {
            const grouped = {};
            for (const row of spResObj) {
                if (!grouped[row.orderid]) {
                    grouped[row.orderid] = { ...row, items: [] };
                }
                grouped[row.orderid].items.push({
                    id: row.id,
                    item_price: row.item_price,
                    product_id: row.product_id,
                    quantity: row.quantity,
                    total_price: row.total_price,
                    item_id: row.item_id,
                    item_name: row.item_name,
                    currency: 'INR',
                    size_id: row.size_id,
                    itemImage: row.item_image,
                    actualName: row.actual_name,
                    sizeWords: row.size_words
                });
            }

            response.responseCode = '00';
            response.responseMessage = 'Order Details Fetched Successfully';
            response.response = Object.values(grouped);
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPrintReceiptDataV2', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getOrderDetails
 * Body: { orderid, purpose }
 */
router.post('/v1.0/getOrderDetails', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderDetailsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderDetailsV1(req.body.orderid, req.body.purpose);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderDetailsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCustomerList
 * Body: { userid, digit }
 * Combines customer data with addresses
 */
router.post('/v1.0/getCustomerList', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getCustomerListV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.fetchCustomerV1(req.body.userid, req.body.digit);

        if (spResObj.length > 0) {
            const addressResult = await OrderServices.fetchCustomerAddressV1(req.body.userid, req.body.digit);
            const customerList = spResObj.map(c => ({
                ...c,
                addresses: addressResult.filter(a => a.customer_mobile === c.customer_mobile)
            }));

            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = customerList;
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCustomerListV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/fetchCustomerDetails
 * Body: { userid, digit }
 * Combines customer data with addresses (duplicate of getCustomerList)
 */
router.post('/v1.0/fetchCustomerDetails', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'fetchCustomerDetailsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.fetchCustomerV1(req.body.userid, req.body.digit);

        if (spResObj.length > 0) {
            const addressResult = await OrderServices.fetchCustomerAddressV1(req.body.userid, req.body.digit);
            const customerList = spResObj.map(c => ({
                ...c,
                addresses: addressResult.filter(a => a.customer_mobile === c.customer_mobile)
            }));

            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = customerList;
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'fetchCustomerDetailsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getDeliveryChargesAndDiscount
 * Body: { userid }
 * Combines delivery charges and discount data
 */
router.post('/v1.0/getDeliveryChargesAndDiscount', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getDeliveryChargesAndDiscountV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const deliveryCharges = await OrderServices.getDeliveryChargesV1(req.body.userid);
        const discount = await OrderServices.getOrderDiscountV1(req.body.userid);

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.response = { deliveryCharges, discount };

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getDeliveryChargesAndDiscountV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Miscellaneous Endpoints
// =============================================================================

/**
 * POST /v1.0/getPosOrderCustomizations
 * Body: { userid }
 */
router.post('/v1.0/getPosOrderCustomizations', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosOrderCustomizationsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosOrderCustomizationsV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosOrderCustomizationsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/addPrinter
 * Body: { userid, printerName, printerAlias }
 */
router.post('/v1.0/addPrinter', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addPrinterV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.addPrinterV1(req.body.userid, req.body.printerName, req.body.printerAlias);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addPrinterV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getPrinters
 * Body: { userid }
 */
router.post('/v1.0/getPrinters', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPrintersV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPrintersV1(req.body.userid);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPrintersV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/addPrinterCodeToItem
 * Body: { userid, itemId, printerCode, printerAlias }
 */
router.post('/v1.0/addPrinterCodeToItem', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addPrinterCodeToItemV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.addPrinterCodeToItemV1(req.body.userid, req.body.itemId, req.body.printerCode, req.body.printerAlias);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addPrinterCodeToItemV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/updatePosDiscount
 * Body: { userid, discount, chargeType, orderType }
 */
router.post('/v1.0/updatePosDiscount', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'updatePosDiscountV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.updatePosDiscountV1(req.body.userid, req.body.discount, req.body.chargeType, req.body.orderType);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updatePosDiscountV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/deletePosDiscount
 * Body: { userid, discountId }
 */
router.post('/v1.0/deletePosDiscount', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'deletePosDiscountV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.deletePosDiscountV1(req.body.userid, req.body.discountId);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deletePosDiscountV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/Order/changeCustomer
 * Body: { userid, orderId, custMobile, custName, platform }
 */
router.post('/v1.0/Order/changeCustomer', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'changeCustomerOrderV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.changeCustomerOrderV1(req.body.userid, req.body.orderId, req.body.custMobile, req.body.custName, req.body.platform);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'changeCustomerOrderV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/Pos/addPaymentMethodOption
 * Body: { userid, paymentMethod }
 */
router.post('/v1.0/Pos/addPaymentMethodOption', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addPaymentMethodOptionPosV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.addPaymentMethodOptionPosV1(req.body.userid, req.body.paymentMethod);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addPaymentMethodOptionPosV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/Pos/deletePaymentMethodOption
 * Body: { userid, paymentMethodId }
 */
router.post('/v1.0/Pos/deletePaymentMethodOption', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'deletePaymentMethodOptionPosV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.deletePaymentMethodOptionPosV1(req.body.userid, req.body.paymentMethodId);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deletePaymentMethodOptionPosV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/Pos/addCustomization
 * Body: { userid, customization, customizationType }
 */
router.post('/v1.0/Pos/addCustomization', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addCustomizationPosV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.addCustomizationPosV1(req.body.userid, req.body.customization, req.body.customizationType);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addCustomizationPosV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/Pos/deleteCustomization
 * Body: { userid, customizationId }
 */
router.post('/v1.0/Pos/deleteCustomization', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'deleteCustomizationPosV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.deleteCustomizationPosV1(req.body.userid, req.body.customizationId);

        if (spResObj.length > 0) {
            const spResult = spResObj[0];
            if (spResult.Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResult.Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deleteCustomizationPosV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getMediaGallery
 * Body: { userid, directory }
 */
router.post('/v1.0/getMediaGallery', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getMediaGalleryV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getMediaGalleryV1(req.body.userid, req.body.directory);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getMediaGalleryV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v2.0/getPosOrders
 * Body: { userid, status, fromDate, toDate }
 */
router.post('/v2.0/getPosOrders', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', data: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosOrdersOrdersV2', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosOrdersOrdersV2(req.body.userid, req.body.status, req.body.fromDate, req.body.toDate);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosOrdersOrdersV2', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getOrderReceiptDetails
 * Body: { orderid, platform }
 * Combines receipt details with items
 */
router.post('/v1.0/getOrderReceiptDetails', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderReceiptDetailsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderid) {
            response.responseMessage = 'Invalid request: orderid is required';
            return res.status(200).json(response);
        }

        const receiptDetails = await OrderServices.getReceiptDetailsV1(req.body.orderid, req.body.platform || '');
        const receiptItems = await OrderServices.getReceiptDetailsItemsV1(req.body.orderid, req.body.platform || '');

        if (receiptDetails.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = {
                ...receiptDetails[0],
                items: receiptItems
            };
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderReceiptDetailsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/printKot
 * Body: { orderId }
 * Gets POS order details and prints KOT
 */
router.post('/v1.0/printKot', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'printKotV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.orderId) {
            response.responseMessage = 'Invalid request: orderId is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosOrderDetailsV1(req.body.orderId);

        if (spResObj.length > 0) {
            const spPrintKot = await OrderServices.printKotV1(req.body.orderId, 'pos');

            if (spPrintKot.length > 0) {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
                response.response = spResObj;
            } else {
                response.responseCode = '02';
                response.responseMessage = 'KOT FAILED';
            }
        } else {
            response.responseCode = '02';
            response.responseMessage = 'ORDER NOT FOUND';
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'printKotV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /assignDeliveryPerson
 * Body: { userid, orderid, deliveryPersonId }
 * Assigns delivery person (DB-only part; WhatsApp notifications skipped)
 */
router.post('/assignDeliveryPerson', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'assignDeliveryPerson', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.assignDeliveryPerson(req.body.userid, req.body.orderid, req.body.deliveryPersonId);

        if (spResObj.length > 0) {
            if (spResObj[0].Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResObj[0].Message;
            response.response = spResObj[0];
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'assignDeliveryPerson', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getMerchantMenuItems
 * Body: { userid }
 * Note: C# version has menu sync logic; this returns DB data only
 */
router.post('/v1.0/getMerchantMenuItems', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getMerchantMenuItemsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getCatalogItemsV1(req.body.userid, '');

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getMerchantMenuItemsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/addCatalogItems
 * Body: { userid, item_name, item_id, ... }
 * Alias for insertCatalogItem
 */
router.post('/v1.0/addCatalogItems', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Item Addition Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'addCatalogItemsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await OrderServices.insertCatalogItemV1(
            b.userid, b.item_name, b.item_id, b.status, b.item_description, b.dish, b.photo,
            b.item_name_trans || '', b.item_description_trans || '', b.category, b.ratings || '',
            b.price, b.discount || '', b.discount_price || '', b.size || '', b.size_id || '',
            b.size_trans || '', b.icon_dish || '', b.position || '', b.cat_id || '',
            b.category_name || '', b.sub_category || '', b.category_description || '',
            b.customizations || ''
        );

        if (spResObj.length > 0) {
            if (spResObj[0].Id === 'Y') {
                response.responseCode = '00';
            }
            response.responseMessage = spResObj[0].Message;
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'addCatalogItemsV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// =============================================================================
// Complex Aggregation Endpoints (Order Summary Data)
// =============================================================================

/**
 * POST /getOrderSummaryData
 * Body: { userid, fromDate, toDate }
 * Aggregates order summary with payment breakdown
 */
router.post('/getOrderSummaryData', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Data Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderSummaryData', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderSummaryReport(req.body.userid, req.body.fromDate, req.body.toDate);

        if (spResObj.length > 0) {
            let amount = 0, totalCash = 0, totalUPI = 0, totalCard = 0;
            let totalDelivery = 0, totalPlatform = 0, totalMessage = 0;

            for (const e of spResObj) {
                amount += parseFloat(e.totalOrderPrice || 0);
                totalDelivery += parseFloat(e.delivery_fee || 0);
                totalPlatform += parseFloat(e.charges || 0) + parseFloat(e.gst || 0);

                if (e.payment_mode === 'cod' || e.payment_mode === 'cash') {
                    totalCash += parseFloat(e.totalOrderPrice || 0);
                }
                if (e.payment_mode === 'UPI') {
                    totalUPI += parseFloat(e.totalOrderPrice || 0);
                }
                if (e.payment_mode === 'card') {
                    totalCard += parseFloat(e.totalOrderPrice || 0);
                }
            }

            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.fromDate = req.body.fromDate;
            response.toDate = req.body.toDate;
            response.totalSummaryAmount = String(amount);
            response.response = spResObj;
            response.data2 = {
                fromDate: req.body.fromDate,
                toDate: req.body.toDate,
                totalSummaryAmount: String(amount),
                totalCardCollectedAmount: String(totalCard),
                totalCashCollectedAmount: String(totalCash),
                totalDeliveryCharges: String(totalDelivery),
                totalMessageCharges: String(totalMessage),
                totalPlatformCharges: String(totalPlatform),
                totalUPICollectedAmount: String(totalUPI)
            };
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderSummaryData', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getOrderSummaryData
 * Body: { userid, fromDate, toDate }
 * Aggregates online + POS order summary
 */
router.post('/v1.0/getOrderSummaryData', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Data Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getOrderSummaryDataV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getOrderSummaryReportV1(req.body.userid, req.body.fromDate, req.body.toDate);
        const spPosResObj = await OrderServices.getPosOrderSummaryReportV1(req.body.userid, req.body.fromDate, req.body.toDate);

        let amount = 0, totalCash = 0, totalUPI = 0, totalCard = 0;
        let totalDelivery = 0, totalPlatform = 0, totalMessage = 0;
        let homeDeliveries = 0, takeways = 0, dinning = 0, carOrders = 0;
        const allOrders = [];

        const processList = (list) => {
            for (const e of list) {
                allOrders.push(e);
                amount += parseFloat(e.totalOrderPrice || 0);
                totalDelivery += parseFloat(e.delivery_fee || 0);
                totalPlatform += parseFloat(e.charges || 0) + parseFloat(e.gst || 0);

                if (e.payment_mode === 'cod' || e.payment_mode === 'cash') {
                    totalCash += parseFloat(e.totalOrderPrice || 0);
                }
                if (e.payment_mode === 'UPI') {
                    totalUPI += parseFloat(e.totalOrderPrice || 0);
                }
                if (e.payment_mode === 'card') {
                    totalCard += parseFloat(e.totalOrderPrice || 0);
                }

                if (e.orderType === 'home_delivery') homeDeliveries++;
                if (e.orderType === 'takeaway') takeways++;
                if (e.orderType === 'car_order') carOrders++;
                if (e.orderType === 'dining' || e.orderType === 'dinning') dinning++;
            }
        };

        if (spResObj.length > 0) processList(spResObj);
        if (spPosResObj.length > 0) processList(spPosResObj);

        if (allOrders.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.fromDate = req.body.fromDate;
            response.toDate = req.body.toDate;
            response.totalSummaryAmount = String(amount);
            response.response = allOrders;
            response.data2 = {
                fromDate: req.body.fromDate,
                toDate: req.body.toDate,
                totalSummaryAmount: String(amount),
                totalCardCollectedAmount: String(totalCard),
                totalCashCollectedAmount: String(totalCash),
                totalDeliveryCharges: String(totalDelivery),
                totalMessageCharges: String(totalMessage),
                totalPlatformCharges: String(totalPlatform),
                totalUPICollectedAmount: String(totalUPI),
                homeDeliveries: String(homeDeliveries),
                takeways: String(takeways),
                dinning: String(dinning),
                carOrders: String(carOrders)
            };
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderSummaryDataV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getPosOrdersSummaryData
 * Body: { userid, fromDate, toDate }
 * Aggregates POS order summary
 */
router.post('/v1.0/getPosOrdersSummaryData', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Data Not Found', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'getPosOrdersSummaryDataV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await OrderServices.getPosOrdersOrdersV2(req.body.userid, 'completed', req.body.fromDate, req.body.toDate);

        if (spResObj.length > 0) {
            let amount = 0, totalCash = 0, totalUPI = 0, totalCard = 0;
            let totalDelivery = 0, totalPlatform = 0, totalMessage = 0;

            for (const e of spResObj) {
                amount += parseFloat(e.totalOrderPrice || 0);
                totalDelivery += parseFloat(e.delivery_fee || 0);
                totalPlatform += parseFloat(e.charges || 0) + parseFloat(e.gst || 0);

                if (e.payment_mode === 'cod' || e.payment_mode === 'cash') {
                    totalCash += parseFloat(e.totalOrderPrice || 0);
                }
                if (e.payment_mode === 'UPI') {
                    totalUPI += parseFloat(e.totalOrderPrice || 0);
                }
                if (e.payment_mode === 'card') {
                    totalCard += parseFloat(e.totalOrderPrice || 0);
                }
            }

            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.fromDate = req.body.fromDate;
            response.toDate = req.body.toDate;
            response.totalSummaryAmount = String(amount);
            response.response = spResObj;
            response.data2 = {
                fromDate: req.body.fromDate,
                toDate: req.body.toDate,
                totalSummaryAmount: String(amount),
                totalCardCollectedAmount: String(totalCard),
                totalCashCollectedAmount: String(totalCash),
                totalDeliveryCharges: String(totalDelivery),
                totalMessageCharges: String(totalMessage),
                totalPlatformCharges: String(totalPlatform),
                totalUPICollectedAmount: String(totalUPI)
            };
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getPosOrdersSummaryDataV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ============================================================================
// REMAINING HYBRID / EXTERNAL ENDPOINTS 
// ============================================================================

// ---------------------------------------------------------------------------
// v1.0/test — Simple health-check
// ---------------------------------------------------------------------------
router.post('/v1.0/test', async (req, res) => {
    const response = { responseCode: '00', responseMessage: 'SUCCESS', response: null };
    try {
        const utcNow = new Date().toISOString();
        response.response = utcNow;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '01';
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// v1.0/getAllOrderData — Returns all orders for an admin
// ---------------------------------------------------------------------------
router.post('/v1.0/getAllOrderData', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };
    try {
        requestLogger.logRequest(controllerName, 'getAllOrderData', userId, ipAddress, req.body);

        const spResObj = await OrderServices.getOrderDataV1(req.body.adminId);

        if (spResObj.length > 0) {
            // TODO: C# calls orderObj.toOrderList(spResObj1) to transform raw SP response.
            // The GetAllOrdersDataSPResponse.toOrderList() model method was in PaynowAPI.Objects.Model
            // which is no longer available. Response shape may differ from C#.
            response.responseCode = '00';
            response.responseMessage = 'Orders Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAllOrderData', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// v1.0/getOrderAnalytics — Aggregates order analytics from raw order data
// ---------------------------------------------------------------------------
router.post('/v1.0/getOrderAnalytics', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };
    try {
        requestLogger.logRequest(controllerName, 'getOrderAnalytics', userId, ipAddress, req.body);

        const spResObj = await OrderServices.getOrderDataV1(req.body.userid);

        if (spResObj.length > 0) {
            let accepted = 0, cart = 0, completed = 0, delivered = 0, Paid = 0, ready_for_takeway = 0, received = 0, rejected = 0, totalOrders = 0;
            let acceptedAmount = 0, cartAmount = 0, completedAmount = 0, deliveredAmount = 0, PaidAmount = 0, ready_for_takewayAmount = 0, receivedAmount = 0, rejectedAmount = 0, totalOrdersAmount = 0;

            for (const order of spResObj) {
                const price = parseFloat(order.totalOrderPrice) || 0;
                switch (order.status) {
                    case 'accepted':
                        accepted++; totalOrders++; acceptedAmount += price; totalOrdersAmount += price; break;
                    case 'cart':
                        cart++; cartAmount += price; break;
                    case 'completed':
                        completed++; totalOrders++; completedAmount += price; totalOrdersAmount += price;
                        if (order.orderType === 'home_delivery') { delivered++; deliveredAmount += price; }
                        break;
                    case 'delivered':
                        delivered++; totalOrders++; deliveredAmount += price; totalOrdersAmount += price; break;
                    case 'Paid':
                        Paid++; totalOrders++; PaidAmount += price; totalOrdersAmount += price; break;
                    case 'ready_for_takeway':
                        ready_for_takeway++; totalOrders++; ready_for_takewayAmount += price; totalOrdersAmount += price; break;
                    case 'received':
                        received++; totalOrders++; receivedAmount += price; totalOrdersAmount += price; break;
                    case 'rejected':
                        rejected++; totalOrders++; rejectedAmount += price; totalOrdersAmount += price; break;
                }
            }

            response.responseCode = '00';
            response.responseMessage = 'Orders Fetched Successfully';
            response.response = {
                acceptedOrders: String(accepted), completedOrders: String(completed),
                deliveredOrders: String(delivered), initiatedOrders: String(cart),
                paidOrders: String(Paid), readyForTakewayOrders: String(ready_for_takeway),
                receivedOrders: String(received), rejectedOrders: String(rejected),
                totalOrders: String(totalOrders),
                acceptedOrdersAmount: String(acceptedAmount), completedOrdersAmount: String(completedAmount),
                deliveredOrdersAmount: String(deliveredAmount), initiatedOrdersAmount: String(cartAmount),
                paidOrdersAmount: String(PaidAmount), readyForTakewayOrdersAmount: String(ready_for_takewayAmount),
                receivedOrdersAmount: String(receivedAmount), rejectedOrdersAmount: String(rejectedAmount),
                totalOrdersAmount: String(totalOrdersAmount)
            };
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderAnalytics', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// getOrderAnalyticsData — Returns analytics from two SP calls
// ---------------------------------------------------------------------------
router.post('/getOrderAnalyticsData', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    try {
        requestLogger.logRequest(controllerName, 'getOrderAnalyticsData', userId, ipAddress, req.body);

        const [spResObj, spResObj2] = await Promise.all([
            OrderServices.getOrderAnalyticsV1(req.body.userid, req.body.interval || ''),
            OrderServices.getOrderAnalytics2(req.body.userid, req.body.interval || '')
        ]);

        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = { data1: spResObj[0], data2: spResObj2 };
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getOrderAnalyticsData', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// placeOrderV1 — Insert catalog order items + WhatsApp notification
// ---------------------------------------------------------------------------
router.post('/placeOrderV1', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };
    try {
        requestLogger.logRequest(controllerName, 'placeOrderV1', userId, ipAddress, req.body);

        const { items, custMobile, custName, userid, currency, orderId } = req.body;
        const insertObjs = [];
        let itemCount = 0;
        let orderPrice = 0;

        for (const item of items) {
            const insertObj = await OrderServices.insertCatelogOrder(
                userid, item.productId, item.productName, String(item.quantity),
                String(item.itemPrice), currency, custMobile, custName,
                JSON.stringify(req.body), orderId, '', ''
            );
            insertObjs.push(insertObj[0] || insertObj);
            itemCount++;
            orderPrice += (parseFloat(item.quantity) * parseFloat(item.itemPrice));
        }

        requestLogger.logRequest(controllerName, 'placeOrderV1 insertObjs', userId, ipAddress, insertObjs);

        if (insertObjs.length > 0 && insertObjs[0].Extra && insertObjs[0].Extra.includes('|')) {
            const spResParams = insertObjs[0].Extra.split('|');
            const orderType = spResParams[0];
            const customerName = spResParams[2];

            const spCredentialsObj = await OrderServices.getWhatsappCredentials(userid, '');

            // Core billing guard — suspended/capped CORE tenants skip
            // transactional sends; DIRECT tenants unaffected. Fail-open.
            let coreSendBlocked = false;
            try {
                const msgGuard = await coreMessagingGuard.checkMessagingAllowed({ userRef: userid });
                coreSendBlocked = !msgGuard.allowed;
            } catch (_) { /* fail-open */ }

            if (spCredentialsObj.length > 0 && !coreSendBlocked) {
                const creds = spCredentialsObj[0];
                const requestUrl = `https://graph.facebook.com/v17.0/${creds.phone_no_id}/messages`;
                const sendGridToken = creds.token;

                if (orderType === 'dinning') {
                    const message = `Thank you for your order, ${customerName}! Our team is preparing your meal, and it will be served shortly. We hope you enjoy your dining experience!`;
                    const payload = whatsappUtils.createTemplatePayLoads('dinning_order_accepted', [custMobile, message]);
                    requestLogger.logRequest(controllerName, 'placeOrderV1 payload', userId, ipAddress, payload);
                    const apiResponse = whatsappUtils.sendMessage(requestUrl, sendGridToken, payload);
                    requestLogger.logRequest(controllerName, 'placeOrderV1 whatsapp response', userId, ipAddress, apiResponse);
                } else {
                    // Order type selection - fetch template from library and send interactive message
                    const spTemplateOrderConfigObj = await WhatsappServices.getTemplateFromLibrary(creds.userid, 'order_config_types');

                    if (spTemplateOrderConfigObj.length > 0) {
                        const orderTypes = spTemplateOrderConfigObj[0].message;
                        const payload = whatsappUtils.createTemplatePayLoads('order_type_options', [custMobile, orderTypes]);
                        const apiResponse = whatsappUtils.sendMessage(requestUrl, sendGridToken, payload);
                        requestLogger.logRequest(controllerName, 'placeOrderV1 order type response', userId, ipAddress, apiResponse);

                        try {
                            const responseObj = JSON.parse(apiResponse);
                            const trackId = responseObj.messages && responseObj.messages[0] ? responseObj.messages[0].id : '';
                            await WhatsappServices.attachOrderTrackingId(orderId, trackId, 'order_type');

                            const orderTypesArr = orderTypes.split(' | ');
                            if (orderTypesArr.length > 0) {
                                await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, 'Please Select Your Prefrence', trackId, '1', 'text', '');
                                for (const option of orderTypesArr) {
                                    await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, option, '', '1', 'button', '');
                                }
                            }
                        } catch (parseErr) {
                            requestLogger.logError(controllerName, 'placeOrderV1 order type parse', userId, ipAddress, parseErr);
                        }
                    }
                }
            }
        }

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'placeOrderV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// v1.0/placePosOrder — Place POS order with items, payment, daily order #
// ---------------------------------------------------------------------------
router.post('/v1.0/placePosOrder', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Place Order Failed', response: null };
    try {
        requestLogger.logRequest(controllerName, 'placePosOrderV1', userId, ipAddress, req.body);

        const { userid, custMobile, custName, orderId, items, orderStatus, paymentMode, address, tableNo, receivedAmount, currency } = req.body;

        if (!orderId) {
            response.responseMessage = 'Incorrect Orderid';
            return res.status(200).json(response);
        }

        // 1. Delete removed items (compare prev items vs new items)
        const prevItems = await OrderServices.getPosOrderItemsV1(orderId);
        if (prevItems.length > 0) {
            for (const prevItem of prevItems) {
                let isDelete = true;
                for (const newItem of (items || [])) {
                    if (newItem.productId === prevItem.product_id && newItem.sizeId === prevItem.size_id) {
                        isDelete = false;
                    }
                }
                if (isDelete) {
                    await OrderServices.clearCartPosV1(prevItem.id);
                }
            }
        }

        // 2. Insert payment record (skip if unpaid)
        if (paymentMode !== 'unpaid') {
            await OrderServices.insertPaymentRecordPosV1(userid, orderId, String(receivedAmount || 0), paymentMode || '');
        }

        // 3. Branch on payment mode
        if (paymentMode === 'cash') {
            // Cash: generate daily order number
            const generateOrderNumber = await OrderServices.generateDailyOrderNumberV1(userid);

            if (generateOrderNumber.length > 0) {
                const dailyOrderNumber = generateOrderNumber[0].Extra || '';
                let orderPrice = 0;

                if (orderId) {
                    for (const item of (items || [])) {
                        response.responseCode = '00';
                        response.responseMessage = 'Place Order Sucessfully';
                        await OrderServices.placePosOrderV1(
                            userid, item.productId || '', item.productName || '', String(item.quantity || 1),
                            String(item.itemPrice || 0), currency || 'INR', custMobile || '', custName || '',
                            JSON.stringify(req.body), orderId, item.sizeId || '', '',
                            'add', item.itemImage || '', item.actualName || '',
                            item.sizeWords || '', item.customization || '',
                            orderStatus || '', paymentMode || '', address || '', tableNo || '', dailyOrderNumber, 'pos'
                        );
                        orderPrice += (parseFloat(item.quantity || 1) * parseFloat(item.itemPrice || 0));
                    }
                }

                const insertMainOrderObj = await OrderServices.placePosOrderMainV1(
                    userid, custMobile || '', custName || '', orderId, String(orderPrice),
                    orderStatus || '', paymentMode || '', address || '', tableNo || '', dailyOrderNumber
                );

                if (insertMainOrderObj.length > 0) {
                    response.responseCode = '00';
                    response.responseMessage = 'SUCCESS';
                    const cartDetailsNew = await OrderServices.getPosOrderMainDetailsV1(orderId);
                    response.response = [cartDetailsNew];
                }
            }
        } else {
            // Non-cash: no daily order number
            const dailyOrderNumber = null;
            let orderPrice = 0;

            for (const item of (items || [])) {
                response.responseCode = '00';
                response.responseMessage = 'Place Order Sucessfully';
                await OrderServices.placePosOrderV1(
                    userid, item.productId || '', item.productName || '', String(item.quantity || 1),
                    String(item.itemPrice || 0), currency || 'INR', custMobile || '', custName || '',
                    JSON.stringify(req.body), orderId, item.sizeId || '', '',
                    'add', item.itemImage || '', item.actualName || '',
                    item.sizeWords || '', item.customization || '',
                    orderStatus || '', paymentMode || '', address || '', tableNo || '', dailyOrderNumber, 'pos'
                );
                orderPrice += (parseFloat(item.quantity || 1) * parseFloat(item.itemPrice || 0));
            }

            const insertMainOrderObj = await OrderServices.placePosOrderMainV1(
                userid, custMobile || '', custName || '', orderId, String(orderPrice),
                orderStatus || '', paymentMode || '', address || '', tableNo || '', dailyOrderNumber
            );

            if (insertMainOrderObj.length > 0) {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
                const cartDetailsNew = await OrderServices.getPosOrderMainDetailsV1(orderId);
                response.response = [cartDetailsNew];
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'placePosOrderV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// v2.0/placePosOrder — Place POS order V2 (with delivery partner dispatch)
// ---------------------------------------------------------------------------
router.post('/v2.0/placePosOrder', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };
    try {
        requestLogger.logRequest(controllerName, 'placePosOrderV2', userId, ipAddress, req.body);

        const { userid, custMobile, custName, orderId, items, orderStatus, paymentMode, address, tableNo, receivedAmount, currency } = req.body;

        if (!orderId) {
            response.responseMessage = 'Incorrect Orderid';
            return res.status(200).json(response);
        }

        // 1. Delete removed items (compare prev items vs new items)
        const prevItems = await OrderServices.getPosOrderItemsV1(orderId);
        if (prevItems.length > 0) {
            for (const prevItem of prevItems) {
                let isDelete = true;
                for (const newItem of (items || [])) {
                    if (newItem.productId === prevItem.product_id && newItem.sizeId === prevItem.size_id) {
                        isDelete = false;
                    }
                }
                if (isDelete) {
                    await OrderServices.clearCartPosV1(prevItem.id);
                }
            }
        }

        // 2. Insert payment record (skip if unpaid)
        if (paymentMode !== 'unpaid') {
            await OrderServices.insertPaymentRecordPosV1(userid, orderId, String(receivedAmount || 0), paymentMode || '');
        }

        // 3. Branch on payment mode (6 modes generate daily order number)
        const paidModes = ['cash', 'Google Pay', 'PhonePe', 'Paytm', 'Credit Card', 'Debit Card'];
        if (paidModes.includes(paymentMode)) {
            // Paid mode: generate daily order number
            const generateOrderNumber = await OrderServices.generateDailyOrderNumberV1(userid);

            if (generateOrderNumber.length > 0) {
                const dailyOrderNumber = generateOrderNumber[0].Extra || '';
                let orderPrice = 0;

                for (const item of (items || [])) {
                    response.responseCode = '00';
                    response.responseMessage = 'Place Order Sucessfully';
                    await OrderServices.placePosOrderV1(
                        userid, item.productId || '', item.productName || '', String(item.quantity || 1),
                        String(item.itemPrice || 0), currency || 'INR', custMobile || '', custName || '',
                        JSON.stringify(req.body), orderId, item.sizeId || '', '',
                        'add', item.itemImage || '', item.actualName || '',
                        item.sizeWords || '', item.customization || '',
                        orderStatus || '', paymentMode || '', address || '', tableNo || '', dailyOrderNumber, 'pos'
                    );
                    orderPrice += (parseFloat(item.quantity || 1) * parseFloat(item.itemPrice || 0));
                }

                const insertMainOrderObj = await OrderServices.placePosOrderMainV2(
                    userid, custMobile || '', custName || '', orderId, String(orderPrice),
                    orderStatus || '', paymentMode || '', address || '', tableNo || '', dailyOrderNumber
                );

                if (insertMainOrderObj.length > 0) {
                    response.responseCode = '00';
                    response.responseMessage = 'SUCCESS';
                    const cartDetailsNew = await OrderServices.getPosOrderMainDetailsV1(orderId);
                    response.response = [cartDetailsNew];
                }
            }
        } else {
            // Other modes: no daily order number
            const dailyOrderNumber = null;
            let orderPrice = 0;

            for (const item of (items || [])) {
                response.responseCode = '00';
                response.responseMessage = 'Place Order Sucessfully';
                await OrderServices.placePosOrderV1(
                    userid, item.productId || '', item.productName || '', String(item.quantity || 1),
                    String(item.itemPrice || 0), currency || 'INR', custMobile || '', custName || '',
                    JSON.stringify(req.body), orderId, item.sizeId || '', '',
                    'add', item.itemImage || '', item.actualName || '',
                    item.sizeWords || '', item.customization || '',
                    orderStatus || '', paymentMode || '', address || '', tableNo || '', dailyOrderNumber, 'pos'
                );
                orderPrice += (parseFloat(item.quantity || 1) * parseFloat(item.itemPrice || 0));
            }

            const insertMainOrderObj = await OrderServices.placePosOrderMainV2(
                userid, custMobile || '', custName || '', orderId, String(orderPrice),
                orderStatus || '', paymentMode || '', address || '', tableNo || '', dailyOrderNumber
            );

            if (insertMainOrderObj.length > 0) {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
                const cartDetailsNew = await OrderServices.getPosOrderMainDetailsV1(orderId);
                response.response = [cartDetailsNew];
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'placePosOrderV2', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// placeOrder — WhatsApp-integrated order placement with multi-type handling
// (dining, home_delivery, takeaway, car_order)
// ---------------------------------------------------------------------------
router.post('/placeOrder', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '00', responseMessage: 'SUCCESS', response: null };
    try {
        requestLogger.logRequest(controllerName, 'placeOrder', userId, ipAddress, req.body);

        const { orderId } = req.body;

        const spResObj = await OrderServices.getPrintReceiptDataV3(orderId);

        if (spResObj.length > 0) {
            const spResObj1 = spResObj[0];
            let custMobile = (spResObj1.customer_mobile || '').replace(/\+/g, '').replace(/ /g, '');
            const custName = spResObj1.customer_name;

            const spCredentialsObj = await OrderServices.getWhatsappCredentials(spResObj1.fk_user_id, '');

            // Core billing guard — suspended/capped CORE tenants skip
            // transactional sends; DIRECT tenants unaffected. Fail-open.
            let coreSendBlocked = false;
            try {
                const msgGuard = await coreMessagingGuard.checkMessagingAllowed({ userRef: spResObj1.fk_user_id });
                coreSendBlocked = !msgGuard.allowed;
            } catch (_) { /* fail-open */ }

            if (spCredentialsObj.length > 0 && !coreSendBlocked) {
                const creds = spCredentialsObj[0];
                const requestUrl = `https://graph.facebook.com/v17.0/${creds.phone_no_id}/messages`;
                const sendGridToken = creds.token;
                const custNameClean = whatsappUtils.removeEmojis(custName || '');

                if (spResObj1.orderType === 'dining') {
                    await WhatsappServices.placeOrderV1(orderId, 'dining', custNameClean, '', '');

                    const message = `Thank you for your order, ${custName}! Our team is preparing your meal, and it will be served shortly. We hope you enjoy your dining experience!`;
                    const payload = whatsappUtils.createTemplatePayLoads('dinning_order_accepted', [custMobile, message]);
                    requestLogger.logRequest(controllerName, 'placeOrder dining payload', userId, ipAddress, payload);
                    const apiResponse = whatsappUtils.sendMessage(requestUrl, sendGridToken, payload);
                    requestLogger.logRequest(controllerName, 'placeOrder dining response', userId, ipAddress, apiResponse);

                    try {
                        const responseObj = JSON.parse(apiResponse);
                        const trackId = responseObj.messages && responseObj.messages[0] ? responseObj.messages[0].id : '';
                        await WhatsappServices.orderMessagesCountV1(creds.phone_no_id, custMobile);
                        await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, message, trackId, '1', 'text', '');
                        await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, message, trackId, '1', 'text', '');

                        // Insert order option buttons
                        const orderTypesArr = ['Add Item', 'Process Bill'];
                        for (const option of orderTypesArr) {
                            await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, option, '', '1', 'button', '');
                        }
                    } catch (parseErr) {
                        requestLogger.logError(controllerName, 'placeOrder dining parse', userId, ipAddress, parseErr);
                    }

                } else if (spResObj1.orderType === 'home_delivery') {
                    const saveMessage = await WhatsappServices.placeOrderV1(orderId, 'home_delivery', custNameClean, '', '');
                    requestLogger.logRequest(controllerName, 'placeOrder home_delivery saveMessage', userId, ipAddress, saveMessage);

                    if (saveMessage.length > 0 && saveMessage[0].Extra && saveMessage[0].Extra.split('|')[0] !== '') {
                        // Customer has a previous address — ask to confirm or change
                        const address = saveMessage[0].Extra.split('|')[0];
                        const addressMessage = `Are you wanted to continue with the previously used address: ${address}?`;

                        const addressPayload = JSON.stringify({
                            messaging_product: 'whatsapp', recipient_type: 'individual',
                            interactive: {
                                type: 'button',
                                body: { text: addressMessage },
                                action: {
                                    buttons: [
                                        { type: 'reply', reply: { id: 'address-confirm-button', title: 'Yes' } },
                                        { type: 'reply', reply: { id: 'address-change-button', title: 'Change' } }
                                    ]
                                }
                            },
                            to: custMobile, type: 'interactive'
                        });
                        const apiResp = whatsappUtils.sendMessage(requestUrl, sendGridToken, addressPayload);
                        await WhatsappServices.orderMessagesCountV1(creds.phone_no_id, custMobile);

                        try {
                            const responseObj = JSON.parse(apiResp);
                            const messageId3 = responseObj.messages && responseObj.messages[0] ? responseObj.messages[0].id : '';
                            await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, addressMessage, messageId3, '1', 'text', '');
                            await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, 'Yes', '', '1', 'button', '');
                            await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, 'Change', '', '1', 'button', '');
                        } catch (parseErr) {
                            requestLogger.logError(controllerName, 'placeOrder home_delivery parse', userId, ipAddress, parseErr);
                        }
                        requestLogger.logRequest(controllerName, 'placeOrder home_delivery address confirm', userId, ipAddress, apiResp);
                    } else {
                        // No previous address — send address request form
                        const addressPayload = JSON.stringify({
                            messaging_product: 'whatsapp', recipient_type: 'individual',
                            interactive: {
                                type: 'address_message',
                                body: { text: "Thanks for your order! Tell us what address you'd like this order delivered to." },
                                action: {
                                    name: 'address_message',
                                    parameters: { country: 'IN', values: { name: '', phone_number: custMobile } }
                                }
                            },
                            to: custMobile, type: 'interactive'
                        });
                        const apiResp = whatsappUtils.sendMessage(requestUrl, sendGridToken, addressPayload);
                        await WhatsappServices.orderMessagesCountV1(creds.phone_no_id, custMobile);
                        requestLogger.logRequest(controllerName, 'placeOrder home_delivery address request', userId, ipAddress, apiResp);
                    }

                } else if (spResObj1.orderType === 'takeaway') {
                    const saveMessage2 = await WhatsappServices.placeOrderV1(orderId, 'takeaway', custNameClean, '', '');
                    const saveMessage = await WhatsappServices.updateOrderType(custMobile, 'last_order');
                    requestLogger.logRequest(controllerName, 'placeOrder takeaway saveMessage', userId, ipAddress, saveMessage);

                    if (saveMessage.length > 0 && saveMessage2.length > 0 && saveMessage2[0].Id === 'Y') {
                        const saveMessage1 = saveMessage[0];
                        const paramArr = saveMessage1.Extra ? saveMessage1.Extra.split('|') : [];
                        if (paramArr.length >= 5) {
                            const orderIdParam = paramArr[1];
                            const custMobile1 = paramArr[2];
                            const custName1 = paramArr[3];

                            // Call generatePaymentIntent internally
                            const payment = {
                                custMobile: custMobile1, orderId: orderIdParam,
                                custName: custName1, userid: creds.userid
                            };
                            requestLogger.logRequest(controllerName, 'placeOrder takeaway payment request', userId, ipAddress, payment);

                            try {
                                const applicationBaseUrl = process.env.APPLICATION_BASE_URL || 'http://localhost:3000';
                                const paymentApiResponse = utilFunction.postMethod2(
                                    `${applicationBaseUrl}/api/Order/generatePaymentIntent`,
                                    'YW5sb29rQGdtYWlsLmNvbTpBbmxvb2tAMTIzNDU=',
                                    JSON.stringify(payment)
                                );
                                requestLogger.logRequest(controllerName, 'placeOrder takeaway payment response', userId, ipAddress, paymentApiResponse);
                            } catch (payErr) {
                                requestLogger.logError(controllerName, 'placeOrder takeaway payment', userId, ipAddress, payErr);
                            }

                            await WhatsappServices.orderMessagesCountV1(creds.phone_no_id, custMobile);
                        }
                    } else {
                        // Order preference already selected — notify customer
                        const rejectPayload = JSON.stringify({
                            messaging_product: 'whatsapp', recipient_type: 'individual',
                            text: { body: "Hello! 👋\nThis order can't be changed as the order preference has already been selected.", preview_url: true },
                            to: custMobile, type: 'text'
                        });
                        whatsappUtils.sendMessage(requestUrl, sendGridToken, rejectPayload);
                    }

                } else if (spResObj1.orderType === 'car_order') {
                    const saveMessage2 = await WhatsappServices.placeOrderV1(orderId, 'car_order', custNameClean, '', '');
                    const saveMessage = await WhatsappServices.updateOrderType(custMobile, 'last_order');
                    requestLogger.logRequest(controllerName, 'placeOrder car_order saveMessage', userId, ipAddress, saveMessage);

                    if (saveMessage.length > 0 && saveMessage2.length > 0 && saveMessage2[0].Id === 'Y') {
                        // Ask for car number
                        const carPayload = JSON.stringify({
                            messaging_product: 'whatsapp', recipient_type: 'individual',
                            text: { body: 'Please enter the last four digits of your car number.', preview_url: true },
                            to: custMobile, type: 'text'
                        });
                        whatsappUtils.sendMessage(requestUrl, sendGridToken, carPayload);
                    } else {
                        // Order preference already selected
                        const rejectPayload = JSON.stringify({
                            messaging_product: 'whatsapp', recipient_type: 'individual',
                            text: { body: "Hello! 👋\nThis order can't be changed as the order preference has already been selected.", preview_url: true },
                            to: custMobile, type: 'text'
                        });
                        whatsappUtils.sendMessage(requestUrl, sendGridToken, rejectPayload);
                    }

                } else {
                    // Default: send order type selection from template library
                    const spTemplateOrderConfigObj = await WhatsappServices.getTemplateFromLibrary(creds.userid, 'order_config_types');

                    if (spTemplateOrderConfigObj.length > 0) {
                        const orderTypes = spTemplateOrderConfigObj[0].message;

                        const subtotal = parseFloat(spResObj1.total_order_price || 0);
                        const orderSummary = 'Please select your prefrence';

                        const payload = whatsappUtils.createTemplatePayLoads('order_type_options_2', [custMobile, orderTypes, orderSummary]);
                        const apiResponse = whatsappUtils.sendMessage(requestUrl, sendGridToken, payload);

                        try {
                            const responseObj = JSON.parse(apiResponse);
                            const trackId = responseObj.messages && responseObj.messages[0] ? responseObj.messages[0].id : '';

                            await WhatsappServices.attachOrderTrackingId(orderId, trackId, 'order_type');

                            const orderTypesArr = orderTypes.split(' | ');
                            if (orderTypesArr.length > 0) {
                                await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, 'Please Select Your Prefrence', trackId, '1', 'text', '');
                                for (const option of orderTypesArr) {
                                    await WhatsappServices.insertWhatsappConversationV3(creds.phone_no_id, custMobile, option, '', '1', 'button', '');
                                }
                            }

                            await WhatsappServices.orderMessagesCountV1(creds.phone_no_id, custMobile);
                            await WhatsappServices.orderMessagesCountV1(creds.phone_no_id, custMobile);

                            requestLogger.logRequest(controllerName, 'placeOrder default META RESPONSE', userId, ipAddress, responseObj);
                        } catch (parseErr) {
                            requestLogger.logError(controllerName, 'placeOrder default parse', userId, ipAddress, parseErr);
                        }
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'placeOrder', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// v1.0/sendWhatsappReceipt — Generate receipt image & send via WhatsApp
// ---------------------------------------------------------------------------
router.post('/v1.0/sendWhatsappReceipt', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    try {
        // Auth check (matching C# — uses 501 check, likely a C# bug but replicating behavior)
        const authHeader = req.headers['authorization'] || '';
        const authObj = await OrderServices.authorization(authHeader, ipAddress);

        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('501'))) {
            response.responseCode = '401';
            response.responseMessage = (authObj && authObj.length > 0 && authObj[0].Id) ? authObj[0].Id.split('|')[1] || 'Unauthorized' : 'Unauthorized';
            return res.status(200).json(response);
        }

        const clientId = (authObj[0].Id || '').split('|')[2] || '';

        requestLogger.logRequest(controllerName, 'sendWhatsappReceipt', userId, ipAddress, req.body);

        const { orderid, platform } = req.body;

        // 1. Get receipt details + items
        const data = await OrderServices.getReceiptDetailsV1(orderid, platform || '');
        if (data.length === 0) {
            return res.status(200).json(response);
        }

        const util = data[0];
        const data2 = await OrderServices.getReceiptDetailsItemsV1(orderid, platform || '');
        const items = data2 || [];

        // 2. Build receipt payload matching C# toSendReceiptDetails format
        const apiRequest = {
            orderId: orderid,
            restaurantName: util.restaurantName || '',
            restaurantAddress: util.restaurantAddress || '',
            restaurantMobile: util.restaurantMobile || '',
            customerName: util.custName || '',
            customerMobile: util.custMobile || '',
            orderDate: util.orderDate || '',
            orderType: util.orderType || '',
            paymentMode: util.paymentMode || '',
            subTotal: util.subTotal || '',
            tax: util.tax || '',
            discount: util.discount || '',
            totalAmount: util.totalAmount || '',
            dailyOrderNumber: util.dailyOrderNumber || '',
            items: items.map(item => ({
                productName: item.product_name || item.productName || '',
                quantity: item.quantity || '',
                itemPrice: item.item_price || item.itemPrice || '',
                totalPrice: item.total_price || item.totalPrice || '',
                sizeWords: item.size_words || item.sizeWords || '',
                customization: item.customization || ''
            }))
        };

        requestLogger.logRequest(controllerName, 'sendWhatsappReceipt apiRequest', userId, ipAddress, apiRequest);

        // 3. Generate receipt image via external API
        const payload = JSON.stringify(apiRequest);
        const apiResponse = utilFunction.postMethod('https://bumppy.in/anlook/api/v1/generateReceiptImage.php', '', payload);
        requestLogger.logRequest(controllerName, 'sendWhatsappReceipt generateImage', userId, ipAddress, apiResponse);

        let imageUrl = '';
        try {
            const apiResponseDecoded = JSON.parse(apiResponse);
            imageUrl = apiResponseDecoded.image_url || '';
        } catch (e) {
            requestLogger.logError(controllerName, 'sendWhatsappReceipt parse image', userId, ipAddress, e);
        }

        if (imageUrl) {
            // 4. Get WhatsApp credentials
            const spResObj = await WhatsappServices.getWhatsappCredentials(util.userid, '');

            // Core billing guard — suspended/capped CORE tenants skip
            // transactional sends; DIRECT tenants unaffected. Fail-open.
            let coreSendBlocked = false;
            try {
                const msgGuard = await coreMessagingGuard.checkMessagingAllowed({ userRef: util.userid });
                coreSendBlocked = !msgGuard.allowed;
            } catch (_) { /* fail-open */ }

            if (spResObj.length > 0 && !coreSendBlocked) {
                const spResObj1 = spResObj[0];

                if (spResObj1.Id === 'Y') {
                    const mobile = util.custMobile || '';

                    // 5. Send image via WhatsApp
                    const sendImagePayload = JSON.stringify({
                        image: { caption: 'Order Receipt', link: imageUrl },
                        messaging_product: 'whatsapp', recipient_type: 'individual',
                        to: mobile, type: 'image'
                    });
                    requestLogger.logRequest(controllerName, 'sendWhatsappReceipt META request', userId, ipAddress, sendImagePayload);

                    const requestUrl = `https://graph.facebook.com/v17.0/${spResObj1.phone_no_id}/messages`;
                    const sendGridToken = spResObj1.token;
                    const apiResponse2 = whatsappUtils.sendMessage(requestUrl, sendGridToken, sendImagePayload);
                    requestLogger.logRequest(controllerName, 'sendWhatsappReceipt META response', userId, ipAddress, apiResponse2);

                    // 6. Log conversation
                    await WhatsappServices.orderMessagesCountV1(spResObj1.phone_no_id, util.custMobile);
                    try {
                        await WhatsappServices.insertWhatsappConversationV3(spResObj1.phone_no_id, mobile, imageUrl, '', '1', 'image', '');
                    } catch (ex2) {
                        requestLogger.logError(controllerName, 'sendWhatsappReceipt saveConversation', userId, ipAddress, ex2);
                    }

                    response.responseCode = '00';
                    response.responseMessage = 'Receipt Sent Successfully';
                    response.response = apiResponse;

                    return res.status(200).json(response);
                }
                return res.status(200).json(response);
            }
        }

        // Fallback: return receipt details without WhatsApp send
        // TODO: C# calls util.toReceiptDetails(items) here — the GetOrderReceiptDetailsV1SPResponse.toReceiptDetails()
        // model method was in PaynowAPI.Objects.Model which is no longer available. Returning raw data.
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.response = { util, items };

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'sendWhatsappReceipt', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// paymentCapture — Razorpay webhook for payment capture events
// ---------------------------------------------------------------------------
router.post('/paymentCapture', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'FAILED', response: null };
    try {
        requestLogger.logRequest(controllerName, 'paymentCapture', userId, ipAddress, req.body);

        const payload = req.body;
        const paymentEntity = payload && payload.payload && payload.payload.payment ? payload.payload.payment.entity : null;

        if (!paymentEntity) {
            response.responseMessage = 'Invalid webhook payload';
            return res.status(200).json(response);
        }

        const methodofpay = String(paymentEntity.method || '');
        const utrno = String(paymentEntity.id || '');
        const razorid = String(payload.account_id || '');
        const senderAccno = String(paymentEntity.bank || '');
        const senderIfsc = String(paymentEntity.contact || '');
        const senderInfo = `${senderAccno} | ${senderIfsc}`;
        const amount = String(paymentEntity.amount || 0);

        if (methodofpay === 'NEFT' || methodofpay === 'IMPS') {
            // NEFT/IMPS: just save to DB, no delivery dispatch
            await OrderServices.orderPaymentCaptured(
                utrno, razorid, methodofpay, senderInfo, amount, JSON.stringify(payload)
            );
        } else {
            // All other methods: save to DB + check for delivery dispatch
            const saveDbResponse = await OrderServices.orderPaymentCaptured(
                utrno, razorid, methodofpay, senderInfo, amount, JSON.stringify(payload)
            );

            if (saveDbResponse.length > 0 && saveDbResponse[0].Id === 'Y') {
                // Parse pipe-delimited Extra field (21 indexed fields from C# SP)
                const deliveryParams = (saveDbResponse[0].Extra || '').split('|');
                const orderId = deliveryParams[0] || '';
                const taskName = deliveryParams[1] || '';
                const merchantId = deliveryParams[2] || '';
                const taskLatitude = deliveryParams[3] || '';
                const taskLongitude = deliveryParams[4] || '';
                const merchantLatitude = deliveryParams[5] || '';
                const merchantLongitude = deliveryParams[6] || '';
                const custMobile = deliveryParams[7] || '';
                const custEmail = deliveryParams[8] || '';
                const custName = deliveryParams[9] || '';
                const deliveryDate = deliveryParams[10] || '';
                const deliveryAddress = deliveryParams[11] || '';
                const merchantName = deliveryParams[12] || '';
                const merchantMobile = deliveryParams[13] || '';
                const merchantAddress = deliveryParams[14] || '';
                const orderAmount = deliveryParams[15] || '';
                const restaurantName = deliveryParams[16] || '';
                const deliveryPartner = deliveryParams[17] || '';
                const useridParam = deliveryParams[18] || '';
                const orderType = deliveryParams[19] || '';
                const dailyOrderId = deliveryParams[20] || '';

                // WebSocket notification (stub)
                requestLogger.logRequest(controllerName, 'paymentCapture WebSocket stub', userId, ipAddress, {
                    room: `${useridParam}_order_update_master_v1`,
                    message: `Payment Received For Order #${orderId}`
                });

                // Skip delivery dispatch for takeaway/car_order
                if (orderType === 'takeway' || orderType === 'takeaway' || orderType === 'car_order') {
                    // No delivery dispatch
                } else {
                    if (deliveryPartner === 'PACKKY') {
                        // Legacy Packky API (chaafo)
                        const legacyUrl = `https://chaafo.com/driver/api/addTask?api_key=788a0242c32bd3a6eb47b52bf9fe0f5c&task_id=&order_id=${orderId}&task_lat=${taskLatitude}&task_lng=${taskLongitude}&dropoff_lat=${merchantLatitude}&dropoff_lng=${merchantLongitude}&task_description=${encodeURIComponent(taskName)}&trans_type=delivery&contact_number=${custMobile}&email_address=${custEmail}&customer_name=${encodeURIComponent(custName)}&delivery_date=${deliveryDate}&delivery_address=${encodeURIComponent(deliveryAddress)}&dropoff_merchant=${merchantId}&dropoff_contact_name=${encodeURIComponent(merchantName)}&dropoff_contact_number=${merchantMobile}&drop_address=${encodeURIComponent(merchantAddress)}&team_id=&driver_id=&total_w_tax=${orderAmount}&dropoff_merchant_name=${encodeURIComponent(restaurantName)}`;
                        const legacyResp = utilFunction.getMethod(legacyUrl);
                        requestLogger.logRequest(controllerName, 'paymentCapture legacyPackky', userId, ipAddress, legacyResp);

                        // WebSocket: assigned to packky
                        requestLogger.logRequest(controllerName, 'paymentCapture WebSocket stub', userId, ipAddress, {
                            room: `${useridParam}_order_update_master_v1`,
                            message: `Order with OrderId #${orderId} Assigned to Packky`
                        });

                        // New Packky API
                        const deliveryRequest = {
                            customerMobile: custMobile, customerName: custName,
                            deliveryAddress: deliveryAddress, deliveryDate: deliveryDate,
                            deliveryLatitude: '', deliveryLongitude: '',
                            orderId: orderId, restaurantEmail: 'admin@chaafo.com',
                            restaurantId: useridParam, restaurantNumber: merchantMobile,
                            taskDescription: taskName, taskType: 'delivery',
                            userType: 'merchant', dailyOrderId: dailyOrderId,
                            deliveryDetails: { items: [] }
                        };
                        const deliveryPayload = JSON.stringify(deliveryRequest);
                        const deliveryResp = utilFunction.postMethod(
                            'https://api.packky.com/api/Task/v1.0/createTask',
                            'cGFja2t5QGdtYWlsLmNvbTpaOTBMVE8zNFJUTlFHVDQ5TENJWVJWVFhKRVJaVEtYOA==',
                            deliveryPayload
                        );
                        requestLogger.logRequest(controllerName, 'paymentCapture newPackky', userId, ipAddress, deliveryResp);
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'paymentCapture', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// v1.0/assignDeliveryPartner — Assign delivery partner (Packky)
// ---------------------------------------------------------------------------
router.post('/v1.0/assignDeliveryPartner', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };
    try {
        requestLogger.logRequest(controllerName, 'assignDeliveryPartner', userId, ipAddress, req.body);

        const { userid, orderId, platform, deliveryPartner } = req.body;

        const saveDbResponse = await OrderServices.getOrderDeliveryInfo(userid, orderId, platform || '');
        requestLogger.logRequest(controllerName, 'assignDeliveryPartner DB', userId, ipAddress, saveDbResponse);

        if (saveDbResponse.length > 0) {
            const info = saveDbResponse[0];
            const orderType = info.orderType || '';

            if (orderType === 'takeway' || orderType === 'takeaway') {
                // No delivery dispatch for takeaway
            } else {
                if (deliveryPartner === 'packky') {
                    // Legacy Packky API call
                    const requestUrl = `https://chaafo.com/driver/api/addTask?api_key=788a0242c32bd3a6eb47b52bf9fe0f5c&task_id=&order_id=${info.orderId}&task_lat=&task_lng=&dropoff_lat=&dropoff_lng=&task_description=${encodeURIComponent(info.taskName || '')}&trans_type=delivery&contact_number=${info.custMobile || ''}&email_address=${info.custName || ''}&customer_name=${info.custName || ''}&delivery_date=${info.deliveryDate || ''}&delivery_address=${encodeURIComponent(info.deliveryAddress || '')}&dropoff_merchant=${info.userId || ''}&dropoff_contact_name=&dropoff_contact_number=${info.restaurantMobile || ''}&drop_address=&team_id=&driver_id=&total_w_tax=&dropoff_merchant_name=${info.restaurantMobile || ''}`;
                    const legacyResp = utilFunction.getMethod(requestUrl);
                    requestLogger.logRequest(controllerName, 'assignDeliveryPartner legacyPackky', userId, ipAddress, legacyResp);

                    // New Packky API
                    const deliveryRequest = {
                        customerMobile: info.custMobile || '', customerName: info.custName || '',
                        deliveryAddress: info.deliveryAddress || '', deliveryDate: info.deliveryDate || '',
                        deliveryLatitude: '', deliveryLongitude: '',
                        orderId: info.orderId, restaurantEmail: 'admin@chaafo.com',
                        restaurantId: info.userId, restaurantNumber: info.restaurantMobile || '',
                        taskDescription: info.taskName || '', taskType: 'delivery',
                        userType: 'merchant', dailyOrderId: info.dailyOrderNumber || '',
                        deliveryDetails: { items: [] }
                    };
                    const deliveryPayload = JSON.stringify(deliveryRequest);
                    const deliveryResp = utilFunction.postMethod(
                        'https://api.packky.com/api/Task/v1.0/createTask',
                        'cGFja2t5QGdtYWlsLmNvbTpaOTBMVE8zNFJUTlFHVDQ5TENJWVJWVFhKRVJaVEtYOA==',
                        deliveryPayload
                    );
                    requestLogger.logRequest(controllerName, 'assignDeliveryPartner newPackky', userId, ipAddress, deliveryResp);

                    response.responseCode = '00';
                    response.responseMessage = 'SUCCESS';
                }
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'assignDeliveryPartner', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

// ---------------------------------------------------------------------------
// v1.0/updateOrderPaymentStatus — Check payment via Paynnow + update status
// ---------------------------------------------------------------------------
router.post('/v1.0/updateOrderPaymentStatus', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };
    try {
        requestLogger.logRequest(controllerName, 'updateOrderPaymentStatus', userId, ipAddress, req.body);

        const { orderid } = req.body;

        // 1. Get order details to find virtual account
        const spResObj = await OrderServices.getOrderDetailsV1(orderid);

        if (spResObj.length > 0) {
            const virtualAccount = spResObj[0].virtual_acc || '';
            const fromDate = new Date().toISOString().slice(0, 10);
            const toDate = fromDate;

            // 2. Login to Paynnow
            const loginPayload = JSON.stringify({
                email: 'support@anlook.com',
                password: 'lnk3CsCtnfViLhV@2JZ'
            });
            const loginResponse = utilFunction.postMethod2('https://apitranxt.paynnow.com/api/Account/Login', '', loginPayload);
            requestLogger.logRequest(controllerName, 'updateOrderPaymentStatus login', userId, ipAddress, loginResponse);

            let apiResponse;
            try { apiResponse = JSON.parse(loginResponse); } catch (e) { apiResponse = {}; }

            if (apiResponse.accessToken) {
                // 3. Get transaction report
                const virtualPayload = JSON.stringify({ fromDate, toDate, ttype: '8' });
                const virtualResponse = utilFunction.postMethod1(
                    'https://partners.paynnow.com/api/Payments/GetTransactionsreportnew',
                    apiResponse.accessToken, virtualPayload
                );

                let transactions = [];
                try { transactions = JSON.parse(virtualResponse); } catch (e) { transactions = []; }

                if (Array.isArray(transactions) && transactions.length > 0) {
                    for (const transaction of transactions) {
                        if (transaction.refid === virtualAccount) {
                            response.responseCode = '00';
                            response.responseMessage = 'SUCCESS';
                            response.response = transaction;
                            await OrderServices.updateOrderPaymentStatus(orderid, transaction.status);
                            break;
                        }
                    }
                }
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'updateOrderPaymentStatus', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

module.exports = router;