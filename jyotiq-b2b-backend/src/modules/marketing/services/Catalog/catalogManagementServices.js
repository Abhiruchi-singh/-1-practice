const db = require('../../config/db');

const CatalogManagementServices = {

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

    // ── PROVIDERS ──────────────────────────────────────────

    async addProvider(fk_client_id, provider_type, name, description, profile_image,
        experience_info, languages, specializations, location_info, slot_duration_mins) {
        const [rows] = await db.query('CALL sp_catalog_add_provider(?,?,?,?,?,?,?,?,?,?)', [
            fk_client_id, provider_type, name, description, profile_image,
            experience_info, JSON.stringify(languages), JSON.stringify(specializations),
            JSON.stringify(location_info), slot_duration_mins
        ]);
        return rows[0] || [];
    },

    async getProviders(fk_client_id, provider_type = null) {
        const [rows] = await db.query('CALL sp_catalog_get_providers(?, ?)', [fk_client_id, provider_type]);
        return rows[0] || [];
    },

    async deleteProvider(provider_id, fk_client_id) {
        const [rows] = await db.query('CALL sp_catalog_delete_provider(?, ?)', [provider_id, fk_client_id]);
        return rows[0] || [];
    },

    // ── ITEMS ──────────────────────────────────────────────

    async addItem(provider_id, fk_client_id, name, description, icon,
        category, base_price, is_session_based, metadata, sort_order) {
        const [rows] = await db.query('CALL sp_catalog_add_item(?,?,?,?,?,?,?,?,?,?)', [
            provider_id, fk_client_id, name, description, icon,
            category, base_price, is_session_based, JSON.stringify(metadata), sort_order
        ]);
        return rows[0] || [];
    },

    async getItems(provider_id, fk_client_id) {
        const [rows] = await db.query('CALL sp_catalog_get_items(?, ?)', [provider_id, fk_client_id]);
        return rows[0] || [];
    },

    async getAllItems(userid) {
        const [rows] = await db.query('CALL sp_catalog_get_all_items(?)', [userid]);
        return rows[0] || [];
    },


    async deleteItem(item_id, fk_client_id) {
        const [rows] = await db.query('CALL sp_catalog_delete_item(?, ?)', [item_id, fk_client_id]);
        return rows[0] || [];
    },

    // ── ITEM OPTIONS ───────────────────────────────────────

    async addItemOption(userid, item_id, label, price, duration_minutes,
        is_voluntary, sku, stock_qty, sort_order) {
        const [rows] = await db.query('CALL sp_catalog_add_item_option(?,?,?,?,?,?,?,?,?)', [userid,
            item_id, label, price, duration_minutes,
            is_voluntary, sku, stock_qty, sort_order
        ]);
        return rows[0] || [];
    },

    async getItemOptions(userid, item_id) {
        const [rows] = await db.query('CALL sp_catalog_get_item_options(?,?)', [userid, item_id]);
        return rows[0] || [];
    },

    async deleteItemOption(userid, option_id) {
        const [rows] = await db.query('CALL sp_catalog_delete_item_option(?,?)', [userid, option_id]);
        return rows[0] || [];
    }
};

module.exports = CatalogManagementServices;
