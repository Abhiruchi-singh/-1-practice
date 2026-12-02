/**
 * LeadManagementServices - Node.js conversion of LeadManagementServices.cs
 * Contains lead management business logic for campaigns, leads, and audiences.
 */

const db = require('../../config/db');

const LeadManagementServices = {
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
     * Get WhatsApp credentials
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
     * Get leads by campaign
     * @param {string} userid - User ID
     * @param {string} campaignId - Campaign ID
     * @param {string} status - Lead status
     * @returns {Promise<Array>} Campaign leads
     */
    async getLeadsByCampaign(userid, campaignId, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_campaign_leads(?, ?, ?)',
            [userid, campaignId, status]
        );
        return rows[0] || [];
    },

    /**
     * Create audience group
     * @param {string} userid - User ID
     * @param {string} name - Group name
     * @param {string} members - Group members
     * @returns {Promise<Array>} Create response
     */
    async createAudienceGroup(userid, name, members) {
        const [rows] = await db.query(
            'CALL sp_anlook_create_audience(?, ?, ?)',
            [userid, name, members]
        );
        return rows[0] || [];
    },

    /**
     * Get audience groups
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Audience groups
     */
    async getAudienceGroup(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_audience_groups(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Add campaign contact
     * @param {Object} req - Request object with contact details
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Add contact response
     */
    async addCampaignContact(req, clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_add_contacts_campaign(?, ?, ?, ?, ?, ?)',
            [req.userid, req.contactNumber, req.contactEmail, req.contactName, req.gender, JSON.stringify(req.tags)]
        );
        return rows[0] || [];
    },

    /**
     * Get campaign contacts
     * @param {string} clientId - Client ID
     * @returns {Promise<Array>} Campaign contacts
     */
    async getCampaignContacts(clientId) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_contacts_campaign(?)',
            [clientId]
        );
        return rows[0] || [];
    }
};

module.exports = LeadManagementServices;
