/**
 * DoordashServices - Node.js conversion of DoordashServices.cs
 * Contains Doordash integration business logic for order delivery.
 */

const db = require('../../config/db');

const DoordashServices = {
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
     * Get business info
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Business info
     */
    async getBusinessInfo(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_business_info(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get order details for Doordash
     * @param {string} orderid - Order ID
     * @returns {Promise<Array>} Order details
     */
    async getOrderDetails(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_doordash_get_order_details(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Update delivery status
     * @param {string} partner - Delivery partner
     * @param {string} partner_id - Partner ID
     * @param {string} status - New status
     * @returns {Promise<Array>} Update response
     */
    async updateDeliveryStatus(partner, partner_id, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_delivery_partner_status_update(?, ?, ?)',
            [partner, partner_id, status]
        );
        return rows[0] || [];
    },

    /**
     * Update order status
     * @param {string} userid - User ID
     * @param {string} orderid - Order ID
     * @param {string} status - New status
     * @param {string} remark - Remark
     * @returns {Promise<Array>} Update response
     */
    async updateOrderStatus(userid, orderid, status, remark) {
        const [rows] = await db.query(
            'CALL sp_anlook_change_catalog_order_status_v1(?, ?, ?, ?)',
            [userid, orderid, status, remark]
        );
        return rows[0] || [];
    }
};

module.exports = DoordashServices;
