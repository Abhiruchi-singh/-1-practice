const db = require('../../config/db');

const CatalogOrderServices = {

    async authorization(authHeader, ip) {
        try {
            const base64Credentials = authHeader.replace('Basic ', '').trim();
            const decodedCredentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
            const [username, password] = decodedCredentials.split(':');
            const [rows] = await db.query('CALL sp_api_client_authenticate(?, ?, ?)', [username, password, ip]);
            return rows[0] || [];
        } catch (error) {
            console.error(`[${new Date().toISOString()}] authorization error - IP: ${ip}`, error.message);
            return [{ Id: '401|UnAuthorized|' }];
        }
    },

    // only this function changes
    async createOrder(userid, contact_number, provider_id, order_type,
        scheduled_date, scheduled_start, scheduled_end,
        subtotal, discount_amount, total_amount,
        notes, metadata, items) {
        const [rows] = await db.query(
            'CALL sp_catalog_create_order(?,?,?,?,?,?,?,?,?,?,?,?,?)',
            [
                userid,
                contact_number,       // ✅ mobile number — SP resolves pk_contact_id internally
                provider_id,
                order_type,
                scheduled_date || null,
                scheduled_start || null,
                scheduled_end || null,
                subtotal,
                discount_amount || 0,
                total_amount,
                notes || null,
                JSON.stringify(metadata || {}),
                JSON.stringify(items)
            ]
        );
        return rows[0] || [];
    },

    async getWhatsappCredentials(userid, secret) {
        const [rows] = await db.query('CALL sp_anlook_get_whatsapp_credetials(?, ?)', [userid, secret]);
        return rows[0] || [];
    },


    async getOrders(userid, order_type, status, contact_id, from_date, to_date) {
        const [rows] = await db.query(
            'CALL sp_catalog_get_orders(?,?,?,?,?,?)',
            [userid, order_type || null, status || null,
                contact_id || null, from_date || null, to_date || null]
        );
        return rows[0] || [];
    },

    async getOrderDetail(userid, order_id) {
        const [rows] = await db.query(
            'CALL sp_catalog_get_order_detail(?,?)',
            [userid, order_id]
        );
        // SP returns 2 result sets: [0] = order header, [1] = order items
        return { order: rows[0] || [], items: rows[1] || [] };
    },

    async updateOrderStatus(userid, order_id, status, cancellation_reason) {
        const [rows] = await db.query(
            'CALL sp_catalog_update_order_status(?,?,?,?)',
            [userid, order_id, status, cancellation_reason || null]
        );
        return rows[0] || [];
    },

    async getProviderSlots(userid, provider_id, date) {
        const [rows] = await db.query(
            'CALL sp_catalog_get_provider_slots(?,?,?)',
            [userid, provider_id, date]
        );
        return rows[0] || [];
    },

    async initiatePayment(userid, order_id, payment_gateway,
        gateway_order_id, amount, currency, payment_method) {
        const [rows] = await db.query(
            'CALL sp_catalog_initiate_payment(?,?,?,?,?,?,?)',
            [userid, order_id, payment_gateway,
                gateway_order_id, amount, currency || 'INR', payment_method || null]
        );
        return rows[0] || [];
    },

    async verifyPayment(userid, gateway_order_id, gateway_payment_id, status) {
        const [rows] = await db.query(
            'CALL sp_catalog_verify_payment(?,?,?,?)',
            [userid, gateway_order_id, gateway_payment_id, status]
        );
        return rows[0] || [];
    },

    async markWhatsappNotified(userid, order_id) {
        const [rows] = await db.query(
            'CALL sp_catalog_mark_whatsapp_notified(?,?)',
            [userid, order_id]
        );
        return rows[0] || [];
    },
    async createPaymentRecord(order_id, fk_contact_id, payment_gateway, gateway_order_id, amount, currency) {
        const [rows] = await db.query(
            'CALL sp_catalog_create_payment(?,?,?,?,?,?)',
            [order_id, fk_contact_id, payment_gateway, gateway_order_id, amount, currency]
        );
        return rows[0] || [];
    },

    async updatePaymentRecord(gateway_order_id, gateway_payment_id, status, payment_method) {
        const [rows] = await db.query(
            'CALL sp_catalog_update_payment(?,?,?,?)',
            [gateway_order_id, gateway_payment_id, status, payment_method]
        );
        return rows[0] || [];
    },
    // ✅ no userid param
    async getOrderByGatewayOrderId(gateway_order_id) {
        const [rows] = await db.query(
            'CALL sp_catalog_get_order_by_gateway_order_id(?)',
            [gateway_order_id]
        );
        return rows[0] || [];
    },

};

module.exports = CatalogOrderServices;
