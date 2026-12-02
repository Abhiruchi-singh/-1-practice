

const express = require('express');
const router = express.Router();
const DoordashServices = require('../services/DoorDash/doordashServices');
const { generateToken, postMethod1, getMethodWithToken, putMethod } = require('../utils/doordashUtil');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingDoordashController';

// No RBAC middleware — routes are unprotected during frontend integration phase

// =============================================================================
// Doordash Store & Delivery Endpoints — converted from C# DoordashController.cs
// =============================================================================

/**
 * POST /createStore
 * Creates a store in DoorDash for the given user's business
 * Body: { userid, storeAddress, storeName, phoneNumber }
 */
router.post('/createStore', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'createStore', userId, ipAddress, req.body);

        const b = req.body;
        const spBusinessObj = await DoordashServices.getBusinessInfo(b.userid);

        if (spBusinessObj.length > 0) {
            const apiRequest = {
                external_store_id: b.userid,
                address: b.storeAddress,
                name: b.storeName,
                phone_number: b.phoneNumber
            };

            const token = generateToken();
            const requestUrl = 'https://openapi.doordash.com/developer/v1/businesses/A1001/stores';

            requestLogger.logRequest(CONTROLLER_NAME, 'createStore-request', userId, ipAddress, apiRequest);

            const apiRes = await postMethod1(requestUrl, token, JSON.stringify(apiRequest));
            let apiResponseDecoded = {};
            try { apiResponseDecoded = JSON.parse(apiRes); } catch (_) { }

            response.response = apiResponseDecoded;
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'createStore', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /fetchStoreDetails
 * Fetches store details from DoorDash for the given user
 * Body: { userid }
 */
router.post('/fetchStoreDetails', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchStoreDetails', userId, ipAddress, req.body);

        const token = generateToken();
        const requestUrl = `https://openapi.doordash.com/developer/v1/businesses/A1001/stores/${req.body.userid}`;
        const apiRes = await getMethodWithToken(requestUrl, token);
        let apiResponseDecoded = {};
        try { apiResponseDecoded = JSON.parse(apiRes); } catch (_) { }

        response.response = apiResponseDecoded;
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchStoreDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /fetchStoreList
 * Fetches all stores for business A1001 from DoorDash
 * Body: { (ignored) }
 */
router.post('/fetchStoreList', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchStoreList', userId, ipAddress, req.body);

        const businessId = 'A1001';
        const token = generateToken();
        const requestUrl = `https://openapi.doordash.com/developer/v1/businesses/${businessId}/stores`;
        const apiRes = await getMethodWithToken(requestUrl, token);
        let apiResponseDecoded = {};
        try { apiResponseDecoded = JSON.parse(apiRes); } catch (_) { }

        response.response = apiResponseDecoded;
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchStoreList', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /fetchQuote
 * Fetches a delivery quote from DoorDash Drive API
 * Body: { userid }
 */
router.post('/fetchQuote', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchQuote', userId, ipAddress, req.body);

        const spOrderObj = await DoordashServices.getOrderDetails(req.body.userid);

        if (spOrderObj.length > 0) {
            const spOrderObj1 = spOrderObj[0];
            if (spOrderObj1.Id === 'Y') {
                const resParam = spOrderObj1.Extra.split('|');
                const external_delivery_id = resParam[0];
                const pickup_address = resParam[1];
                const pickup_business_name = resParam[2];
                const pickup_phone_number = resParam[3];
                const pickup_external_business_id = resParam[4];
                const pickup_external_store_id = resParam[5];
                const dropoff_address = resParam[6];

                const token = generateToken();

                const createQuoteRequest = {
                    external_delivery_id,
                    locale: 'en-US',
                    order_fulfillment_method: 'standard',
                    origin_facility_id: 'MERCHANTA-CA-1',
                    pickup_address,
                    pickup_business_name,
                    pickup_phone_number,
                    pickup_instructions: 'Go to the bar for pick up.',
                    pickup_reference_tag: 'Order number 61',
                    pickup_external_business_id,
                    pickup_external_store_id,
                    pickup_verification_metadata: {
                        verification_type: 'SCAN_BARCODE',
                        verification_code: '12345',
                        verification_format: 'CODE_39'
                    },
                    dropoff_address,
                    dropoff_business_name: 'The Avery Condominium',
                    dropoff_location: { lat: 123.1312343, lng: -37.2144343 },
                    dropoff_phone_number: '+16505555555',
                    dropoff_instructions: 'Enter gate code 1234 on the callbox.',
                    dropoff_contact_given_name: 'John',
                    dropoff_contact_family_name: 'Doe',
                    dropoff_contact_send_notifications: true,
                    dropoff_options: {
                        signature: 'required',
                        id_verification: 'required',
                        proof_of_delivery: 'photo_required'
                    },
                    dropoff_address_components: {
                        street_address: '901 Market Street',
                        sub_premise: 'Apt. 121',
                        city: 'San Francisco',
                        state: 'CA',
                        zip_code: 94103,
                        country: 'US'
                    },
                    dropoff_pin_code_verification_metadata: {
                        pin_code_type: 'customer_phone_number',
                        pin_code_value: '1234'
                    },
                    shopping_options: {
                        payment_method: 'red_card',
                        payment_barcode: '12345',
                        payment_gift_cards: ['123443434', '123443435'],
                        ready_for_pickup_by: '2024-10-23T14:20:28Z',
                        dropoff_contact_loyalty_number: '1234-5678-9876-5432-1'
                    },
                    order_value: 1999,
                    items: [{
                        name: 'Mega Bean and Cheese Burrito',
                        description: 'Mega Burrito contains the biggest beans of the land with extra cheese.',
                        quantity: 2,
                        external_id: '123-123443434b',
                        external_instance_id: 12,
                        volume: 5.3,
                        weight: 2.8,
                        length: 2.8,
                        width: 2.8,
                        height: 2.8,
                        price: 1000,
                        barcode: 12342830041,
                        adjustment_details: { addition_source: 'dasher' }
                    }],
                    contactless_dropoff: false,
                    action_if_undeliverable: 'return_to_pickup',
                    tip: 599,
                    order_contains: {
                        alcohol: false,
                        pharmacy_items: false,
                        age_restricted_pharmacy_items: false,
                        tobacco: false,
                        hemp: false,
                        otc: false
                    },
                    dasher_allowed_vehicles: ['car', 'bicycle', 'walking'],
                    dropoff_requires_signature: false,
                    dropoff_cash_on_delivery: 1999,
                    order_route_items: ['check']
                };

                requestLogger.logRequest(CONTROLLER_NAME, 'fetchQuote-request', userId, ipAddress, createQuoteRequest);

                const requestUrl = 'https://openapi.doordash.com/drive/v2/quotes';
                const apiRes = await postMethod1(requestUrl, token, JSON.stringify(createQuoteRequest));
                let apiResponseDecoded = {};
                try { apiResponseDecoded = JSON.parse(apiRes); } catch (_) { }

                response.response = apiResponseDecoded;
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchQuote', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /acceptQuote
 * Accepts a DoorDash delivery quote
 * Body: { orderId }
 */
router.post('/acceptQuote', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'acceptQuote', userId, ipAddress, req.body);

        const token = generateToken();

        const apiRequest = {
            tip: 99,
            dropoff_phone_number: '+16505555555'
        };

        const requestUrl = `https://openapi.doordash.com/drive/v2/quotes/${req.body.orderId}/accept`;

        requestLogger.logRequest(CONTROLLER_NAME, 'acceptQuote-request', userId, ipAddress, apiRequest);

        const apiRes = await postMethod1(requestUrl, token, JSON.stringify(apiRequest));
        let apiResponseDecoded = {};
        try { apiResponseDecoded = JSON.parse(apiRes); } catch (_) { }

        // Update order status in DB
        await DoordashServices.updateOrderStatus('', req.body.orderId, 'driver_assigned', '');

        response.response = apiResponseDecoded;
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'acceptQuote', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /fetchDeliveryDetails
 * Fetches delivery details from DoorDash
 * Body: { orderId }
 */
router.post('/fetchDeliveryDetails', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchDeliveryDetails', userId, ipAddress, req.body);

        const token = generateToken();
        const requestUrl = `https://openapi.doordash.com/drive/v2/deliveries/${req.body.orderId}`;
        const apiRes = await getMethodWithToken(requestUrl, token);
        let apiResponseDecoded = {};
        try { apiResponseDecoded = JSON.parse(apiRes); } catch (_) { }

        response.response = apiResponseDecoded;
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchDeliveryDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /cancelDelivery
 * Cancels a DoorDash delivery
 * Body: { deliveryId }
 */
router.post('/cancelDelivery', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'cancelDelivery', userId, ipAddress, req.body);

        const token = generateToken();
        const requestUrl = `https://openapi.doordash.com/drive/v2/deliveries/${req.body.deliveryId}/cancel`;

        requestLogger.logRequest(CONTROLLER_NAME, 'cancelDelivery-request', userId, ipAddress, {});

        // C# uses PutMethod for cancel
        const apiRes = await putMethod(requestUrl, token, JSON.stringify({}));
        let apiResponseDecoded = {};
        try { apiResponseDecoded = JSON.parse(apiRes); } catch (_) { }

        response.response = apiResponseDecoded;
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'cancelDelivery', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Webhook Endpoint (already converted)
// =============================================================================

router.post('/v1/webhook', async (req, res) => {
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    let response = { responseCode: '01', responseMessage: 'Delivery Person Assignment Failed', response: null };

    try {
        userId = req.userId || 0;
        const userName = req.userName || null;

        requestLogger.logRequest(controllerName, 'deliveryWebhook', userId, ipAddress, req.body);

        if (!req.body || !req.body.external_delivery_id) {
            response.responseMessage = 'Invalid request: external_delivery_id is required';
            return res.status(200).json(response);
        }

        const updateSpObj = await DoordashServices.updateDeliveryStatus(
            'doordash',
            req.body.external_delivery_id,
            req.body.event_name || ''
        );

        response.response = '';
        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'deliveryWebhook', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

module.exports = router;

