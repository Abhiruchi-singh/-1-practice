

const express = require('express');
const router = express.Router();
const axios = require('axios');
const AdminServices = require('../services/Admin/adminServices');
const WhatsappServices = require('../services/Whatsapp/whatsappServices');
const { sendSMSAirtel, postMethod } = require('../utils/utilFunction');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingAdminController';

// No RBAC middleware — routes are unprotected during frontend integration phase


// Simple emoji restore utility
function restoreEmoji(text) {
    if (!text) return text;
    try { return decodeURIComponent(text); }
    catch { return text; }
}


router.post('/getUserAccess', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getUserAccess', userId, ipAddress, req.body);

        const menus = [
            { menu_id: 1, menu_title: 'Dashboard', menu_url: '/admin/home', menu_status: 'active', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/add_blogs.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/add_blogs.svg' },
            { menu_id: 2, menu_title: 'Clients', menu_url: '/admin/Clients', menu_status: 'active', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/client.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/client.svg' },
            { menu_id: 3, menu_title: 'Logs', menu_url: '/admin/Logs', menu_status: 'active', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/logs.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/logs.svg' },
            { menu_id: 4, menu_title: 'Payout', menu_url: '/admin/payout', menu_status: 'active', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/payout.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/payout.svg' },
            { menu_id: 5, menu_title: 'Orders', menu_url: '/admin/orders', menu_status: 'active', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/orders.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/orders.svg' },
            { menu_id: 6, menu_title: 'Add Blog', menu_url: '/admin/Blogs', menu_status: 'active', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/add_blogs.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/add_blogs.svg' },
            { menu_id: 7, menu_title: 'All Blogs', menu_url: '/admin/Allblogs', menu_status: 'active', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/all_blogs.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/all_blogs.svg' },
            { menu_id: 8, menu_title: 'WhatsApp', menu_url: '/admin/WhatsApp', menu_status: 'active', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/whatsapp_client.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/whatsapp_client.svg' },
            { menu_id: 9, menu_title: 'Chats', menu_url: '/admin/AdminChat', menu_status: 'active', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/send.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/send.svg' },
            { menu_id: 10, menu_title: 'Team', menu_url: '/admin/employee', menu_status: 'inactive', menu_active_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/active/employee.svg', menu_inactive_icons: 'https://bumppy.in/anlook/api/v1/uploads/admin/inactive/employee.svg' }
        ];

        response.responseCode = '00';
        response.responseMessage = 'Access Fetched Succesfully';
        response.response = menus;
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getUserAccess', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});


router.post('/v1.0/getUserBillingData', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getUserBillingDataV1', userId, ipAddress, req.body);

        const menus = [
            { id: 'A1001', user_name: 'Chaafo', billingAmount: '0.0', billingStatus: 'Closed', updatedOn: new Date().toISOString() },
            { id: 'A1031', user_name: 'Anlook', billingAmount: '51.2', billingStatus: 'Pending', updatedOn: new Date().toISOString() },
            { id: 'A1021', user_name: 'Kwality Veg', billingAmount: '948.28', billingStatus: 'Pending', updatedOn: new Date().toISOString() },
            { id: 'A1056', user_name: 'Handi Highway Dining', billingAmount: '2005.43', billingStatus: 'Pending', updatedOn: new Date().toISOString() }
        ];

        response.responseCode = '00';
        response.responseMessage = 'SUCCESS';
        response.response = menus;
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getUserBillingDataV1', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});


router.post('/getUserAccessV1', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getUserAccessV1', userId, ipAddress, req.body);

        const adminLoginObj = await AdminServices.getUserAccessV1(req.body.userid);
        if (adminLoginObj.length > 0) {
            const menuMap = {};
            adminLoginObj.forEach(item => {
                const key = item.pk_menu_id;
                if (!menuMap[key]) {
                    menuMap[key] = {
                        id: item.id,
                        menu_icon: item.menu_icon,
                        menu_title: item.menu_title,
                        menu_type: item.menu_type,
                        menu_url: item.menu_url,
                        pk_menu_id: item.pk_menu_id,
                        pk_submenu_id: item.pk_submenu_id,
                        submenus: []
                    };
                }
                menuMap[key].submenus.push({
                    id: item.id,
                    submenu_icon: item.submenu_icon,
                    submenu_title: item.submenu_title,
                    submenu_url: item.submenu_url
                });
            });
            const groupedList = Object.values(menuMap);
            response.responseCode = '00';
            response.responseMessage = 'Access Fetched Successfully';
            response.response = groupedList;
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getUserAccessV1', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});


router.post('/getAllClientList', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAllClientList', userId, ipAddress, req.body);

        await AdminServices.adminActivity(req.body.userid, 'GET USER LIST', ipAddress, req.body.latitude || '', req.body.longitude || '');
        const adminLoginObj = await AdminServices.getAllClients(req.body.userid);
        if (adminLoginObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = adminLoginObj;
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getAllClientList', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});


router.post('/client/activateClient', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'activateClient', userId, ipAddress, req.body);

        const activity = 'activated client ' + req.body.userid;
        await AdminServices.adminActivity(req.body.adminId, activity, ipAddress, req.body.latitude || '', req.body.longitude || '');
        const spResObj = await AdminServices.changeClientDetails(req.body.userid, 'activate', '', '', '');
        if (spResObj.length > 0) {
            if (spResObj[0].Id === 'Y') response.responseCode = '00';
            response.responseMessage = spResObj[0].Message;
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'activateClient', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});


router.post('/client/deactivateClient', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'deactivateClient', userId, ipAddress, req.body);

        const activity = 'deactivated client ' + req.body.userid;
        await AdminServices.adminActivity(req.body.adminId, activity, ipAddress, req.body.latitude || '', req.body.longitude || '');
        const spResObj = await AdminServices.changeClientDetails(req.body.userid, 'deactivate', '', '', '');
        if (spResObj.length > 0) {
            if (spResObj[0].Id === 'Y') response.responseCode = '00';
            response.responseMessage = spResObj[0].Message;
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'deactivateClient', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});


router.post('/client/configureWhatsappCredentials', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'configureWhatsappCredentials', userId, ipAddress, req.body);

        const b = req.body;
        const activity = 'configure whatsapp credentials for client ' + b.userid;
        await AdminServices.adminActivity(b.adminId, activity, ipAddress, b.latitude || '', b.longitude || '');
        const spResObj = await AdminServices.configureWhatsappCredentials(b.userid, b.appId, b.businessAccId, b.token, b.phoneNoId);
        if (spResObj.length > 0) {
            if (spResObj[0].Id === 'Y') response.responseCode = '00';
            response.responseMessage = spResObj[0].Message;
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'configureWhatsappCredentials', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

router.post('/getAllClientsCatalogueOrders', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Orders Not Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAllClientsCatalogueOrders', userId, ipAddress, req.body);

        const b = req.body;
        await AdminServices.adminActivity(b.adminId, 'GET USER LIST', ipAddress, b.latitude || '', b.longitude || '');
        const commaSeparatedStatuses = (b.statuses || []).join(',');
        const spResObj = await AdminServices.getAllClientsCatalogueOrders(b.userid, commaSeparatedStatuses, b.fromdate, b.todate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Orders Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getAllClientsCatalogueOrders', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

/**
 * POST /orders/changeOrderStatus
 * Body: { userid, adminId, orderid, status, latitude, longitude }
 */
router.post('/orders/changeOrderStatus', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '02', responseMessage: 'No Data Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'changeOrderStatus', userId, ipAddress, req.body);

        const b = req.body;
        const activity = 'changed order status for order with orderid ' + b.orderid + ' to ' + b.status;
        await AdminServices.adminActivity(b.adminId, activity, ipAddress, b.latitude || '', b.longitude || '');
        const spResObj = await AdminServices.changeOrderStatus(b.userid, b.orderid, b.status);
        if (spResObj.length > 0) {
            if (spResObj[0].Id === 'Y') response.responseCode = '00';
            response.responseMessage = spResObj[0].Message;
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'changeOrderStatus', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

// =============================================================================
// Payout & Dashboard Endpoints
// =============================================================================

/**
 * POST /getAllPayoutList
 * Body: { userid, adminId, fromDate, toDate }
 */
router.post('/getAllPayoutList', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '02', responseMessage: 'No Transactions Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAllPayoutList', userId, ipAddress, req.body);

        const b = req.body;
        await AdminServices.adminActivity(b.adminId, 'GET PAYOUT LIST', ipAddress, '', '');
        const [adminLoginObj, adminAnalyticsObj] = await Promise.all([
            AdminServices.getAllPayoutsAdmin(b.userid, b.fromDate, b.toDate),
            AdminServices.getAllPayoutsAnalyticsAdmin(b.userid, b.fromDate, b.toDate)
        ]);
        if (adminLoginObj.length > 0) {
            const resObj = { report: adminLoginObj };
            if (adminAnalyticsObj.length > 0) {
                resObj.analytics = adminAnalyticsObj[0];
            }
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = resObj;
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getAllPayoutList', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

/**
 * POST /getDashboardAnalytics
 * Body: { userid, adminId, interval }
 */
router.post('/getDashboardAnalytics', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '02', responseMessage: 'No Transactions Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getDashboardAnalytics', userId, ipAddress, req.body);

        const b = req.body;
        await AdminServices.adminActivity(b.adminId, 'GET PAYOUT LIST', ipAddress, '', '');
        const adminLoginObj = await AdminServices.getDashboardAnalyticsAdmin(b.userid, b.interval);
        if (adminLoginObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = adminLoginObj[0];
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getDashboardAnalytics', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

// =============================================================================
// Logs & Reports Endpoints
// =============================================================================

/**
 * POST /getAllWhatsappLogs
 * Body: { adminId, fromDate, toDate }
 */
router.post('/getAllWhatsappLogs', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Logs Not Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getAllWhatsappLogs', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await AdminServices.getAllWhatsappLogs(b.adminId, b.fromDate, b.toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Logs Fetched Successfully';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getAllWhatsappLogs', userId, ipAddress, error); return res.status(200).json(response); }
});

/**
 * POST /getTransactionsReport
 * Body: { userid, fromDate, toDate, pageIndex, recordPerPage }
 */
router.post('/getTransactionsReport', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Tranactions Not Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getTransactionsReport', userId, ipAddress, req.body);

        const b = req.body;
        const pageIndex = b.pageIndex || '1';
        const recordPerPage = b.recordPerPage || '100';
        const spResObj = await AdminServices.getAllTransactionsReport(b.userid, b.fromDate, b.toDate, pageIndex, recordPerPage);
        if (spResObj.length > 0) {
            const report = spResObj.map(e => {
                e.customer_name = restoreEmoji(e.customer_name);
                return e;
            });
            response.responseCode = '00';
            response.responseMessage = 'Transactions Fetched Successfully';
            response.response = report;
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getTransactionsReport', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

// =============================================================================
// Settlement Endpoints
// =============================================================================

/**
 * POST /v1.0/updateSettlementConfigurations
 * Body: { userid, adminId, settlementCycle, settlementDay }
 */
router.post('/v1.0/updateSettlementConfigurations', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Failed', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'updateSettlementConfigurations', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await AdminServices.updateSettlementConfigurationV1(b.userid, b.adminId, b.settlementCycle, b.settlementDay);
        if (spResObj.length > 0) {
            if (spResObj[0].Id === 'Y') response.responseCode = '00';
            response.responseMessage = spResObj[0].Message;
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'updateSettlementConfigurations', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

/**
 * POST /v1.0/getSettlementReport
 * Body: { userid, fromDate, toDate }
 */
router.post('/v1.0/getSettlementReport', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Tranactions Not Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getSettlementReport', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await AdminServices.getSettlementReportV1(b.userid, b.fromDate, b.toDate);
        if (spResObj.length > 0) {
            const report = spResObj.map(e => {
                e.customer_name = restoreEmoji(e.customer_name);
                return e;
            });
            response.responseCode = '00';
            response.responseMessage = 'Settlements Fetched Successfully';
            response.response = report;
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getSettlementReport', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

/**
 * POST /v1.0/processSettlement
 * Body: { userid, fromDate, toDate }
 */
router.post('/v1.0/processSettlement', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Tranactions Not Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'processSettlement', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await AdminServices.processSettlementV1(b.userid, b.fromDate, b.toDate);
        if (spResObj.length > 0) {
            if (spResObj[0].Id === 'Y') response.responseCode = '00';
            response.responseMessage = spResObj[0].Message;
            response.response = spResObj[0];
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'processSettlement', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

/**
 * POST /v1.0/getProcessedSettlements
 * Body: { userid, fromDate, toDate }
 */
router.post('/v1.0/getProcessedSettlements', async (req, res) => {
    const ipAddress = getClientIp(req);
    let response = { responseCode: '01', responseMessage: 'Settlements Not Found', response: null };
    let userId = 0;
    try {
        userId = req.userId || 0;
        const userName = req.userName || null;
        requestLogger.logRequest(CONTROLLER_NAME, 'getProcessedSettlements', userId, ipAddress, req.body);

        const b = req.body;
        const spResObj = await AdminServices.getProcessedSettlementsV1(b.userid, b.fromDate, b.toDate);
        if (spResObj.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
            response.response = spResObj;
        }
        return res.status(200).json(response);
    } catch (error) { requestLogger.logError(CONTROLLER_NAME, 'getProcessedSettlements', userId, ipAddress, error); response.responseMessage = error.message; return res.status(200).json(response); }
});

// =============================================================================
// Converted from C# — login, getBillingData, getTemplateInsights
// =============================================================================

/**
 * POST /login
 * Admin login with OTP flow
 * Body: { mobile, password, step, otp, latitude, longitude }
 * step "1" = send OTP, step "2" = verify OTP
 */
router.post('/login', async (req, res) => {
    let response = { responseCode: '02', responseMessage: 'Failed', response: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'adminLogin', userId, ipAddress, req.body);

        // Auth check — matches C# authorization guard
        const authHeader = req.headers['authorization'] || '';
        const authObj = await AdminServices.authorization(authHeader, ipAddress);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'UnAuthorized';
            return res.status(200).json(response);
        }

        const b = req.body;
        const clientId = req.headers['client-id'] || '';

        // Generate OTP for step 1
        let otp = b.otp || '';
        if (b.step === '1') {
            otp = String(Math.floor(100000 + Math.random() * 900000));
        }

        const adminLoginObj = await AdminServices.adminLogin(
            b.mobile, b.password, b.step, ipAddress, otp, b.latitude || '', b.longitude || ''
        );

        if (adminLoginObj.length > 0) {
            const adminLoginObj1 = adminLoginObj[0];
            if (adminLoginObj1.Id === 'Y') {
                // Send OTP on step 1
                if (b.step === '1') {
                    if (clientId === 'isancharr') {
                        // Alternate SMS provider for isancharr client — use postMethod to match C# PostMethod(url, '', '')
                        const requestUrl = `https://msg.ociotechnology.com/app/smsapi/index.php?key=367C1A854F2F7C&campaign=0&routeid=61&type=text&contacts=${b.mobile}&senderid=ZPMETA&msg=Your one-time code for login is ${otp}. Team Support ZEPMETA&template_id=1707172553669379779`;
                        try {
                            await postMethod(requestUrl, '', '');
                        } catch (smsErr) {
                            requestLogger.logError(CONTROLLER_NAME, 'adminLogin-sms-alt', userId, ipAddress, smsErr);
                        }
                    } else {
                        // Airtel SMS provider
                        const vars = [otp, 'Password'];
                        const smsConfig = {
                            AIRTEL_BASIC_AUTH: process.env.AIRTEL_BASIC_AUTH || '',
                            AIRTEL_CUSTOMER_ID: process.env.AIRTEL_CUSTOMER_ID || '',
                            AIRTEL_ENTITY_ID: process.env.AIRTEL_ENTITY_ID || '',
                            AIRTEL_MESSAGE_TYPE: process.env.AIRTEL_MESSAGE_TYPE || '',
                            AIRTEL_SMS_URL: process.env.AIRTEL_SMS_URL || '',
                            AIRTEL_SOURCE_ADDRESS: process.env.AIRTEL_SOURCE_ADDRESS || ''
                        };
                        try {
                            await sendSMSAirtel(b.mobile, '1107165702209392825', smsConfig, vars);
                        } catch (smsErr) {
                            requestLogger.logError(CONTROLLER_NAME, 'adminLogin-sms-airtel', userId, ipAddress, smsErr);
                        }
                    }
                }
                response.responseCode = '00';
                response.responseMessage = adminLoginObj1.Message;
                response.response = adminLoginObj1;
            } else {
                response.responseCode = '01';
                response.responseMessage = adminLoginObj1.Message;
            }
        }
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'adminLogin', userId, ipAddress, error);
        response.responseMessage = error.message;
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getBillingData
 * Fetches WhatsApp billing analytics: conversation costs from Facebook Graph API + message status logs from DB
 * Body: { userid, interval }
 */
router.post('/v1.0/getBillingData', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getBillingDataV1', userId, ipAddress, req.body);

        // Auth check — matches C# authorization guard
        const authHeader = req.headers['authorization'] || '';
        const authObj = await AdminServices.authorization(authHeader, ipAddress);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'UnAuthorized';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await WhatsappServices.getWhatsappCredentials(b.userid, '');

        if (spResObj.length > 0) {
            const spResObj1 = spResObj[0];

            if (spResObj1.Id === 'Y') {
                const sendGridToken = spResObj1.token;
                const unixTimestamp = Math.floor(Date.now() / 1000);

                // Facebook Graph API — conversation analytics
                const analyticsUrl = `https://graph.facebook.com/v18.0/${spResObj1.business_acc_id}/conversation_analytics?metric=conversation_cost_by_category&start=1709534103&end=${unixTimestamp}&access_token=${sendGridToken}&granularity=DAILY`;

                let analyticsData = null;
                try {
                    const analyticsRes = await axios.get(analyticsUrl);
                    analyticsData = analyticsRes.data;
                } catch (apiErr) {
                    requestLogger.logError(CONTROLLER_NAME, 'getBillingDataV1-analytics-api', userId, ipAddress, apiErr);
                }

                let cost = 0;
                let dataPoints = [];
                if (analyticsData && analyticsData.data && analyticsData.data.length > 0 && analyticsData.data[0].data_points && analyticsData.data[0].data_points.length > 0) {
                    dataPoints = analyticsData.data[0].data_points.map(e => ({
                        end: new Date(e.end * 1000).toISOString(),
                        start: new Date(e.start * 1000).toISOString(),
                        conversation: e.conversation,
                        cost: cost
                    }));

                    for (const d of analyticsData.data[0].data_points) {
                        cost += (d.cost || 0);
                    }
                }

                // DB — message status logs
                const spInsertObj = await WhatsappServices.getWhatsappMessagesStatusLogs(b.userid, b.interval || '');

                if (spInsertObj.length > 0) {
                    const whatsappLogs = spInsertObj;

                    let totalSent = 0, totalDelivered = 0, totalRead = 0, totalReplied = 0, totalFailed = 0;
                    let sentOnNetwork = 0, interested = 0, failed = 0, totalMessagesShoot = 0;
                    let totalAmountSpent = 0;
                    const costPerDelivered = 0.84;

                    for (const datapoint of whatsappLogs) {
                        const st = String(datapoint.status || '').toLowerCase().trim();
                        if (st === 'responded') {
                            sentOnNetwork += 1; totalSent += 1; totalDelivered += 1; totalRead += 1; totalReplied += 1; interested += 1; totalAmountSpent += 0.84;
                        } else if (st === 'read') {
                            sentOnNetwork += 1; totalSent += 1; totalDelivered += 1; totalRead += 1; totalAmountSpent += 0.84;
                        } else if (st === 'delivered') {
                            sentOnNetwork += 1; totalSent += 1; totalDelivered += 1; totalAmountSpent += 0.84;
                        } else if (st === 'sent') {
                            sentOnNetwork += 1; totalSent += 1; totalAmountSpent += 0.84;
                        } else if (st === 'failed') {
                            failed += 1; totalFailed += 1; totalAmountSpent += 0.84;
                        }
                    }
                    totalMessagesShoot = sentOnNetwork + failed;

                    let successRate = 0;
                    if (totalMessagesShoot > 0) {
                        const rawSuccess = ((totalMessagesShoot - failed) / totalMessagesShoot) * 100;
                        const clampedSuccess = Math.max(0, Math.min(100, rawSuccess));
                        successRate = Number.isFinite(clampedSuccess) ? clampedSuccess : 0;
                    }
                    const successRateString = String(successRate) + '%';

                    // Group by campaign_id (fallback to template_name for non-campaign / free-form sends)
                    const templateGroups = {};
                    for (const log of whatsappLogs) {
                        const rawCampId = (log.campaign_id !== undefined && log.campaign_id !== null && String(log.campaign_id).trim() !== '')
                            ? (Number.isInteger(Number(log.campaign_id)) && Number(log.campaign_id) > 0 ? Number(log.campaign_id) : String(log.campaign_id).trim())
                            : null;
                        const tplName = log.template_name || '';
                        const groupKey = rawCampId !== null ? `camp_${rawCampId}` : `tpl_${tplName || 'unknown'}`;

                        if (!templateGroups[groupKey]) {
                            templateGroups[groupKey] = {
                                id: log.id,
                                category: log.category,
                                campaignId: rawCampId,
                                campaignName: log.campaign_name || tplName,
                                templateName: tplName,
                                template_name: tplName,
                                logs: []
                            };
                        } else {
                            if (!templateGroups[groupKey].campaignName || templateGroups[groupKey].campaignName === tplName) {
                                if (log.campaign_name) {
                                    templateGroups[groupKey].campaignName = log.campaign_name;
                                }
                            }
                        }
                        templateGroups[groupKey].logs.push({ id: log.id, contact: log.contact, indate: log.indate, status: log.status });
                    }

                    const campaignWise = [];
                    for (const template of Object.values(templateGroups)) {
                        let ts = 0, td = 0, tr = 0, trp = 0, son = 0, int1 = 0, f = 0, tms = 0;
                        let tas = 0;

                        for (const dp of template.logs) {
                            const st = String(dp.status || '').toLowerCase().trim();
                            if (st === 'responded') {
                                son += 1; ts += 1; td += 1; tr += 1; trp += 1; int1 += 1; tas += 0.84;
                            } else if (st === 'read') {
                                son += 1; ts += 1; td += 1; tr += 1; tas += 0.84;
                            } else if (st === 'delivered') {
                                son += 1; ts += 1; td += 1; tas += 0.84;
                            } else if (st === 'sent') {
                                son += 1; ts += 1; tas += 0.84;
                            } else if (st === 'failed') {
                                f += 1; tas += 0.84;
                            }
                        }
                        tms = son + f;

                        let sr = 0;
                        if (tms > 0) {
                            const rawSr = ((tms - f) / tms) * 100;
                            const clampedSr = Math.max(0, Math.min(100, rawSr));
                            sr = Number.isFinite(clampedSr) ? clampedSr : 0;
                        }

                        let cpm = 0;
                        if (tms > 0) {
                            const rawCpm = totalAmountSpent / tms;
                            cpm = Number.isFinite(rawCpm) ? rawCpm : 0;
                        }

                        campaignWise.push({
                            id: template.id,
                            campaignId: template.campaignId !== undefined ? template.campaignId : null,
                            campaignName: template.campaignName || template.templateName || '',
                            templateName: template.templateName || '',
                            failed: String(f),
                            interested: String(int1),
                            sentOnNetwork: String(son),
                            successRate: String(sr) + '%',
                            totalAmoutSpent: String(tas),
                            totalDelivered: String(td),
                            totalFailed: String(f),
                            totalMessagesShoot: String(tms),
                            totalRead: String(tr),
                            totalReplied: String(trp),
                            totalSent: String(ts),
                            costPerMessage: String(cpm)
                        });
                    }

                    let averageCost = 0;
                    if (totalMessagesShoot > 0) {
                        const rawAvg = cost / totalMessagesShoot;
                        averageCost = Number.isFinite(rawAvg) ? rawAvg : 0;
                    }

                    const insights = {
                        totalCost: String(cost),
                        totalMessages: String(totalMessagesShoot),
                        activeCampaigns: String(Object.keys(templateGroups).length),
                        averageCost: String(averageCost),
                        successRate: successRateString,
                        campaignWise: campaignWise,
                        dayWise: dataPoints
                    };

                    response.responseCode = '00';
                    response.responseMessage = 'Billing Data Fetched Successfully';
                    response.data = insights;
                }
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getBillingDataV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /v1.0/getTemplateInsights
 * Fetches per-template analytics from Facebook Graph API (cost, sent, delivered, read, clicked)
 * Body: { userid, templateId }
 */
router.post('/v1.0/getTemplateInsights', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed' };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getTemplateInsightsV1', userId, ipAddress, req.body);

        // Auth check — matches C# authorization guard
        const authHeader = req.headers['authorization'] || '';
        const authObj = await AdminServices.authorization(authHeader, ipAddress);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'UnAuthorized';
            return res.status(200).json(response);
        }

        const b = req.body;
        const spResObj = await WhatsappServices.getWhatsappCredentials(b.userid, '');

        if (spResObj.length > 0) {
            const spResObj1 = spResObj[0];

            if (spResObj1.Id === 'Y') {
                const sendGridToken = spResObj1.token;

                // Step 1: Get all message templates — use access_token query param to match C# whatsappTemplates() pattern
                const templatesUrl = `https://graph.facebook.com/v17.0/${spResObj1.business_acc_id}/message_templates?access_token=${sendGridToken}`;
                let templatesResponse = null;
                try {
                    const templatesRes = await axios.get(templatesUrl);
                    templatesResponse = templatesRes.data;
                } catch (apiErr) {
                    requestLogger.logError(CONTROLLER_NAME, 'getTemplateInsightsV1-templates-api', userId, ipAddress, apiErr);
                }

                if (templatesResponse && templatesResponse.data && templatesResponse.data.length > 0) {
                    let templateId = '';
                    for (const temp of templatesResponse.data) {
                        if (temp.name === b.templateId) {
                            templateId = temp.id;
                        }
                    }

                    // Step 2: Get template analytics for the past month
                    const now = Math.floor(Date.now() / 1000);
                    const oneMonthAgo = Math.floor((Date.now() - 30 * 24 * 60 * 60 * 1000) / 1000);

                    const analyticsUrl = `https://graph.facebook.com/v20.0/${spResObj1.business_acc_id}/template_analytics?start=${oneMonthAgo}&end=${now}&granularity=daily&metric_types=cost,clicked,delivered,read,sent&template_ids=[${templateId}]&access_token=${sendGridToken}`;

                    requestLogger.logRequest(CONTROLLER_NAME, 'getTemplateInsightsV1-analytics', userId, ipAddress, { url: analyticsUrl });

                    let analyticsData = null;
                    try {
                        const analyticsRes = await axios.get(analyticsUrl);
                        analyticsData = analyticsRes.data;
                    } catch (apiErr) {
                        requestLogger.logError(CONTROLLER_NAME, 'getTemplateInsightsV1-analytics-api', userId, ipAddress, apiErr);
                    }

                    requestLogger.logRequest(CONTROLLER_NAME, 'getTemplateInsightsV1-analytics-response', userId, ipAddress, analyticsData);

                    let dataPoints = [];
                    if (analyticsData && analyticsData.data && analyticsData.data.length > 0 && analyticsData.data[0].data_points && analyticsData.data[0].data_points.length > 0) {
                        let cost = 0;
                        dataPoints = analyticsData.data[0].data_points.map(e => ({
                            end: new Date(e.end * 1000).toISOString(),
                            start: new Date(e.start * 1000).toISOString(),
                            read: e.read,
                            cost: cost,
                            sent: e.sent,
                            delivered: e.delivered,
                            template_id: e.template_id
                        }));
                    }

                    response.responseCode = '00';
                    response.responseMessage = 'Insights Fetched Successfully';
                    response.data = dataPoints;
                }
            }
        }

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getTemplateInsightsV1', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;
