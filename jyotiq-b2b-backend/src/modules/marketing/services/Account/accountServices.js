/**
 * AccountServices - Node.js conversion of AccountServices.cs
 * Contains account-related business logic services for subscriptions, 
 * WhatsApp credentials, entitlements, and pricing plans.
 */

const db = require('../../config/db');

const AccountServices = {
    /**
     * Authorize API client using Basic Auth header
     * @param {string} authHeader - Basic auth header (e.g., "Basic base64string")
     * @param {string} ip - Client IP address
     * @returns {Promise<Array>} Authentication response
     */
    async authorization(authHeader, ip) {
        try {
            // Decode Basic Authentication header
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
     * Check subscription status for a user
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Subscription details
     */
    async checkSubscription(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_check_subscription(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Update WhatsApp credentials for tech provider
     * @param {string} userid - User ID
     * @param {string} appId - Application ID
     * @param {string} businessId - Business account ID
     * @param {string} token - Access token
     * @param {string} phoneNoId - Phone number ID
     * @param {string} code - Verification code
     * @param {string} step - Current step in process
     * @returns {Promise<Array>} Update response
     */
    async updateWhatsappCredentials(userid, appId, businessId, token, phoneNoId, code, step) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_wa_credentials_techprovider(?, ?, ?, ?, ?, ?, ?)',
            [userid, appId, businessId, token, phoneNoId, code, step]
        );
        return rows[0] || [];
    },

    /**
     * Get WhatsApp credentials for a user
     * @param {string} userid - User ID
     * @param {string} secret - Secret key
     * @returns {Promise<Array>} WhatsApp credentials
     */
    async getWhatsappCredentials(userid, secret) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_whatsapp_credetials(?, ?)',
            [userid, secret]
        );
        return rows[0] || [];
    },

    /**
     * Get subscription details for a user
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Subscription details
     */
    async getSubscriptionDetails(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_subscription_details(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get entitlement details for a user and module
     * @param {string} userid - User ID
     * @param {string} moduleId - Module ID
     * @returns {Promise<Array>} Entitlement details
     */
    async getEntitlementDetails(userid, moduleId) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_user_entitlement(?, ?)',
            [userid, moduleId]
        );
        return rows[0] || [];
    },

    /**
     * Get all modules for a user
     * @param {string} userid - User ID
     * @returns {Promise<Array>} All modules
     */
    async getAllModules(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_all_modules(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all services for a user
     * @param {string} userid - User ID
     * @returns {Promise<Array>} All services
     */
    async getAllServices(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_all_services(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Buy a subscription plan
     * @param {string} userid - User ID
     * @param {string} planid - Plan ID to purchase
     * @returns {Promise<Array>} Purchase response
     */
    async buySubscriptionPlan(userid, planid) {
        const [rows] = await db.query(
            'CALL sp_anlook_buy_subscription_plan(?, ?)',
            [userid, planid]
        );
        return rows[0] || [];
    },

    /**
     * Buy add-on modules
     * @param {string} userid - User ID
     * @param {string} addOns - Add-ons to purchase
     * @returns {Promise<Array>} Purchase response
     */
    async buyAddOns(userid, addOns) {
        const [rows] = await db.query(
            'CALL sp_anlook_buy_add_on_module(?, ?)',
            [userid, addOns]
        );
        return rows[0] || [];
    },

    /**
     * Upgrade subscription plan
     * @param {string} userid - User ID
     * @param {string} planid - New plan ID
     * @returns {Promise<Array>} Upgrade response
     */
    async upgradeSubscriptionPlan(userid, planid) {
        const [rows] = await db.query(
            'CALL sp_anlook_upgrade_subscription_plan(?, ?)',
            [userid, planid]
        );
        return rows[0] || [];
    },

    /**
     * Start trial plan for a user
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Trial start response
     */
    async startTrialPlan(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_start_trial_plan(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Cancel subscription plan
     * @param {string} userid - User ID
     * @param {string} reason - Cancellation reason
     * @returns {Promise<Array>} Cancellation response
     */
    async cancelSubscriptionPlan(userid, reason) {
        const [rows] = await db.query(
            'CALL sp_anlook_cancel_subscription_plan(?, ?)',
            [userid, reason]
        );
        return rows[0] || [];
    },

    /**
     * Generate pay-in link for payment
     * @param {string} userid - User ID
     * @param {string} refId - Reference ID
     * @param {string} amount - Payment amount
     * @param {string} purpose - Payment purpose
     * @returns {Promise<Array>} Payment link response
     */
    async generatePayinLink(userid, refId, amount, purpose) {
        const [rows] = await db.query(
            'CALL sp_anlook_generate_payment_link_v1(?, ?, ?, ?)',
            [userid, refId, amount, purpose]
        );
        return rows[0] || [];
    },

    /**
     * Get pricing plan features
     * @param {string} userid - User ID
     * @param {string} planId - Plan ID
     * @returns {Promise<Array>} Plan features
     */
    async getPricingPlansFeatures(userid, planId) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_plan_features(?, ?)',
            [userid, planId]
        );
        return rows[0] || [];
    },

    /**
     * Get available pricing plans
     * @param {string} userid - User ID
     * @param {string} countryCode - Country code
     * @returns {Promise<Array>} Available plans
     */
    async getPricingPlans(userid, countryCode) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_plans(?, ?)',
            [userid, countryCode]
        );
        return rows[0] || [];
    },

    /**
     * Get a la carte service items
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Add-on services
     */
    async getAlaCarteServicesItems(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_add_on_services(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all subscriptions for a user
     * @param {string} userid - User ID
     * @returns {Promise<Array>} All user subscriptions
     */
    async getAllUserSubscriptions(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_user_subscriptions(?)',
            [userid]
        );
        return rows[0] || [];
    }
};

module.exports = AccountServices;
