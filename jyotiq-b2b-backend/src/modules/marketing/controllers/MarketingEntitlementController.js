

const express = require('express');
const router = express.Router();
const EntitlementServices = require('../services/Pricing/entitlementServices');
const { postMethod1 } = require('../utils/doordashUtil');
const { assignPlanToCustomer } = require('../utils/getLagoUtility');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingEntitlementController';

// Auth Middleware — attaches req.userId, req.userName, req.clientId, req.ipAddress
router.use(jwtAuth);
router.use(requireSameTenant);


router.post('/getSubscriptionPlans', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Plans Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getSubscriptionPlans', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getSubscriptionPlans(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Plans Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getSubscriptionPlans', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getSubscriptionPlans
 * Body: { userid }
 */
router.post('/v1.0/getSubscriptionPlans', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Plans Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getSubscriptionPlansV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getSubscriptionPlansV1(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Plans Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getSubscriptionPlansV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Current Subscription Endpoints
// =============================================================================

/**
 * POST /getCurrentSubscription
 * Body: { userid }
 */
router.post('/getCurrentSubscription', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Subscription Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getCurrentSubscription', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getCurrentSubscription(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Subscription Fetched Successfully';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getCurrentSubscription', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Entitlement Details Endpoints
// =============================================================================

/**
 * POST /getEntitlementDetails
 * Body: { userid }
 * Returns grouped entitlement data
 */
router.post('/getEntitlementDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Entitlements Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getEntitlementDetails', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getEntitlementDetails(req.body.userid);
        if (spResObj.length > 0) {
            // Group entitlements by group_name
            const grouped = {};
            for (const row of spResObj) {
                const groupName = row.group_name || 'Other';
                if (!grouped[groupName]) {
                    grouped[groupName] = { groupName, entitlements: [] };
                }
                grouped[groupName].entitlements.push(row);
            }
            response.responseCode = '00';
            response.responseMessage = 'Entitlements Fetched Successfully';
            response.response = Object.values(grouped);
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getEntitlementDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getEntitlementDetails
 * Body: { userid }
 * Returns grouped entitlement data (v1.0)
 */
router.post('/v1.0/getEntitlementDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Entitlements Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getEntitlementDetailsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getEntitlementDetailsV1(req.body.userid);
        if (spResObj.length > 0) {
            const grouped = {};
            for (const row of spResObj) {
                const groupName = row.group_name || 'Other';
                if (!grouped[groupName]) {
                    grouped[groupName] = { groupName, entitlements: [] };
                }
                grouped[groupName].entitlements.push(row);
            }
            response.responseCode = '00';
            response.responseMessage = 'Entitlements Fetched Successfully';
            response.response = Object.values(grouped);
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getEntitlementDetailsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Feature & Addon Endpoints
// =============================================================================

/**
 * POST /getFeatureList
 * Body: { userid }
 */
router.post('/getFeatureList', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Features Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getFeatureList', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getFeatureList(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Features Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getFeatureList', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getAddonList
 * Body: { userid }
 */
router.post('/getAddonList', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Addons Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAddonList', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getAddonList(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Addons Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAddonList', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Subscription History & Management
// =============================================================================

/**
 * POST /getSubscriptionHistory
 * Body: { userid }
 */
router.post('/getSubscriptionHistory', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'History Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getSubscriptionHistory', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getSubscriptionHistory(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'History Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getSubscriptionHistory', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /activateSubscription
 * Body: { userid, planId }
 */
router.post('/activateSubscription', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Activation Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'activateSubscription', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.activateSubscription(req.body.userid, req.body.planId);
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
        requestLogger.logError(controllerName, 'activateSubscription', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /cancelSubscription
 * Body: { userid }
 */
router.post('/cancelSubscription', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Cancellation Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'cancelSubscription', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.cancelSubscription(req.body.userid);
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
        requestLogger.logError(controllerName, 'cancelSubscription', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Usage & Billing Endpoints
// =============================================================================

/**
 * POST /getUsageDetails
 * Body: { userid, fromDate, toDate }
 */
router.post('/getUsageDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Usage Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getUsageDetails', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, fromDate, toDate } = req.body;
        const spResObj = await EntitlementServices.getUsageDetails(userid, fromDate, toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Usage Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getUsageDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getBillingHistory
 * Body: { userid }
 */
router.post('/getBillingHistory', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Billing Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getBillingHistory', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getBillingHistory(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Billing Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getBillingHistory', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getInvoices
 * Body: { userid }
 */
router.post('/getInvoices', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Invoices Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getInvoices', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getInvoices(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Invoices Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getInvoices', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getAccountBalance
 * Body: { userid }
 */
router.post('/v1.0/getAccountBalance', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Balance Not Found', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAccountBalanceV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await EntitlementServices.getAccountBalanceV1(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAccountBalanceV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getAccountStatement
 * Body: { userid, fromDate, toDate }
 */
router.post('/v1.0/getAccountStatement', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Statement Not Found', data: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAccountStatementV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, fromDate, toDate } = req.body;
        const spResObj = await EntitlementServices.getAccountStatementV1(userid, fromDate, toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAccountStatementV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// C# Parity Routes — converted from EntitlementController.cs
// =============================================================================

router.post('/fetchSubscriptionDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchSubscriptionDetails', userId, ipAddress, req.body);
        const spResObj = await EntitlementServices.checkSubscription(req.body.userid);
        if (spResObj.length > 0) {
            const first = spResObj[0];
            if (first.Id === 'Y') {
                const spSub = await EntitlementServices.getSubscriptionDetails(req.body.userid);
                if (spSub.length > 0) {
                    response.responseCode = '00';
                    response.responseMessage = first.Message;
                    response.data = spSub[0];
                } else {
                    response.responseCode = '01';
                    response.responseMessage = 'Details Not Found';
                }
            } else if (first.Id === 'E') {
                response.data = { remaining_days: '0' };
            } else {
                response.responseCode = '03';
                response.responseMessage = first.Message;
            }
        } else {
            response.responseCode = '04';
            response.responseMessage = 'No Plan';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchSubscriptionDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/fetchEntitlementDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchEntitlementDetails', userId, ipAddress, req.body);
        const spResObj = await EntitlementServices.getEntitlementDetails(req.body.userid, '');
        if (spResObj.length > 0) {
            const grouped = {};
            for (const row of spResObj) {
                if (!grouped[row.module_id]) {
                    grouped[row.module_id] = {
                        id: row.id, module_desc: row.module_desc,
                        module_id: row.module_id, module_name: row.module_name,
                        services: []
                    };
                }
                grouped[row.module_id].services.push({
                    service_code: row.service_code, service_desc: row.service_desc,
                    service_icon: row.service_icon, service_id: row.service_id,
                    service_name: row.service_name, id: row.id, url: row.url
                });
            }
            response.responseCode = '00';
            response.responseMessage = 'Entitlement Fetched Successfully';
            response.data = Object.values(grouped);
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchEntitlementDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/fetchEntitlementModuleDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchEntitlementModuleDetails', userId, ipAddress, req.body);
        const spEntitlementResObj = await EntitlementServices.getEntitlementDetails(req.body.userid, '');
        const modules = [];
        const spModulesResObj = await EntitlementServices.getAllModules(req.body.userid);
        if (spModulesResObj.length > 0) {
            for (const mod of spModulesResObj) {
                let flag = false;
                for (const ent of spEntitlementResObj) {
                    if (ent.module_id === mod.id) { flag = true; break; }
                }
                modules.push({
                    id: mod.id, module_active_icon: mod.module_active_icon,
                    module_desc: mod.module_desc, module_inactive_icon: mod.module_inactive_icon,
                    module_name: mod.module_name, module_selected_icon: mod.module_selected_icon,
                    module_url: mod.module_url, status: flag ? 'Y' : 'N'
                });
            }
        }
        response.responseCode = '00';
        response.responseMessage = 'Entitlement Fetched Successfully';
        response.data = modules;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchEntitlementModuleDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/fetchEntitlementModuleDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchEntitlementModuleDetailsV1', userId, ipAddress, req.body);
        const spEntitlementResObj = await EntitlementServices.getEntitlementDetailsV2(req.body.userid);
        if (spEntitlementResObj.length > 0) {
            // Port of C# FetchEntitlementDetailsV2SPResponse.toEntitleMentResponse()
            // GroupBy module_name, map module fields from first row, nest services
            const grouped = {};
            for (const row of spEntitlementResObj) {
                if (!grouped[row.module_name]) {
                    grouped[row.module_name] = {
                        id: row.id, module_id: row.id,
                        module_name: row.module_name, module_desc: row.module_desc,
                        module_active_icon: row.module_active_icon,
                        module_inactive_icon: row.module_inactive_icon,
                        module_selected_icon: row.module_selected_icon,
                        module_url: row.module_url, services: []
                    };
                }
                grouped[row.module_name].services.push({
                    id: row.id, service_code: row.service_code,
                    service_desc: row.service_desc, service_icon: row.service_active_icon,
                    service_id: row.id, service_name: row.service_name,
                    url: row.service_url, service_active_icon: row.service_active_icon,
                    service_inactive_icon: row.service_inactive_icon,
                    service_selected_icon: row.service_selected_icon,
                    service_url: row.service_url
                });
            }
            response.responseCode = '00';
            response.responseMessage = 'Entitlement Fetched Successfully';
            response.data = Object.values(grouped);
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchEntitlementModuleDetailsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/fetchEntitlementServiceDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;

    try {
        userId = req.userId || 0;
        const moduleId = Number(req.body.moduleId); // ✅ Fix: parse to number once

        requestLogger.logRequest(CONTROLLER_NAME, 'fetchEntitlementServiceDetails', userId, ipAddress, req.body);

        const [spEntitlementResObj, spModulesResObj] = await Promise.all([
            EntitlementServices.getEntitlementDetails(req.body.userid, moduleId),
            EntitlementServices.getAllServices(req.body.userid)
        ]);

        const modules = [];

        if (spModulesResObj.length > 0) {
            requestLogger.logRequest(CONTROLLER_NAME, 'fetchEntitlementServiceDetails-services', userId, ipAddress, spModulesResObj);
            requestLogger.logRequest(CONTROLLER_NAME, 'fetchEntitlementServiceDetails-entitlements', userId, ipAddress, spEntitlementResObj);

            for (const mod of spModulesResObj) {
                const entForModule = spEntitlementResObj.find(
                    ent => ent.service_id === mod.id && ent.module_id === moduleId // ✅ both numbers now
                );
                const entForService = spEntitlementResObj.find(
                    ent => ent.service_id === mod.id
                );

                if (entForModule) {
                    modules.push({
                        id: mod.id,
                        service_active_icon: mod.service_active_icon,
                        service_code: mod.service_code,
                        service_desc: mod.service_desc,
                        service_inactive_icon: mod.service_inactive_icon,
                        service_name: mod.service_name,
                        service_selected_icon: mod.service_selected_icon,
                        service_url: mod.service_url,
                        status: entForService ? 'Y' : 'N'
                    });
                }
            }
        }

        response.responseCode = '00';
        response.responseMessage = 'Entitlement Fetched Successfully';
        response.data = modules;
        return res.status(200).json(response);

    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchEntitlementServiceDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/fetchSubscriptionPlans', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchSubscriptionPlans', userId, ipAddress, req.body);
        const plans = await EntitlementServices.getPricingPlans(req.body.userid, req.body.countryCode);
        const finalPlans = [];
        if (plans.length > 0) {
            const features = await EntitlementServices.getPricingPlansFeatures(req.body.userid, '');
            if (features.length > 0) {
                response.responseCode = '00';
                response.responseMessage = 'Plans Fetched Successfully';
            }
            for (const plan of plans) {
                const planFeatures = [];
                for (const feature of features) {
                    if (feature.Basic === 'Yes' && plan.plan_name === 'Basic') {
                        planFeatures.push({ feature_name: feature.key_features, status: 'Y' });
                    } else if (feature.Premium === 'Yes' && plan.plan_name === 'Premium') {
                        planFeatures.push({ feature_name: feature.key_features, status: 'Y' });
                    } else if (feature.Standard === 'Yes' && plan.plan_name === 'Standard') {
                        planFeatures.push({ feature_name: feature.key_features, status: 'Y' });
                    } else {
                        planFeatures.push({ feature_name: feature.key_features, status: 'N' });
                    }
                }
                finalPlans.push({
                    features: planFeatures, button_text: plan.button_text, id: plan.id,
                    currency: plan.currency, is_enabled: plan.is_enabled, plan_desc: plan.plan_desc,
                    plan_duration: plan.plan_duration, plan_name: plan.plan_name,
                    plan_price: plan.plan_price, setup_fee: plan.setup_fee, total_price: plan.total_price
                });
            }
        }
        response.data = finalPlans;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchSubscriptionPlans', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

const ENTITLEMENT_BASIC_AUTH = 'c3VwcG9ydEBhbmxvb2suY29tOnM1eTJUaWxzSnFKRGdKNUw=';

// Helper: generate payin link via RAZORPAY or PHONEPE
async function generatePaymentLink(userId, ipAddress, reqUserid, orderId, orderAmount, purpose, provider, refId) {
    let url, apiRequest;
    if (provider === 'PHONEPE') {
        url = 'https://bumppy.in/payment_gateway/phonepe_pg/v1/request.php';
    } else {
        url = 'https://payin.prmoto.com/api/Intent/v2/generateIntent';
    }
    apiRequest = {
        amount: orderAmount, customerMobile: '9168805979', customerName: 'Suhas',
        merchantId: '1033', merchantSecret: '920bce32ab64d80bc14e2e1ba49813b994f8cb0a',
        referenceId: refId
    };
    requestLogger.logRequest(CONTROLLER_NAME, 'generatePaymentLink-request', userId, ipAddress, apiRequest);
    const apiResponse = await postMethod1(url, ENTITLEMENT_BASIC_AUTH, JSON.stringify(apiRequest));
    requestLogger.logRequest(CONTROLLER_NAME, 'generatePaymentLink-response', userId, ipAddress, apiResponse);
    let decoded = {};
    try { decoded = JSON.parse(apiResponse); } catch (_) { }
    return { paymentLink: decoded.upiIntent || '' };
}

router.post('/buySubscriptionPlan', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'buySubscriptionPlan', userId, ipAddress, req.body);
        const spRes = await EntitlementServices.buySubscriptionPlan(req.body.userid, req.body.planid);
        if (spRes.length > 0) {
            const p = spRes[0].Extra.split('|');
            const [orderAmount, orderId, gatewayID] = [p[0], p[1], p[2]];
            if (gatewayID === 'RAZORPAY') {
                const spLink = await EntitlementServices.generatePayinLink(req.body.userid, orderId, orderAmount, 'subscription');
                requestLogger.logRequest(CONTROLLER_NAME, 'buySubscriptionPlan-link', userId, ipAddress, spLink);
                if (spLink.length > 0 && spLink[0].Id === 'Y') {
                    const p2 = spLink[0].Extra.split('|');
                    const [refId, provider] = [p2[0], p2[1]];
                    const data = await generatePaymentLink(userId, ipAddress, req.body.userid, orderId, orderAmount, 'subscription', provider, refId);
                    response.responseCode = '00';
                    response.responseMessage = 'PAYMENT LINK GENERATED SUCCESSFULLY';
                    response.data = data;
                }
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'buySubscriptionPlan', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/startTrialPlan', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'startTrialPlan', userId, ipAddress, req.body);
        const spRes = await EntitlementServices.startTrialPlan(req.body.userid);
        if (spRes.length > 0) {
            const first = spRes[0];
            if (first.Id === 'Y') {
                response.responseCode = '00';
                if (first.Extra && first.Extra.includes('|')) {
                    const p = first.Extra.split('|');
                    const [purpose, getLagoPlanId, subscriptionId, subscriptionName, custId] = p;
                    if (purpose === 'trial') {
                        assignPlanToCustomer(custId, getLagoPlanId, subscriptionId, subscriptionName, 'anniversary');
                    }
                }
            }
            response.responseMessage = first.Message;
            response.data = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'startTrialPlan', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/cancelSubscriptionPlan', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'cancelSubscriptionPlan', userId, ipAddress, req.body);
        const spRes = await EntitlementServices.cancelSubscriptionPlan(req.body.userid, req.body.reason);
        if (spRes.length > 0) {
            const first = spRes[0];
            if (first.Id === 'Y') { response.responseCode = '00'; }
            response.responseMessage = first.Message;
            response.data = first;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'cancelSubscriptionPlan', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/upgradeSubscriptionPlan', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'upgradeSubscriptionPlan', userId, ipAddress, req.body);
        const spRes = await EntitlementServices.buySubscriptionPlan(req.body.userid, req.body.planId);
        if (spRes.length > 0) {
            const p = spRes[0].Extra.split('|');
            const [orderAmount, orderId, gatewayID] = [p[0], p[1], p[2]];
            if (gatewayID === 'RAZORPAY') {
                const spLink = await EntitlementServices.generatePayinLink(req.body.userid, orderId, orderAmount, 'subscription');
                requestLogger.logRequest(CONTROLLER_NAME, 'upgradeSubscriptionPlan-link', userId, ipAddress, spLink);
                if (spLink.length > 0 && spLink[0].Id === 'Y') {
                    const p2 = spLink[0].Extra.split('|');
                    const refId = p2[0];
                    const data = await generatePaymentLink(userId, ipAddress, req.body.userid, orderId, orderAmount, 'subscription', 'RAZORPAY', refId);
                    response.responseCode = '00';
                    response.responseMessage = 'PAYMENT LINK GENERATED SUCCESSFULLY';
                    response.data = data;
                }
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'upgradeSubscriptionPlan', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/fetchAlaCarte', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'fetchAlaCarte', userId, ipAddress, req.body);
        const spResObj = await EntitlementServices.getAlaCarteServicesItems(req.body.userid);
        if (spResObj.length > 0) {
            const grouped = {};
            for (const row of spResObj) {
                if (!grouped[row.pk_add_on_module_id]) {
                    grouped[row.pk_add_on_module_id] = {
                        id: row.pk_add_on_module_id, add_on_module_name: row.add_on_module_name,
                        module_price: row.module_price, module_name: row.module_name, services: []
                    };
                }
                grouped[row.pk_add_on_module_id].services.push({
                    service_code: row.service_code, service_name: row.service_name, id: row.id
                });
            }
            response.responseCode = '00';
            response.responseMessage = 'A la Carte Fetched Successfully';
            response.data = Object.values(grouped);
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'fetchAlaCarte', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/buyAddOns', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'buyAddOns', userId, ipAddress, req.body);
        const spRes = await EntitlementServices.buyAddOns(req.body.userid, req.body.addOns);
        if (spRes.length > 0) {
            const p = spRes[0].Extra.split('|');
            const [orderAmount, orderId, gatewayID] = [p[0], p[1], p[2]];
            if (gatewayID === 'RAZORPAY') {
                const spLink = await EntitlementServices.generatePayinLink(req.body.userid, orderId, orderAmount, 'add_on_purchase');
                requestLogger.logRequest(CONTROLLER_NAME, 'buyAddOns-link', userId, ipAddress, spLink);
                if (spLink.length > 0 && spLink[0].Id === 'Y') {
                    const p2 = spLink[0].Extra.split('|');
                    const refId = p2[0];
                    const data = await generatePaymentLink(userId, ipAddress, req.body.userid, orderId, orderAmount, 'add_on_purchase', 'RAZORPAY', refId);
                    response.responseCode = '00';
                    response.responseMessage = 'PAYMENT LINK GENERATED SUCCESSFULLY';
                    response.data = data;
                }
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'buyAddOns', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/getAllUserSubscriptions', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAllUserSubscriptions', userId, ipAddress, req.body);
        const spResObj = await EntitlementServices.getAllUserSubscriptions(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Subscriptions Fetched Successfully';
            response.data = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getAllUserSubscriptions', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;
