/**
 * AdminServices - Node.js conversion of AdminServices.cs
 * Contains admin-related business logic services for client management,
 * dashboard analytics, settlements, payouts, and WhatsApp configuration.
 */

const db = require('../../config/db');

const AdminServices = {
    /**
     * Authorize API client using Basic Auth header
     * @param {string} authHeader - Basic auth header
     * @param {string} ip - Client IP address
     * @returns {Promise<Array>} Authentication response
     */
    async authorization(authHeader, ip) {
        try {
            const base64Credentials = authHeader.replace('Basic ', '').trim();
            const decodedCredentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
            const [username, password] = decodedCredentials.split(':');

            const [rows] = await db.query(
                'CALL sp_api_client_authenticate(?, ?, ?)',
                [username, password, ip]
            );
            return rows[0] || [];
        } catch (error) {
            console.error(`[${new Date().toISOString()}] authorization error - IP: ${ip}`, error.message);
            return [{ Id: '401|UnAuthorized|' }];
        }
    },

    /**
     * Admin login
     * @param {string} mobile - Admin mobile number
     * @param {string} password - Admin password
     * @param {string} step - Login step
     * @param {string} ip - Client IP address
     * @param {string} otp - OTP if applicable
     * @param {string} latitude - Latitude
     * @param {string} longitude - Longitude
     * @returns {Promise<Array>} Login response
     */
    async adminLogin(mobile, password, step, ip, otp, latitude, longitude) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_login(?, ?, ?, ?, ?, ?, ?, ?)',
            [mobile, password, '', step, otp, ip, latitude, longitude]
        );
        return rows[0] || [];
    },

    /**
     * Log admin activity
     * @param {string} userid - Admin user ID
     * @param {string} activity - Activity description
     * @param {string} ip - Client IP address
     * @param {string} latitude - Latitude
     * @param {string} longitude - Longitude
     * @returns {Promise<Array>} Activity log response
     */
    async adminActivity(userid, activity, ip, latitude, longitude) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_user_activity(?, ?, ?, ?, ?)',
            [userid, activity, ip, latitude, longitude]
        );
        return rows[0] || [];
    },

    /**
     * Get all clients for admin
     * @param {string} userid - Admin user ID
     * @returns {Promise<Array>} List of all clients
     */
    async getAllClients(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_all_clients(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Change client details
     * @param {string} userid - Client user ID
     * @param {string} type - Type of change
     * @param {string} p1 - Parameter 1
     * @param {string} p2 - Parameter 2
     * @param {string} p3 - Parameter 3
     * @returns {Promise<Array>} Change response
     */
    async changeClientDetails(userid, type, p1, p2, p3) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_change_client_details(?, ?, ?, ?, ?)',
            [userid, type, p1, p2, p3]
        );
        return rows[0] || [];
    },

    /**
     * Configure WhatsApp credentials for a client
     * @param {string} userid - User ID
     * @param {string} appId - Application ID
     * @param {string} businessAccId - Business account ID
     * @param {string} token - Access token
     * @param {string} phoneNoId - Phone number ID
     * @returns {Promise<Array>} Configuration response
     */
    async configureWhatsappCredentials(userid, appId, businessAccId, token, phoneNoId) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_configure_wa_credentials(?, ?, ?, ?, ?)',
            [userid, appId, businessAccId, token, phoneNoId]
        );
        return rows[0] || [];
    },

    /**
     * Change catalog order status
     * @param {string} userid - User ID
     * @param {string} orderid - Order ID
     * @param {string} status - New status
     * @returns {Promise<Array>} Status change response
     */
    async changeOrderStatus(userid, orderid, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_change_catalog_order_status(?, ?, ?)',
            [userid, orderid, status]
        );
        return rows[0] || [];
    },

    /**
     * Get all clients' catalogue orders
     * @param {string} userid - Admin user ID
     * @param {string} status - Order status filter
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Catalogue orders
     */
    async getAllClientsCatalogueOrders(userid, status, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_catalog_order(?, ?, ?, ?)',
            [userid, status, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get all payouts for admin
     * @param {string} userid - Admin user ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Payout report
     */
    async getAllPayoutsAdmin(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_payout_report(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get payout analytics for admin
     * @param {string} userid - Admin user ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Payout analytics
     */
    async getAllPayoutsAnalyticsAdmin(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_payout_analytics(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get dashboard analytics for admin
     * @param {string} userid - Admin user ID
     * @param {string} interval - Time interval
     * @returns {Promise<Array>} Dashboard analytics
     */
    async getDashboardAnalyticsAdmin(userid, interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_dashboard_analytics(?, ?)',
            [userid, interval]
        );
        return rows[0] || [];
    },

    /**
     * Get all vendor accounts for admin
     * @param {Object} req - Request object with userid
     * @returns {Promise<Array>} Vendor accounts
     */
    async getAllVendorAccountsAdmin(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_all_vendor_accounts(?)',
            [req.userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all vendor topups for admin
     * @param {Object} req - Request object with userid
     * @returns {Promise<Array>} Vendor topups
     */
    async getAllVendorTopupAdmin(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_all_vendor_topup_admin(?)',
            [req.userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all user commission chart info
     * @param {Object} req - Request object with userid and service
     * @returns {Promise<Array>} Commission chart data
     */
    async getAllUserCommission(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_commission_chart_info(?, ?)',
            [req.userid, req.service]
        );
        return rows[0] || [];
    },

    /**
     * Admin vendor topup
     * @param {Object} req - Request object with adminid, vendorid, amount
     * @returns {Promise<Array>} Topup response
     */
    async adminVendorTopup(req) {
        const [rows] = await db.query(
            'CALL sp_r_admin_vendor_topup(?, ?, ?)',
            [req.adminid, req.vendorid, req.amount]
        );
        return rows[0] || [];
    },

    /**
     * Get all WhatsApp logs for admin
     * @param {string} adminId - Admin ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} WhatsApp logs
     */
    async getAllWhatsappLogs(adminId, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_all_whatsapp_logs_admin(?, ?, ?)',
            [adminId, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get all transactions report for admin
     * @param {string} adminId - Admin ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @param {string} pageIndex - Page index
     * @param {string} recordPerPage - Records per page
     * @returns {Promise<Array>} Transactions report
     */
    async getAllTransactionsReport(adminId, fromDate, toDate, pageIndex, recordPerPage) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_transaction_report(?, ?, ?, ?, ?)',
            [adminId, fromDate, toDate, pageIndex, recordPerPage]
        );
        return rows[0] || [];
    },

    /**
     * Get user access for admin
     * @param {string} userid - User ID
     * @returns {Promise<Array>} User access info
     */
    async getUserAccessV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_access(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Update settlement configuration
     * @param {string} userid - User ID
     * @param {string} adminId - Admin ID
     * @param {string} settlementCycle - Settlement cycle
     * @param {string} settlementDay - Settlement day
     * @returns {Promise<Array>} Update response
     */
    async updateSettlementConfigurationV1(userid, adminId, settlementCycle, settlementDay) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_settlement_config_v1(?, ?, ?, ?)',
            [userid, adminId, settlementCycle, settlementDay]
        );
        return rows[0] || [];
    },

    /**
     * Get settlement report
     * @param {string} userid - User ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Settlement report
     */
    async getSettlementReportV1(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_settlement_report_v1(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Process settlement
     * @param {string} userid - User ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Process response
     */
    async processSettlementV1(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_process_settlement_v1(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get processed settlements
     * @param {string} userid - User ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Processed settlements
     */
    async getProcessedSettlementsV1(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_settlements_v1(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    }
};

module.exports = AdminServices;
