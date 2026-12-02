/**
 * InventoryServices - Node.js conversion of InventoryServices.cs
 * Contains inventory management business logic for vendors, items,
 * categories, recipes, and stock management.
 */

const db = require('../../config/db');

const InventoryServices = {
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
     * Add inventory vendor V1
     */
    async addInventoryVendorV1(userid, vendorName, vendorType, vendorAddress, vendorCategory, gst, mobile, state, city) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_add_vendor_v1(?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, vendorName, vendorType, vendorAddress, vendorCategory, gst, mobile, state, city]
        );
        return rows[0] || [];
    },

    /**
     * Edit inventory vendor V1
     */
    async editInventoryVendorV1(userid, vendorId, vendorName, vendorType, vendorAddress, vendorCategory) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_edit_vendor_v1(?, ?, ?, ?, ?, ?)',
            [userid, vendorId, vendorName, vendorType, vendorAddress, vendorCategory]
        );
        return rows[0] || [];
    },

    /**
     * Delete inventory vendor V1
     */
    async deleteInventoryVendorV1(userid, vendorId) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_delete_vendor_v1(?, ?)',
            [userid, vendorId]
        );
        return rows[0] || [];
    },

    /**
     * Get inventory vendors V1
     */
    async getInventoryVendorsV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_get_vendor_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Create purchase order inventory V1
     */
    async createPurchaseOrderInventoryV1(userid, itemId, quantity, purchasePrice, vendorId) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_create_purchase_v1(?, ?, ?, ?, ?)',
            [userid, itemId, quantity, purchasePrice, vendorId]
        );
        return rows[0] || [];
    },

    /**
     * Get catalog items V1
     */
    async getCatalogItemsV1(userid, orderType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_catalog_item_v1(?, ?)',
            [userid, orderType]
        );
        return rows[0] || [];
    },

    /**
     * Get inventory item details V1
     */
    async getInventoryItemDetailsV1(userid, itemId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_catalog_item_details_v1(?, ?)',
            [userid, itemId]
        );
        return rows[0] || [];
    },

    /**
     * Get master inventory items V1
     */
    async getMasterInventoryItemsV1(userid, pageIndex, recordPerPage) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_master_get_item_v1(?, ?, ?)',
            [userid, pageIndex, recordPerPage]
        );
        return rows[0] || [];
    },

    /**
     * Insert inventory item master V1
     */
    async insertInventoryItemMasterV1(userid, category, subCategory, categoryImage, productImage, productName, weight, price, discount) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_master_insert_item_v1(?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, category, subCategory, categoryImage, productImage, productName, weight, price, discount]
        );
        return rows[0] || [];
    },

    /**
     * Get master inventory categories V1
     */
    async getMasterInventoryCategoriesV1(userid, pageIndex, recordPerPage) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_master_get_categories_v1(?, ?, ?)',
            [userid, pageIndex, recordPerPage]
        );
        return rows[0] || [];
    },

    /**
     * Add product to main inventory V1
     */
    async addProductToMainInventoryV1(userid, itemId) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_add_item_to_catalog_v1(?, ?)',
            [userid, itemId]
        );
        return rows[0] || [];
    },

    /**
     * Add barcode to item V1
     */
    async addBarcodeToItemV1(userid, inventoryId, barCode) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_add_item_barcode_v1(?, ?, ?)',
            [userid, inventoryId, barCode]
        );
        return rows[0] || [];
    },

    /**
     * Add recipe ingredient V1
     */
    async addRecipeIngredientV1(userid, itemId, ingredientName, quantity, unit) {
        const [rows] = await db.query(
            'CALL sp_anlook_recipe_add_ingredients_v1(?, ?, ?, ?, ?)',
            [userid, itemId, ingredientName, quantity, unit]
        );
        return rows[0] || [];
    },

    /**
     * Get recipe ingredients V1
     */
    async getRecipeIngredientV1(userid, itemId) {
        const [rows] = await db.query(
            'CALL sp_anlook_recipe_get_ingredients_v1(?, ?)',
            [userid, itemId]
        );
        return rows[0] || [];
    },

    /**
     * Get inventory category V1
     */
    async getInventoryCategoryV1(userid) {
        const [rows] = await db.query('CALL sp_anlook_inventory_get_category_v1()');
        return rows[0] || [];
    },

    /**
     * Get inventory sub category V1
     */
    async getInventorySubCategoryV1(userid, category) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_get_sub_category_v1(?, ?)',
            [userid, category]
        );
        return rows[0] || [];
    },

    /**
     * Insert inventory sub category V1
     */
    async insertInventorySubCategoryV1(userid, subCategory, category, subCategoryImage) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_insert_sub_category_v1(?, ?, ?, ?)',
            [userid, subCategory, category, subCategoryImage]
        );
        return rows[0] || [];
    },

    /**
     * Insert inventory category V1
     */
    async insertInventoryCategoryV1(userId, category, subCategoryImage) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_insert_category_v1(?, ?, ?)',
            [userId, category, subCategoryImage]
        );
        return rows[0] || [];
    },

    /**
     * Search inventory category V1
     */
    async getSearchInventoryCategoryV1(userId, searchWord) {
        const [rows] = await db.query(
            'CALL sp_anlook_inventory_master_search_item_v1(?, ?)',
            [userId, searchWord]
        );
        return rows[0] || [];
    }
};

module.exports = InventoryServices;
