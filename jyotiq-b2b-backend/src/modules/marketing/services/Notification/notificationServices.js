/**
 * NotificationServices - Node.js conversion of NotificationServices.cs
 * Contains notification business logic for providers, templates, triggers, and logs.
 */

const db = require('../../config/db');

const NotificationServices = {
    /**
     * Get payment gateway charges
     * @param {Object} req - Request object with userid
     * @returns {Promise<Array>} Payment gateway charges
     */
    async getPaymentGatewayCharges(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_pg_charges(?)',
            [req.userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all notification providers
     * @param {Object} req - Request object with userid and type
     * @returns {Promise<Array>} Notification providers
     */
    async getAllNotificationProviders(req) {
        const [rows] = await db.query(
            'CALL sp_r_notification_providers(?, ?)',
            [req.userid, req.type]
        );
        return rows[0] || [];
    },

    /**
     * Save notification providers
     * @param {Object} req - Request object with provider details
     * @returns {Promise<Array>} Save response
     */
    async saveNotificationProviders(req) {
        const [rows] = await db.query(
            'CALL sp_r_save_notification_providers(?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [req.provider_id, req.provider_name, req.api_key, req.auth_username,
            req.auth_password, req.auth_token, req.provider_requrl, req.status, req.channel]
        );
        return rows[0] || [];
    },

    /**
     * Get all notification templates
     * @param {Object} req - Request object with userid and type
     * @returns {Promise<Array>} Notification templates
     */
    async getAllNotificationTemplates(req) {
        const [rows] = await db.query(
            'CALL sp_r_notification_templates(?, ?)',
            [req.userid, req.type]
        );
        return rows[0] || [];
    },

    /**
     * Get all notification logs
     * @param {Object} req - Request object with userid and type
     * @returns {Promise<Array>} Notification logs
     */
    async getAllNotificationLogs(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_notification_logs(?, ?)',
            [req.userid, req.type]
        );
        return rows[0] || [];
    },

    /**
     * Add notification template
     * @param {Object} req - Request object with template details
     * @returns {Promise<Array>} Add template response
     */
    async addNotificationTemplate(req) {
        const [rows] = await db.query(
            'CALL sp_r_add_notification_template(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [req.template_id, req.telemarketer, req.template_name, req.template_type,
            req.header, req.category, req.ttype, req.consent_type, req.template_message, req.adminId]
        );
        return rows[0] || [];
    },

    /**
     * Edit notification template
     * @param {Object} req - Request object with template details
     * @returns {Promise<Array>} Edit template response
     */
    async editNotificationTemplate(req) {
        const [rows] = await db.query(
            'CALL sp_r_edit_notification_template(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [req.pk_template_id, req.template_id, req.telemarketer, req.template_name,
            req.template_type, req.header, req.category, req.ttype, req.consent_type,
            req.template_message, req.adminId, req.template_status]
        );
        return rows[0] || [];
    },

    /**
     * Get all notification channels
     * @param {Object} req - Request object with userid
     * @returns {Promise<Array>} Notification channels
     */
    async getAllNotificationChannels(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_all_notification_channels(?)',
            [req.userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all notification triggers
     * @param {Object} req - Request object with userid
     * @returns {Promise<Array>} Notification triggers
     */
    async getAllNotificationTriggers(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_all_notification_triggers(?)',
            [req.userid]
        );
        return rows[0] || [];
    },

    /**
     * Add notification trigger
     * @param {Object} req - Request object with trigger details
     * @returns {Promise<Array>} Add trigger response
     */
    async addNotificationTrigger(req) {
        const [rows] = await db.query(
            'CALL sp_r_add_notification_trigger(?, ?, ?, ?)',
            [req.userid, req.trigger_name, req.channels, req.templates]
        );
        return rows[0] || [];
    },

    /**
     * Edit notification trigger
     * @param {Object} req - Request object with trigger details
     * @returns {Promise<Array>} Edit trigger response
     */
    async editNotificationTrigger(req) {
        const [rows] = await db.query(
            'CALL sp_r_edit_notification_trigger(?, ?, ?, ?, ?, ?)',
            [req.userid, req.triggerId, req.trigger_name, req.channels, req.templates, req.status]
        );
        return rows[0] || [];
    },

    /**
     * Get notification templates by trigger name
     * @param {Object} req - Request object with triggerName
     * @returns {Promise<Array>} Templates by trigger
     */
    async getNotificationTemplatesByTriggerName(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_templates_by_trigger(?)',
            [req.triggerName]
        );
        return rows[0] || [];
    },

    /**
     * Execute trigger - gets templates and logs notification
     * @param {Object} req - Request with triggerName, mobile, and vars
     * @returns {Promise<Array>} Templates
     */
    async executeTrigger(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_templates_by_trigger(?)',
            [req.triggerName]
        );
        const templates = rows[0] || [];

        // Note: SMS sending logic would need external integration
        // This just returns the templates like the C# version
        return templates;
    },

    /**
     * Execute template - gets template by ID and logs notification
     * @param {Object} req - Request with templateId, mobile, and vars
     * @returns {Promise<Array>} Template
     */
    async executeTemplate(req) {
        const [rows] = await db.query(
            'CALL sp_r_get_template_by_id(?)',
            [req.templateId]
        );
        const templates = rows[0] || [];

        // Note: SMS sending logic would need external integration
        return templates;
    },

    /**
     * Insert notification log
     * @param {string} providerId - Provider ID
     * @param {string} mobile - Mobile number
     * @param {string} text - Message text
     * @param {string} apiRes - API response
     * @param {string} type - Notification type
     * @returns {Promise<Array>} Insert response
     */
    async insertNotificationLog(providerId, mobile, text, apiRes, type) {
        const [rows] = await db.query(
            'CALL sp_r_insert_notification_log(?, ?, ?, ?, ?)',
            [providerId, mobile, text, apiRes, type]
        );
        return rows[0] || [];
    }
};

module.exports = NotificationServices;
