const express = require('express');
const router = express.Router();
const CatalogManagementServices = require('../services/Catalog/catalogManagementServices');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requireEntitlement = require('../config/requireEntitlement');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingCatalogController';

// No RBAC middleware — routes are unprotected during frontend integration phase

// ════════════════════════════════════════
// PROVIDERS
// ════════════════════════════════════════

/**
 * POST /addProvider
 * Body: { userid, provider_type, name, description, profile_image,
 *         experience_info, languages[], specializations[], location_info{}, slot_duration_mins }
 */
router.post('/addProvider', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Add Provider', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addProvider', userId, ipAddress, req.body);

        const { userid, provider_type, name, description, profile_image,
            experience_info, languages, specializations,
            location_info, slot_duration_mins } = req.body;

        if (!userid || !provider_type || !name) {
            response.responseMessage = 'userid, provider_type and name are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.addProvider(
            userid, provider_type, name, description || null,
            profile_image || null, experience_info || null,
            languages || [], specializations || [],
            location_info || {}, slot_duration_mins || 30
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
            response.data = { provider_id: spRes[0].provider_id };
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Add Provider';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addProvider', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getProviders
 * Body: { userid, provider_type? }
 */
router.post('/getProviders', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Providers Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getProviders', userId, ipAddress, req.body);

        if (!req.body?.userid) {
            response.responseMessage = 'userid is required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.getProviders(
            req.body.userid,
            req.body.provider_type || null
        );

        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Providers Fetched Successfully';
            response.data = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getProviders', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteProvider
 * Body: { userid, provider_id }
 */
router.post('/deleteProvider', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Delete Provider', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteProvider', userId, ipAddress, req.body);

        const { userid, provider_id } = req.body;
        if (!userid || !provider_id) {
            response.responseMessage = 'userid and provider_id are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.deleteProvider(userid, provider_id);
        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Delete Provider';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteProvider', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ════════════════════════════════════════
// ITEMS
// ════════════════════════════════════════

/**
 * POST /addItem
 * Body: { userid, provider_id, name, description, icon, category,
 *         base_price, is_session_based, metadata{}, sort_order }
 */
router.post('/addItem', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Add Item', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addItem', userId, ipAddress, req.body);

        const { userid, provider_id, name, description, icon,
            category, base_price, is_session_based, metadata, sort_order } = req.body;

        if (!userid || !provider_id || !name) {
            response.responseMessage = 'userid, provider_id and name are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.addItem(
            userid, provider_id, name, description || null,
            icon || null, category || null,
            base_price || 0, is_session_based || 0,
            metadata || {}, sort_order || 0
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
            response.data = { item_id: spRes[0].item_id };
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Add Item';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addItem', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getItems
 * Body: { userid, provider_id }
 */
router.post('/getItems', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Items Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getItems', userId, ipAddress, req.body);

        const { userid, provider_id } = req.body;
        if (!userid || !provider_id) {
            response.responseMessage = 'userid and provider_id are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.getItems(userid, provider_id);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Items Fetched Successfully';
            // Parse options JSON string → array safely
            response.data = spRes.map(item => ({
                ...item,
                options: (() => {
                    try { return JSON.parse(item.options).filter(Boolean); }
                    catch (_) { return []; }
                })()
            }));
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getItems', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getAllItems
 * Body: { userid }
 */
router.post('/getAllItems', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Items Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAllItems', userId, ipAddress, req.body);

        const { userid } = req.body;
        if (!userid) {
            response.responseMessage = 'userid is required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.getAllItems(userid);

        if (spRes.length > 0 && spRes[0].Id === 'N') {
            response.responseMessage = spRes[0].Message;
            return res.status(200).json(response);
        }

        if (spRes.length > 0) {
            // Parse options JSON string → array safely (same pattern as getItems)
            const items = spRes.map(item => ({
                ...item,
                options: (() => {
                    try { return JSON.parse(item.options).filter(Boolean); }
                    catch (_) { return []; }
                })()
            }));

            // Group by provider for convenience
            const groupedByProvider = items.reduce((acc, item) => {
                const key = item.provider_id;
                if (!acc[key]) {
                    acc[key] = {
                        provider_id: item.provider_id,
                        provider_name: item.provider_name,
                        provider_type: item.provider_type,
                        provider_image: item.provider_image,
                        items: []
                    };
                }
                acc[key].items.push(item);
                return acc;
            }, {});

            response.responseCode = '00';
            response.responseMessage = 'Items Fetched Successfully';
            response.data = {
                items,                                        // flat array
                grouped: Object.values(groupedByProvider)     // grouped by provider
            };
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getAllItems', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


/**
 * POST /deleteItem
 * Body: { userid, item_id }
 */
router.post('/deleteItem', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Delete Item', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteItem', userId, ipAddress, req.body);

        const { userid, item_id } = req.body;
        if (!userid || !item_id) {
            response.responseMessage = 'userid and item_id are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.deleteItem(userid, item_id);
        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Delete Item';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteItem', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ════════════════════════════════════════
// ITEM OPTIONS
// ════════════════════════════════════════

/**
 * POST /addItemOption
 * Body: { item_id, label, price, duration_minutes?, is_voluntary?,
 *         sku?, stock_qty?, sort_order? }
 */
router.post('/addItemOption', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Add Option', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addItemOption', userId, ipAddress, req.body);

        const { userid, item_id, label, price, duration_minutes,
            is_voluntary, sku, stock_qty, sort_order } = req.body;

        if (!item_id || !label || price === undefined) {
            response.responseMessage = 'item_id, label and price are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.addItemOption(userid,
            item_id, label, price,
            duration_minutes || null, is_voluntary || 0,
            sku || null, stock_qty ?? null, sort_order || 0
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
            response.data = { option_id: spRes[0].option_id };
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Add Option';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addItemOption', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getItemOptions
 * Body: { item_id }
 */
router.post('/getItemOptions', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Options Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getItemOptions', userId, ipAddress, req.body);

        if (!req.body?.item_id) {
            response.responseMessage = 'item_id is required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.getItemOptions(req.body.userid, req.body.item_id);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Options Fetched Successfully';
            response.data = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getItemOptions', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteItemOption
 * Body: { option_id }
 */
router.post('/deleteItemOption', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Delete Option', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteItemOption', userId, ipAddress, req.body);

        if (!req.body?.option_id) {
            response.responseMessage = 'option_id is required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogManagementServices.deleteItemOption(req.body.userid, req.body.option_id);
        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Delete Option';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteItemOption', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;
