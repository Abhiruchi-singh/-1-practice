/**
 * SubscriptionAddonController — REST API for the Add-On Pricing System
 *
 * Works ON TOP of the existing subscription/entitlement system.
 * Does NOT manage plans or subscriptions (that's handled by EntitlementController).
 *
 * Mounted at: /api/Subscription
 *
 * Endpoints:
 *   POST /checkServiceAccess  — Check if user can use a service (core flow)
 *   POST /getAddonPricing     — Get add-on pricing with bulk discounts
 *   POST /purchaseAddon       — Purchase add-on units
 *   POST /getUsageSummary     — Get usage vs limits for all services
 *   POST /getAddonHistiOkory     — Get add-on purchase history
 *   POST /incrementUsage      — Record usage after action
 *   POST /getServiceLimits    — Get per-service limits for all plans
 */

const express = require('express');
const router = express.Router();
const SubscriptionAddonService = require('../services/Pricing/subscriptionAddonService');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingSubscriptionController';

router.post('/v1.0/checkServiceAccess', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Access Check Failed', data: null };

    console.log(req);
    
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.body?.userid || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'checkServiceAccess', userId, ipAddress, req.body);

        const userid = req.body?.userid;
        const { serviceCode, requestedQty } = req.body;

        if (!userid || !serviceCode) {
            response.responseMessage = 'Invalid request: userid and serviceCode are required';
            return res.status(200).json(response);
        }

        const result = await SubscriptionAddonService.checkServiceAccess(
            userid, serviceCode, requestedQty || 1
        );

        response.responseCode = '00';
        response.responseMessage = result.message;
        response.data = result;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'checkServiceAccess', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getUsageSummary', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Usage Not Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getUsageSummary', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const summary = await SubscriptionAddonService.getUserUsageSummary(req.body.userid);

        if (summary.plan) {
            response.responseCode = '00';
            response.responseMessage = 'Usage Summary Fetched Successfully';
            response.data = summary;
        } else {
            response.responseMessage = 'No active subscription found';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getUsageSummary', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// Auth middleware — all endpoints require JWT
router.use(jwtAuth);

// =============================================================================
// Service Access Check (Core Flow)
// =============================================================================

/**
 * POST /checkServiceAccess
 * Body: { userid, serviceCode, requestedQty? }
 * Checks if user can use a service — returns ALLOWED or EXCEEDED with pricing
 */
router.post('/checkServiceAccess', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Access Check Failed', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'checkServiceAccess', userId, ipAddress, req.body);

        const userid = req.user?.client_id || req.body?.userid;
        const { serviceCode, requestedQty } = req.body;

        if (!userid || !serviceCode) {
            response.responseMessage = 'Invalid request: userid and serviceCode are required';
            return res.status(200).json(response);
        }

        const result = await SubscriptionAddonService.checkServiceAccess(
            userid, serviceCode, requestedQty || 1
        );

        response.responseCode = '00';
        response.responseMessage = result.message;
        response.data = result;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'checkServiceAccess', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Add-On Pricing
// =============================================================================

/**
 * POST /getAddonPricing
 * Body: { serviceCode, quantity }
 * Returns calculated price with bulk discount applied + all tier options
 */
router.post('/getAddonPricing', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Pricing Not Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAddonPricing', userId, ipAddress, req.body);

        if (!req.body || !req.body.serviceCode || !req.body.quantity) {
            response.responseMessage = 'Invalid request: serviceCode and quantity are required';
            return res.status(200).json(response);
        }

        const { serviceCode, quantity } = req.body;
        const [pricing, bulkOptions] = await Promise.all([
            SubscriptionAddonService.getAddonPricing(serviceCode, quantity),
            SubscriptionAddonService.getBulkPricingOptions(serviceCode)
        ]);

        response.responseCode = '00';
        response.responseMessage = 'Pricing Fetched Successfully';
        response.data = {
            serviceCode,
            quantity,
            ...pricing,
            bulkOptions
        };
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getAddonPricing', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Add-On Purchases
// =============================================================================

/**
 * POST /purchaseAddon
 * Body: { userid, serviceCode, quantity }
 * Purchases add-on units and extends the user's allowance
 */
router.post('/purchaseAddon', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Purchase Failed', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'purchaseAddon', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid || !req.body.serviceCode || !req.body.quantity) {
            response.responseMessage = 'Invalid request: userid, serviceCode, and quantity are required';
            return res.status(200).json(response);
        }

        const { userid, serviceCode, quantity } = req.body;

        if (quantity < 1) {
            response.responseMessage = 'Quantity must be at least 1';
            return res.status(200).json(response);
        }

        const result = await SubscriptionAddonService.purchaseAddon(userid, serviceCode, quantity);

        response.responseCode = '00';
        response.responseMessage = 'Add-On Purchased Successfully';
        response.data = result;
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'purchaseAddon', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getAddonHistory
 * Body: { userid }
 * Returns user's add-on purchase history
 */
router.post('/getAddonHistory', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Purchases Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAddonHistory', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const history = await SubscriptionAddonService.getAddonPurchaseHistory(req.body.userid);

        if (history.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Purchase History Fetched Successfully';
            response.data = history;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getAddonHistory', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Usage Tracking
// =============================================================================

/**
 * POST /getUsageSummary
 * Body: { userid }
 * Returns per-service usage vs limits with percentages
 */
router.post('/getUsageSummary', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Usage Not Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getUsageSummary', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const summary = await SubscriptionAddonService.getUserUsageSummary(req.body.userid);

        if (summary.plan) {
            response.responseCode = '00';
            response.responseMessage = 'Usage Summary Fetched Successfully';
            response.data = summary;
        } else {
            response.responseMessage = 'No active subscription found';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getUsageSummary', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /incrementUsage
 * Body: { userid, serviceCode, quantity? }
 * Records usage after a successful action
 */
router.post('/incrementUsage', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Usage Update Failed', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'incrementUsage', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid || !req.body.serviceCode) {
            response.responseMessage = 'Invalid request: userid and serviceCode are required';
            return res.status(200).json(response);
        }

        const { userid, serviceCode, quantity } = req.body;
        await SubscriptionAddonService.incrementUsage(userid, serviceCode, quantity || 1);

        // Return updated usage
        const usage = await SubscriptionAddonService.getServiceUsage(userid, serviceCode);

        response.responseCode = '00';
        response.responseMessage = 'Usage Updated Successfully';
        response.data = {
            serviceCode,
            usedCount: usage.usedCount,
            freeLimit: usage.freeLimit,
            addonUnits: usage.addonCount,
            totalAllowed: usage.isUnlimited ? -1 : usage.freeLimit + usage.addonCount,
            remaining: usage.isUnlimited ? -1 : Math.max(0, (usage.freeLimit + usage.addonCount) - usage.usedCount)
        };
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'incrementUsage', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Service Limits (for pricing page display)
// =============================================================================

/**
 * POST /getServiceLimits
 * Body: { }
 * Returns per-service free limits for all plans (used on pricing page)
 */
router.post('/getServiceLimits', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Limits Not Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getServiceLimits', userId, ipAddress, req.body);

        const limits = await SubscriptionAddonService.getAllPlansServiceLimits();

        if (Object.keys(limits).length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Service Limits Fetched Successfully';
            response.data = limits;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getServiceLimits', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Postpaid Billing Endpoints
// =============================================================================

/**
 * POST /getOutstandingBill
 * Body: { userid, billingCycleStart? (YYYY-MM-DD, optional) }
 * Returns all postpaid_pending charges for a user — their current outstanding bill.
 */
router.post('/getOutstandingBill', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Could not fetch bill', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getOutstandingBill', userId, ipAddress, req.body);

        const userid = req.user?.client_id || req.body?.userid;
        if (!userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { billingCycleStart } = req.body;
        const bill = await SubscriptionAddonService.getOutstandingBill(userid, billingCycleStart || null);

        response.responseCode = '00';
        response.responseMessage = bill.chargeCount > 0
            ? `Outstanding bill: ₹${bill.totalOutstanding} (${bill.chargeCount} service(s))`
            : 'No outstanding charges';
        response.data = bill;

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getOutstandingBill', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /settleBill
 * Body: { userid, billingCycleStart (YYYY-MM-DD), paymentRef? }
 * Marks all postpaid_pending charges for a billing cycle as 'completed'.
 * Called after payment is collected (Razorpay webhook, manual, etc.)
 */
router.post('/settleBill', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Settlement Failed', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'settleBill', userId, ipAddress, req.body);

        const userid = req.user?.client_id || req.body?.userid;
        const { billingCycleStart, paymentRef } = req.body;

        if (!userid || !billingCycleStart) {
            response.responseMessage = 'Invalid request: userid and billingCycleStart are required';
            return res.status(200).json(response);
        }

        const result = await SubscriptionAddonService.settleBill(userid, billingCycleStart, paymentRef || null);

        response.responseCode = '00';
        response.responseMessage = result.rowsSettled > 0
            ? `${result.rowsSettled} charge(s) settled successfully`
            : 'No pending charges found for this billing cycle';
        response.data = result;

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'settleBill', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


/**
 * POST /getInvoice
 * Returns a structured invoice for a given billing cycle.
 * Body: { userid, billingCycleStart? (YYYY-MM-DD, defaults to current month) }
 */
router.post('/getInvoice', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Could not generate invoice', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getInvoice', userId, ipAddress, req.body);

        const userid = req.user?.client_id || req.body?.userid;
        if (!userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        // Default to current billing cycle (1st of current month)
        const now = new Date();
        const defaultCycle = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
        const billingCycleStart = req.body.billingCycleStart || defaultCycle;

        // Fetch all charges for this cycle from addon_purchases (same as getOutstandingBill)
        const db = require('../config/db');
        const [charges] = await db.query(
            `SELECT service_code, quantity, unit_price, total_amount, currency, status,
                    DATE_FORMAT(billing_cycle_start, '%Y-%m-%d') as billing_cycle_start, created_at
             FROM addon_purchases
             WHERE userid = ? AND billing_cycle_start = ?
             ORDER BY service_code ASC`,
            [userid, billingCycleStart]
        );

        // Group line items by service
        const lineItemMap = {};
        let totalAmount = 0;
        let allSettled = true;

        for (const charge of charges) {
            const key = charge.service_code;
            if (!lineItemMap[key]) {
                lineItemMap[key] = {
                    service: key,
                    quantity: 0,
                    unitPrice: parseFloat(charge.unit_price),
                    total: 0,
                    currency: charge.currency
                };
            }
            lineItemMap[key].quantity += charge.quantity;
            lineItemMap[key].total += parseFloat(charge.total_amount);
            totalAmount += parseFloat(charge.total_amount);
            if (charge.status === 'postpaid_pending') allSettled = false;
        }

        const lineItems = Object.values(lineItemMap).map(item => ({
            ...item,
            total: parseFloat(item.total.toFixed(2))
        }));

        // Format billing period label
        const cycleDate = new Date(billingCycleStart);
        const monthLabel = cycleDate.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

        // Generate invoice number: INV-{userid}-{YYYY-MM}
        const cycleMonth = billingCycleStart.substring(0, 7).replace('-', '');
        const invoiceNumber = `INV-${userid}-${cycleMonth}`;

        const invoice = {
            invoiceNumber,
            userid,
            billingPeriod: monthLabel,
            billingCycleStart,
            lineItems,
            subtotal: parseFloat(totalAmount.toFixed(2)),
            currency: 'INR',
            status: charges.length === 0 ? 'NO_CHARGES' : allSettled ? 'PAID' : 'OUTSTANDING',
            generatedAt: new Date().toISOString()
        };

        response.responseCode = '00';
        response.responseMessage = charges.length === 0
            ? 'No charges found for this billing cycle'
            : `Invoice generated: ₹${invoice.subtotal} (${invoice.status})`;
        response.data = invoice;

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getInvoice', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;
