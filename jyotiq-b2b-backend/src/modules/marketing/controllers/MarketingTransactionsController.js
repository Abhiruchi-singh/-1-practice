
const express = require('express');
const router = express.Router();
const axios = require('axios');
const TransactionsServices = require('../services/Transaction/transactionsServices');
const { assignPlanToCustomer } = require('../utils/getLagoUtility');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingTransactionsController';

// No RBAC middleware — routes are unprotected during frontend integration phase


router.post('/getTransactionsReport', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Tranactions Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getTransactionsReport', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, fromDate, toDate } = req.body;
        const spResObj = await TransactionsServices.getTransactionReport(userid, fromDate, toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Transactions Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getTransactionsReport', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/getTransactionsReport', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Tranactions Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getTransactionsReportV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, fromDate, toDate, paymentMode } = req.body;
        const spResObj = await TransactionsServices.getTransactionReportV1(userid, fromDate, toDate, paymentMode);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Transactions Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getTransactionsReportV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


router.post('/v1.0/getTransactionsAnalytics', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Data Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getTransactionsAnalyticsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, fromDate, toDate } = req.body;
        const spResObj = await TransactionsServices.getTransactionAnalyticsV1(userid, fromDate, toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getTransactionsAnalyticsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getProcessedSettlements
 * Body: { userid, fromDate, toDate }
 */
router.post('/v1.0/getProcessedSettlements', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Settlements Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getProcessedSettlementsV1', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, fromDate, toDate } = req.body;
        const spResObj = await TransactionsServices.getProcessedSettlementsV1(userid, fromDate, toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getProcessedSettlementsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Wallet & Settlement Endpoints
// =============================================================================

/**
 * POST /getWalletDetails
 * Body: { userid }
 */
router.post('/getWalletDetails', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Details Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getWalletDetails', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await TransactionsServices.getWalletDetails(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Wallet Details Fetched Successfully';
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getWalletDetails', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getSettlementAccountList
 * Body: { userid }
 */
router.post('/getSettlementAccountList', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Details Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getSettlementAccountList', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const spResObj = await TransactionsServices.getAllSettlementBankAccounts(req.body.userid);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Bank Accounts Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getSettlementAccountList', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /addSettlementAccount
 * Body: { userid, account, ifsc, bankName, bankHolderName }
 */
router.post('/addSettlementAccount', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Bank add Failed', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'addSettlementAccount', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, account, ifsc, bankName, bankHolderName } = req.body;
        const spResObj = await TransactionsServices.addSettlementBankAccount(userid, account, ifsc, bankName, bankHolderName);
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
        requestLogger.logError(controllerName, 'addSettlementAccount', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Payout Endpoints
// =============================================================================

/**
 * POST /getAllPayouts
 * Body: { userid, fromDate, toDate }
 */
router.post('/getAllPayouts', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Details Not Found', response: null };
    const ipAddress = getClientIp(req);
    const controllerName = CONTROLLER_NAME;
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(controllerName, 'getAllPayouts', userId, ipAddress, req.body);

        if (!req.body || !req.body.userid) {
            response.responseMessage = 'Invalid request: userid is required';
            return res.status(200).json(response);
        }

        const { userid, fromDate, toDate } = req.body;
        const spResObj = await TransactionsServices.getAllPayouts(userid, fromDate, toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Payouts Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(controllerName, 'getAllPayouts', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// =============================================================================
// Converted from C# — payinWebhook, paypalWebhook, getUpiReport,
//                      settlementProccess, refundProccess
// =============================================================================

/**
 * Helper: Initiates fund transfer via Paynnow API
 * Handles 3 pipes based on topupVia account number
 */
async function initiateFundTransfer(topupVia, order, bankName, amount, acc, ifsc, txnMode, basicAuth, logger) {
    let apiUrl = '';
    let payload = {};

    if (topupVia === '001463400006363') {
        apiUrl = 'https://apitranxt.paynnow.com/api/Payments/FundInstanttransfer';
        payload = {
            refrenceid: order, customername: bankName, customerMob: '9891167366',
            amount: parseFloat(amount), bankaccount: acc, bankifsccode: ifsc,
            transactionType: txnMode, emailid: 'admin@bumppy.in'
        };
    } else if (topupVia === '001463400003400') {
        apiUrl = 'https://apitranxt.paynnow.com/api/Payments/FundInstanttransferold';
        payload = {
            refrenceid: order, customername: bankName, customerMob: '9891167366',
            amount: parseFloat(amount), bankaccount: acc, bankifsccode: ifsc,
            transactionType: txnMode, emailid: 'admin@bumppy.in'
        };
    } else if (topupVia === '435111000023') {
        apiUrl = 'https://apitranxt.paynnow.com/api/Payout/CreateFundTransfer';
        payload = {
            p6_refrence_id: order, p5_customername: bankName, p8_phoneno: '9891167366',
            p4_amount: amount, p1_Account: acc, p2_ifsccode: ifsc,
            p3_mode: txnMode, p7_emailid: 'admin@bumppy.in'
        };
    }

    if (!apiUrl) return { success: false };

    logger('Payload', payload);
    const res = await axios.post(apiUrl, payload, {
        headers: { 'Authorization': `Basic ${basicAuth}`, 'Content-Type': 'application/json' }
    });
    logger('Response', res.data);
    return { success: res.data && res.data.responseCode === '00', data: res.data };
}

/**
 * POST /payinWebhook
 * Webhook for UPI/payment gateway callbacks
 * Body: { refId, txnStatus, amount, upiTxnId, custRef }
 */
router.post('/payinWebhook', async (req, res) => {
    let response = { responseCode: '00', responseMessage: 'Success', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'payinWebhook', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await TransactionsServices.updatePayinLink(
            b.refId, String(b.txnStatus), b.amount, b.upiTxnId, b.custRef
        );

        requestLogger.logRequest(CONTROLLER_NAME, 'payinWebhook-update', userId, ipAddress, spResObj);

        if (spResObj.length > 0 && spResObj[0].Extra && spResObj[0].Extra.includes('|')) {
            const resParams = spResObj[0].Extra.split('|');
            const purpose = resParams[0];
            if (purpose === 'subscription') {
                const custId = resParams[4];
                const planId = resParams[1];
                const subId = resParams[2];
                const subName = resParams[3];
                assignPlanToCustomer(custId, planId, subId, subName, 'anniversary');
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'payinWebhook', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1/paypalWebhook
 * PayPal webhook receiver
 * Body: { PayPal IPN/webhook fields }
 */
router.post('/v1/paypalWebhook', async (req, res) => {
    let response = { responseCode: '00', responseMessage: 'Success', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'paypalWebhookV1', userId, ipAddress, req.body);

        const spResObj = await TransactionsServices.updatePayinLink('', '', '', '', '');

        requestLogger.logRequest(CONTROLLER_NAME, 'paypalWebhookV1-update', userId, ipAddress, spResObj);

        if (spResObj.length > 0 && spResObj[0].Extra && spResObj[0].Extra.includes('|')) {
            const resParams = spResObj[0].Extra.split('|');
            const purpose = resParams[0];
            if (purpose === 'subscription') {
                const custId = resParams[4];
                const planId = resParams[1];
                const subId = resParams[2];
                const subName = resParams[3];
                assignPlanToCustomer(custId, planId, subId, subName, 'anniversary');
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'paypalWebhookV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getUpiReportPaynnow
 * Login to Paynnow API, then fetch UPI transaction report
 * Body: { userid, fromDate, toDate }
 */
router.post('/v1.0/getUpiReportPaynnow', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Details Not Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getUpiReportPaynnowV1', userId, ipAddress, req.body);

        const b = req.body;

        // Step 1: Login to Paynnow
        const loginRes = await axios.post('https://apitranxt.paynnow.com/api/Account/Login', {
            email: 'support@anlook.com',
            password: 'lnk3CsCtnfViLhV@2JZ'
        });

        if (loginRes.data && loginRes.data.accessToken) {
            // Step 2: Fetch UPI report
            const reportRes = await axios.post(
                'https://partners.paynnow.com/api/Payments/GetTransactionsreportnew',
                { fromDate: b.fromDate, toDate: b.toDate, ttype: '8' },
                { headers: { 'Authorization': `Bearer ${loginRes.data.accessToken}`, 'Content-Type': 'application/json' } }
            );

            if (reportRes.data && Array.isArray(reportRes.data) && reportRes.data.length > 0) {
                response.responseCode = '00';
                response.responseMessage = 'SUCCESS';
                response.response = reportRes.data;
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'getUpiReportPaynnowV1', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /settlementProccess
 * Process settlement payout: DB lookup → Paynnow fund transfer API
 * Body: { userid, amount, mode }
 */
router.post('/settlementProccess', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Details Not Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'settlementProccess', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await TransactionsServices.payoutProcess(b.userid, b.amount, b.mode);

        if (spResObj.length > 0) {
            const spResObj1 = spResObj[0];
            if (spResObj1.Id === 'Y' && spResObj1.Extra && spResObj1.Extra.includes('|')) {
                const parts = spResObj1.Extra.split('|');
                const [order, acc, ifsc, txnMode, url, bankName, topupVia] = parts;
                const BASIC_AUTH = process.env.BUMPPY_BASIC_AUTH || '';

                const logger = (label, data) => {
                    requestLogger.logRequest(CONTROLLER_NAME, `settlement-${label}`, userId, ipAddress, data);
                };

                try {
                    const result = await initiateFundTransfer(topupVia, order, bankName, b.amount, acc, ifsc, txnMode, BASIC_AUTH, logger);
                    if (result.success) {
                        response.responseCode = '00';
                        response.responseMessage = 'Amount Settled Successfully';
                    }
                } catch (apiErr) {
                    requestLogger.logError(CONTROLLER_NAME, 'settlementProccess-api', userId, ipAddress, apiErr);
                }
            } else {
                response.responseMessage = spResObj1.Message || 'Settlement Failed';
                response.responseCode = '02';
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'settlementProccess', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/refundProccess
 * Process refund: DB lookup → Paynnow fund transfer API (same pipe routing as settlement)
 * Body: { userid, amount, transactionId }
 */
router.post('/v1.0/refundProccess', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Details Not Found', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'refundProccess', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await TransactionsServices.refundProcess(b.userid, b.amount, b.transactionId);

        if (spResObj.length > 0) {
            const spResObj1 = spResObj[0];
            if (spResObj1.Id === 'Y' && spResObj1.Extra && spResObj1.Extra.includes('|')) {
                const parts = spResObj1.Extra.split('|');
                const [order, acc, ifsc, txnMode, url, bankName, topupVia] = parts;
                const BASIC_AUTH = process.env.BUMPPY_BASIC_AUTH || '';

                const logger = (label, data) => {
                    requestLogger.logRequest(CONTROLLER_NAME, `refund-${label}`, userId, ipAddress, data);
                };

                try {
                    const result = await initiateFundTransfer(topupVia, order, bankName, b.amount, acc, ifsc, txnMode, BASIC_AUTH, logger);
                    if (result.success) {
                        response.responseCode = '00';
                        response.responseMessage = 'Amount Settled Successfully';
                    }
                } catch (apiErr) {
                    requestLogger.logError(CONTROLLER_NAME, 'refundProccess-api', userId, ipAddress, apiErr);
                }
            } else {
                response.responseMessage = spResObj1.Message || 'Refund Failed';
                response.responseCode = '02';
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'refundProccess', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

module.exports = router;
