
const express = require('express');
const router = express.Router();
const InventoryServices = require('../services/Inventory/inventoryServices');
const { postMethod } = require('../utils/utilFunction');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requireEntitlement = require('../config/requireEntitlement');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingInventoryController';

// No RBAC middleware — routes are unprotected during frontend integration phase


router.post('/getCatalogItems', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Items Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getCatalogItems', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await InventoryServices.getCatalogItems(req.body.userid, req.body.searchTerm || '');
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Items Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCatalogItems', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCatalogItems
 * Body: { userid, searchTerm }
 */
router.post('/v1.0/getCatalogItems', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Items Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getCatalogItemsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await InventoryServices.getCatalogItemsV1(req.body.userid, req.body.searchTerm || '');
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Items Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCatalogItemsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /insertCatalogItem
 * Body: { userid, item_name, item_id, status, item_description, dish, photo, ... }
 */
router.post('/insertCatalogItem', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Insert Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'insertCatalogItem', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await InventoryServices.insertCatalogItem(
            b.userid, b.item_name, b.item_id, b.status, b.item_description, b.dish, b.photo,
            b.item_name_trans || '', b.item_description_trans || '', b.category, b.ratings || '',
            b.price, b.discount || '', b.discount_price || '', b.size || '', b.size_id || '',
            b.size_trans || '', b.icon_dish || '', b.position || '', b.cat_id || '',
            b.category_name || '', b.sub_category || '', b.category_description || '',
            b.customizations || ''
        );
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
        requestLogger.logError(controllerName, 'insertCatalogItem', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateCatalogItem
 * Body: { userid, item_name, item_id, status, item_description, dish, photo, ... }
 */
router.post('/updateCatalogItem', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateCatalogItem', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await InventoryServices.updateCatalogItem(
            b.userid, b.item_name, b.item_id, b.status, b.item_description, b.dish, b.photo,
            b.item_name_trans || '', b.item_description_trans || '', b.category, b.ratings || '',
            b.price, b.discount || '', b.discount_price || '', b.size || '', b.size_id || '',
            b.size_trans || '', b.icon_dish || '', b.position || '', b.cat_id || '',
            b.category_name || '', b.sub_category || '', b.category_description || '',
            b.customizations || ''
        );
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
        requestLogger.logError(controllerName, 'updateCatalogItem', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteCatalogItem
 * Body: { userid, itemId }
 */
router.post('/deleteCatalogItem', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delete Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'deleteCatalogItem', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await InventoryServices.deleteCatalogItem(req.body.userid, req.body.itemId);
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
        requestLogger.logError(controllerName, 'deleteCatalogItem', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Category Endpoints
// =============================================================================

/**
 * POST /getCategories
 * Body: { userid }
 */
router.post('/getCategories', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Categories Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getCategories', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await InventoryServices.getCategories(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Categories Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCategories', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getCategories
 * Body: { userid }
 */
router.post('/v1.0/getCategories', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Categories Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getCategoriesV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await InventoryServices.getCategoriesV1(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Categories Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCategoriesV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addCategory
 * Body: { userid, categoryName, categoryDescription, position }
 */
router.post('/addCategory', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Add Category Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addCategory', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, categoryName, categoryDescription, position } = req.body;
        const spResObj = await InventoryServices.addCategory(userid, categoryName, categoryDescription, position || '');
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
        requestLogger.logError(controllerName, 'addCategory', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateCategory
 * Body: { userid, categoryId, categoryName, categoryDescription, position }
 */
router.post('/updateCategory', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Category Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateCategory', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, categoryId, categoryName, categoryDescription, position } = req.body;
        const spResObj = await InventoryServices.updateCategory(userid, categoryId, categoryName, categoryDescription, position || '');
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
        requestLogger.logError(controllerName, 'updateCategory', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteCategory
 * Body: { userid, categoryId }
 */
router.post('/deleteCategory', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delete Category Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'deleteCategory', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await InventoryServices.deleteCategory(req.body.userid, req.body.categoryId);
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
        requestLogger.logError(controllerName, 'deleteCategory', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Stock & Size Endpoints
// =============================================================================

/**
 * POST /updateStock
 * Body: { userid, itemId, stock, inStock }
 */
router.post('/updateStock', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateStock', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, itemId, stock, inStock } = req.body;
        const spResObj = await InventoryServices.updateStock(userid, itemId, stock, inStock);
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
        requestLogger.logError(controllerName, 'updateStock', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addSize
 * Body: { userid, itemId, sizeName, sizePrice }
 */
router.post('/addSize', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Add Size Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addSize', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, itemId, sizeName, sizePrice } = req.body;
        const spResObj = await InventoryServices.addSize(userid, itemId, sizeName, sizePrice);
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
        requestLogger.logError(controllerName, 'addSize', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteSize
 * Body: { userid, sizeId }
 */
router.post('/deleteSize', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Delete Size Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'deleteSize', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await InventoryServices.deleteSize(req.body.userid, req.body.sizeId);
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
        requestLogger.logError(controllerName, 'deleteSize', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Customization & Discount Endpoints
// =============================================================================

/**
 * POST /addCustomization
 * Body: { userid, itemId, customization }
 */
router.post('/addCustomization', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Add Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addCustomization', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, itemId, customization } = req.body;
        const spResObj = await InventoryServices.addCustomization(userid, itemId, customization);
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
        requestLogger.logError(controllerName, 'addCustomization', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateDiscount
 * Body: { userid, itemId, discount, discountPrice }
 */
router.post('/updateDiscount', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateDiscount', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, itemId, discount, discountPrice } = req.body;
        const spResObj = await InventoryServices.updateDiscount(userid, itemId, discount, discountPrice);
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
        requestLogger.logError(controllerName, 'updateDiscount', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Store Settings Endpoints
// =============================================================================

/**
 * POST /getStoreSettings
 * Body: { userid }
 */
router.post('/getStoreSettings', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Settings Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getStoreSettings', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await InventoryServices.getStoreSettings(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Settings Fetched Successfully';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getStoreSettings', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateStoreSettings
 * Body: { userid, settings }
 */
router.post('/updateStoreSettings', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'updateStoreSettings', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await InventoryServices.updateStoreSettings(req.body.userid, JSON.stringify(req.body.settings || req.body));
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
        requestLogger.logError(controllerName, 'updateStoreSettings', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// C# Parity Routes — converted from InventoryController.cs
// =============================================================================

router.post('/v1.0/addVendor', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addInventoryVendorV1', userId, ipAddress, req.body);
        const b = req.body;
        const spRes = await InventoryServices.addInventoryVendorV1(b.userid, b.vendorName, b.vendorType, b.vendorAddress, b.vendorCategory, b.gst, b.mobile, b.state, b.city);
        if (spRes.length > 0) {
            if (spRes[0].Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = spRes[0].Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addInventoryVendorV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/editVendor', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'editInventoryVendorV1', userId, ipAddress, req.body);
        const b = req.body;
        const spRes = await InventoryServices.editInventoryVendorV1(b.userid, b.vendorId, b.vendorName, b.vendorType, b.vendorAddress, b.vendorCategory);
        if (spRes.length > 0) {
            if (spRes[0].Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = spRes[0].Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'editInventoryVendorV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/deleteVendor', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteInventoryVendorV1', userId, ipAddress, req.body);
        const spRes = await InventoryServices.deleteInventoryVendorV1(req.body.userid, req.body.vendorId);
        if (spRes.length > 0) {
            if (spRes[0].Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = spRes[0].Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteInventoryVendorV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getVendors', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getInventoryVendorsV1', userId, ipAddress, req.body);
        const spRes = await InventoryServices.getInventoryVendorsV1(req.body.userid);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getInventoryVendorsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/createPurchaseOrder', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'createPurchaseOrderInventoryV1', userId, ipAddress, req.body);
        const items = req.body.items || [];
        let count = 0;
        for (const item of items) {
            const spRes = await InventoryServices.createPurchaseOrderInventoryV1(req.body.userid, item.itemId, item.quantity, item.purchasePrice, req.body.vendorId);
            if (spRes.length > 0 && spRes[0].Id === 'Y') {
                response.responseCode = '00';
                count += 1;
            }
        }
        response.responseMessage = count + ' Purchase added successfully';
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'createPurchaseOrderInventoryV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getInventoryItems', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getInventoryItemsV1', userId, ipAddress, req.body);
        const spRes = await InventoryServices.getCatalogItemsV1(req.body.userid, req.body.orderType);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getInventoryItemsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getInventoryItemDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getInventoryItemDetailsV1', userId, ipAddress, req.body);
        const spRes = await InventoryServices.getInventoryItemDetailsV1(req.body.userid, req.body.itemId);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spRes[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getInventoryItemDetailsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/importInventoryItems', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Update Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const categories = req.body.items || [];
        for (const category of categories) {
            const subCategories = category.subcategories || [];
            for (const subcategory of subCategories) {
                const products = subcategory.products || [];
                for (const product of products) {
                    try {
                        const apiRequest = { image_data: product.image, item_name: product.name, type: 'IMG', userid: 'A1001' };
                        const apiResponse = await postMethod('https://bumppy.in/anlook/api/v1/uploadInventoryImage.php', '', JSON.stringify(apiRequest));
                        requestLogger.logRequest(CONTROLLER_NAME, 'importInventoryItems', userId, ipAddress, apiResponse);
                        let uploadImageName = '';
                        try { uploadImageName = JSON.parse(apiResponse).image_name; } catch (_) { }
                        const price = (product.originalPrice || '').replace('₹', '');
                        await InventoryServices.insertInventoryItemMasterV1('A1001', category.category, subcategory.subcategory, '', uploadImageName, product.name, product.weight, price, '0');
                    } catch (innerErr) {
                        requestLogger.logError(CONTROLLER_NAME, 'importInventoryItems-item', userId, ipAddress, innerErr);
                    }
                }
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'importInventoryItems', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// toInventoryItem: GroupBy category → subCategory → products (matches C#)
function toInventoryItem(list) {
    const catMap = {};
    for (const row of list) {
        if (!catMap[row.category]) {
            catMap[row.category] = { id: row.id, categoryName: row.category, subCategories: {} };
        }
        const cat = catMap[row.category];
        if (!cat.subCategories[row.subCategory]) {
            cat.subCategories[row.subCategory] = { id: row.subCategory, subCategoryName: row.subCategory, products: [] };
        }
        cat.subCategories[row.subCategory].products.push({
            price: row.price, formattedPrice: `₹${row.price}`, discount: row.discount,
            id: row.id, inStock: row.inStock === 'Y', productImage: row.productImage,
            productName: row.productName, weight: row.weight, barcode: row.barcode
        });
    }
    return Object.values(catMap).map(c => ({ ...c, subCategories: Object.values(c.subCategories) }));
}

router.post('/v1.0/getMasterInventoryItems', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getMasterInventoryItemsV1', userId, ipAddress, req.body);
        const spRes = await InventoryServices.getMasterInventoryItemsV1(req.body.userid, req.body.categoryId, '');
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = toInventoryItem(spRes);
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getMasterInventoryItemsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// toCategoryItem: GroupBy category → subCategories (matches C#)
function toCategoryItem(list) {
    const catMap = {};
    for (const row of list) {
        if (!catMap[row.category]) {
            catMap[row.category] = { id: row.id, category: row.category, subCategories: [] };
        }
        catMap[row.category].subCategories.push({ id: row.id, subCategory: row.subCategory, subCategoryImage: row.subCategoryImage });
    }
    return Object.values(catMap);
}

router.post('/v1.0/getMasterInventoryCategories', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getMasterInventoryCategoriesV1', userId, ipAddress, req.body);
        const spRes = await InventoryServices.getMasterInventoryCategoriesV1(req.body.userid, req.body.pageIndex, req.body.recordPerPage);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = toCategoryItem(spRes);
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getMasterInventoryCategoriesV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/addProductToMainInventory', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addProductToMainInventoryV1', userId, ipAddress, req.body);
        const items = req.body.items || [];
        for (const item of items) {
            const spRes = await InventoryServices.addProductToMainInventoryV1(req.body.userid, item);
            if (spRes.length > 0) {
                if (spRes[0].Id === 'Y') { response.responseCode = '00'; }
                response.responseMessage = spRes[0].Message;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addProductToMainInventoryV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/addBarcodeToItem', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addBarcodeToItemV1', userId, ipAddress, req.body);
        const spRes = await InventoryServices.addBarcodeToItemV1(req.body.userid, req.body.inventoryId, req.body.barCode);
        if (spRes.length > 0) {
            if (spRes[0].Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = spRes[0].Message;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addBarcodeToItemV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/addRecipeIngredient', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addRecipeIngredientV1', userId, ipAddress, req.body);
        const ingredients = req.body.ingredients || [];
        let count = 0;
        for (const ingredient of ingredients) {
            const spRes = await InventoryServices.addRecipeIngredientV1(req.body.userid, req.body.itemId, ingredient.ingredientName, ingredient.quantity, ingredient.unit);
            if (spRes.length > 0 && spRes[0].Id === 'Y') {
                response.responseCode = '00';
                count += 1;
            }
        }
        response.responseMessage = count + ' ingredients added successfully';
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addRecipeIngredientV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getRecipeIngredient', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getRecipeIngredientV1', userId, ipAddress, req.body);
        const spRes = await InventoryServices.getRecipeIngredientV1(req.body.userid, req.body.itemId);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getRecipeIngredientV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getInventoryCategories', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getInventoryCategoriesV1', userId, ipAddress, req.body);
        const data = await InventoryServices.getInventoryCategoryV1(req.body.userid);
        if (data.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = data;
        } else {
            response.responseCode = '01';
            response.responseMessage = 'Failed';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getInventoryCategoriesV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getInventorySubCategories', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getInventorySubCategoriesV1', userId, ipAddress, req.body);
        const data = await InventoryServices.getInventorySubCategoryV1(req.body.userid, req.body.category);
        if (data.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = data;
        } else {
            response.responseCode = '01';
            response.responseMessage = 'Failed';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getInventorySubCategoriesV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// Note: C# route has a space typo "v1.0 /addInventorySubCategory" — using correct path
router.post('/v1.0/addInventorySubCategory', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addInventorySubCategoryV1', userId, ipAddress, req.body);
        const data = await InventoryServices.insertInventorySubCategoryV1(req.body.userid, req.body.subCategory, req.body.category, req.body.subCategoryImage);
        if (data.length > 0) {
            // C# always sets responseCode='00' regardless of Id check (C# bug preserved)
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = data;
        } else {
            response.responseCode = '01';
            response.responseMessage = 'Failed';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addInventorySubCategoryV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/addInventoryCategory', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'addInventoryCategoryV1', userId, ipAddress, req.body);
        const data = await InventoryServices.insertInventoryCategoryV1(req.body.userid, req.body.category, req.body.subCategoryImage);
        if (data.length > 0) {
            if (data[0].Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = data[0].Message;
            response.response = data;
        } else {
            response.responseCode = '01';
            response.responseMessage = 'Failed';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'addInventoryCategoryV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getSearchInventoryItem', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getSearchInventoryItemV1', userId, ipAddress, req.body);
        const data = await InventoryServices.getSearchInventoryCategoryV1(req.body.userid, req.body.searchWord);
        if (data.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = data;
        } else {
            response.responseCode = '01';
            response.responseMessage = 'Failed';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getSearchInventoryItemV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;
