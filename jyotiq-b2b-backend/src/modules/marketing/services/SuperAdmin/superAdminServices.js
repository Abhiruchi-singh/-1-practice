/**
 * SuperAdminServices - Node.js conversion of SuperAdminServices.cs
 * Contains super admin business logic for client management, configuration, and credit management.
 */

const db = require('../../config/db');

const SuperAdminServices = {
    /**
     * Authorize super admin API request
     * @param {string} authHeader - Authorization header
     * @param {string} ip - Client IP address
     * @returns {Promise<Array>} Auth response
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
     * Get all clients by type
     * @param {string} type - Client type filter
     * @returns {Promise<Array>} Clients list
     */
    async getAllClientsByType(type) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_all_clients(?)',
            [type]
        );
        return rows[0] || [];
    },

    /**
     * Get client by ID V1
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Client details
     */
    async getClientByIdV1(clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_client_by_id_v1(?)',
            [clientId]
        );
        return rows[0] || [];
    },

    /**
     * Get new whitelisted audience V1
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Whitelisted audience
     */
    async getNewWhitelistedAudienceV1(clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_new_whitelisted_audience_v1(?)',
            [clientId]
        );
        return rows[0] || [];
    },

    /**
     * Update WhatsApp allowlisting status V1
     * @param {string} id - Record ID
     * @param {string} status - New status
     * @returns {Promise<Array>} Update response
     */
    async updateWhatsappAllowlistingStatusV1(id, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_whatsapp_whitelisting_status_v1(?, ?)',
            [id, status]
        );
        return rows[0] || [];
    },

    /**
     * Get configuration V1
     * @param {string} userid - User ID
     * @param {string} key - Configuration key
     * @returns {Promise<Array>} Configuration value
     */
    async getConfigurationV1(userid, key) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_configuration_v1(?, ?)',
            [userid, key]
        );
        return rows[0] || [];
    },

    /**
     * Update configuration V1
     * @param {string} userid - User ID
     * @param {string} key - Configuration key
     * @param {string} value - New value
     * @param {string} platform - Platform
     * @returns {Promise<Array>} Update response
     */
    async updateConfigurationV1(userid, key, value, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_update_configuration_v1(?, ?, ?, ?)',
            [userid, key, value, platform]
        );
        return rows[0] || [];
    },

    /**
     * Get all chat users V1
     * @param {string} type - User type filter
     * @returns {Promise<Array>} Chat users
     */
    async getAllChatUsersV1(type) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_all_chat_users_v1(?)',
            [type]
        );
        return rows[0] || [];
    },

    /**
     * Grant client access V1
     * @param {string} userid - User ID
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Grant access response
     */
    async grantClientAccessV1(userid, clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_grant_client_access_v1(?, ?)',
            [userid, clientId]
        );
        return rows[0] || [];
    },

    /**
     * Search clients V1
     * @param {string} pageIndex - Page index
     * @param {string} recordPerPage - Records per page
     * @param {string} searchText - Search text
     * @returns {Promise<Array>} Search results
     */
    async searchClientsV1(pageIndex, recordPerPage, searchText) {
        const [rows] = await db.query(
            'CALL sp_anlook_search_clients_v1(?, ?, ?)',
            [pageIndex, recordPerPage, searchText]
        );
        return rows[0] || [];
    },

    /**
     * Get super admin dashboard V1
     * @param {string} userid - User ID
     * @param {string} interval - Time interval
     * @returns {Promise<Array>} Dashboard data
     */
    async getSuperAdminDashboardV1(userid, interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_super_admin_dashboard_v1(?, ?)',
            [userid, interval]
        );
        return rows[0] || [];
    },

    /**
     * Top up client credit V1
     * @param {string} userid - User ID
     * @param {string} clientId - Client ID
     * @param {string} amount - Credit amount
     * @param {string} convRate - Conversion rate
     * @param {string} remark - Remark
     * @param {string} invoiceUrl - Invoice URL
     * @returns {Promise<Array>} Top up response
     */
    async topUpCreditV1(userid, clientId, amount, convRate, remark, invoiceUrl) {
        const [rows] = await db.query(
            'CALL sp_anlook_topup_credit_v1(?, ?, ?, ?, ?, ?)',
            [userid, clientId, amount, convRate, remark, invoiceUrl]
        );
        return rows[0] || [];
    },

    /**
     * Get client credit V1
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Client credit details
     */
    async getClientCreditV1(clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_client_credit_v1(?)',
            [clientId]
        );
        return rows[0] || [];
    },

    /**
     * Clear client notification logs V1
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Clear response
     */
    async clearNotificationLogsV1(clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_clear_notification_logs_v1(?)',
            [clientId]
        );
        return rows[0] || [];
    },

    // =========================================================================
    // Service methods for SuperAdminController endpoints
    // =========================================================================

    /**
     * Create a new client
     */
    async createClient(userid, clientName, clientNumber, userType, onboardingType, billingName, allowedIp, firstName, lastName, password) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_create_client(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, clientName, clientNumber, userType, onboardingType, billingName, allowedIp, firstName, lastName, password]
        );
        return rows[0] || [];
    },

    /**
     * Get client list for super admin
     */
    async getClientList(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_super_admin_get_user_list(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Edit client details
     */
    async editClientDetails(userid, clientId, firstName, lastName, emailId, mobileNumber, billingName, expiredOn, allowedIp) {
        const [rows] = await db.query(
            'CALL sp_anlook_super_admin_edit_user_details(?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, clientId, firstName, lastName, emailId, mobileNumber, billingName, expiredOn, allowedIp]
        );
        return rows[0] || [];
    },

    /**
     * Get client configurations
     */
    async getClientConfigurations(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_client_configurations(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Edit client configurations
     */
    async editClientConfigurations(userid, clientId, serverCharges, monthlyRecurringCharges, otherCharges, chatCount, liveChatCharges, accountType, receivedAmount, emailAlertLimit, minBalanceLimit, billedOn, gst, billingType, remarks, submissionPercentage) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_edit_client_configurations(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, clientId, serverCharges, monthlyRecurringCharges, otherCharges, chatCount, liveChatCharges, accountType, receivedAmount, emailAlertLimit, minBalanceLimit, billedOn, gst, billingType, remarks, submissionPercentage]
        );
        return rows[0] || [];
    },

    /**
     * Get whitelisted audience
     */
    async getWhiteListedAudience(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_whitelisted_audience_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Add whitelisted audience
     */
    async addWhiteListedAudience(userid, mobile, name) {
        const [rows] = await db.query(
            'CALL sp_anlook_add_whitelisted_audience_v1(?, ?, ?)',
            [userid, mobile, name]
        );
        return rows[0] || [];
    },

    /**
     * Remove whitelisted audience
     */
    async removeWhiteListedAudience(userid, audienceId) {
        const [rows] = await db.query(
            'CALL sp_anlook_remove_whitelisted_audience_v1(?, ?)',
            [userid, audienceId]
        );
        return rows[0] || [];
    },

    /**
     * Credit topup V1
     */
    async creditTopupV1(adminId, userid, amount, refId, remarks) {
        const [rows] = await db.query(
            'CALL sp_anlook_super_admin_credit_topup_v1(?, ?, ?, ?, ?)',
            [adminId, userid, amount, refId, remarks]
        );
        return rows[0] || [];
    },

    /**
     * Credit topup report V1
     */
    async creditTopupReportV1(adminId, userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_super_admin_credit_topup_report_v1(?, ?)',
            [adminId, userid]
        );
        return rows[0] || [];
    },

    /**
     * Get campaigns for super admin V1
     */
    async getCampaignsSuperAdminV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign_super_admin_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Activate/deactivate user V1
     */
    async userActivateDeactivateV1(userid, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_super_admin_change_user_status_v1(?, ?)',
            [userid, status]
        );
        return rows[0] || [];
    }
};

module.exports = SuperAdminServices;
