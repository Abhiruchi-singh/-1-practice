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
  * Add contact to audience group
  * @param {string} userid - User ID
  * @param {string} name - Group name
  * @param {string} members - Group members
  * @returns {Promise<Array>} Create response
  */
    async addContactToAudienceGroup(userid, groupId, contactId) {
        const [rows] = await db.query(
            'CALL sp_contact_add_audience_to_group_v1(?, ?, ?)',
            [userid, groupId, contactId]
        );
        return rows[0] || [];
    },

    /**
* Add contact to audience group
* @param {string} userid - User ID
* @param {string} name - Group name
* @param {string} members - Group members
* @returns {Promise<Array>} Create response
*/
    async removeContactFromAudienceGroup(groupId, contactId) {
        const [rows] = await db.query(
            'CALL sp_contact_remove_audience_from_group_v1(?, ?)',
            [groupId, contactId]
        );
        return rows[0] || [];
    },

    async getAudienceGroupContacts(clientId, groupId, pageIndex, recordPerPage) {
        const [rows] = await db.query(
            'CALL sp_contact_get_audience_group_contacts_v1(?, ?, ?, ?)',
            [clientId, groupId, pageIndex, recordPerPage]
        );
        return {
            data: rows[0],
            metadata: {
                pagination: rows[1]?.[0]
            }
        };
    },

    async getAudienceGroups(clientId, pageIndex, recordPerPage, status) {
        const [rows] = await db.query(
            'CALL sp_contact_get_audience_groups_v1(?, ?, ?, ?)',
            [clientId, pageIndex, recordPerPage, status || null]
        );

        return {
            data: rows[0],
            metadata: {
                pagination: rows[1]?.[0]
            }
        };
    },

    async createAudienceGroup(userid,groupName,description) {
        const [rows] = await db.query(
            'CALL sp_contact_create_audience_group_v1(?, ?, ?)',
            [
               userid,groupName,description
            ]
        );
        return rows[0] || [];
    },

    async updateAudienceGroup(req, clientId) {
        const [rows] = await db.query(
            'CALL sp_contact_update_audience_group_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                req.userid,
                req.groupId,
                req.groupName || null,
                req.description || null,
                req.groupType || null,
                req.targetChannels || null,
                req.whatsappGroupId || null,
                req.broadcastLabel || null,
                req.filterCriteria ? JSON.stringify(req.filterCriteria) : null,
                req.tags ? JSON.stringify(req.tags) : null,
                req.color || null,
                req.icon || null,
                req.isArchived != null ? req.isArchived : null,
                req.isDefault != null ? req.isDefault : null,
                req.visibility || null,
                req.status || null
            ]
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
