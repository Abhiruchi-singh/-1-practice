/**
 * OrderServices - Node.js conversion of OrderServices.cs
 * Contains comprehensive order management business logic for POS, cart,
 * delivery, payments, tables, coupons, and more.
 */

const db = require('../../config/db');

const OrderServices = {
    /**
     * Get payment link
     * @param {string} userid - User ID
     * @param {string} orderId - Order ID
     * @returns {Promise<Array>} Payment link
     */
    async getPaymentLink(userid, orderId) {
        const [rows] = await db.query(
            'CALL sp_anlook_whatsapp_get_payment_link(?, ?)',
            [userid, orderId]
        );
        return rows[0] || [];
    },

    /**
     * Get payment link V2
     */
    async getPaymentLinkV2(userid, secret, orderId) {
        const [rows] = await db.query(
            'CALL sp_anlook_whatsapp_get_payment_link_v2(?, ?, ?)',
            [userid, secret, orderId]
        );
        return rows[0] || [];
    },

    /**
     * Get delivery details V1
     */
    async getDeliveryDetailsV1(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_delivery_details_v1(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Get order data V1
     */
    async getOrderDataV1(userid, secret, orderId, status, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_data_v1(?, ?, ?, ?, ?, ?)',
            [userid, secret, orderId, status, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get order data V2
     */
    async getOrderDataV2(userid, secret, orderId, status, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_data_v2(?, ?, ?, ?, ?, ?)',
            [userid, secret, orderId, status, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get order analytics V1
     */
    async getOrderAnalyticsV1(userid, interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_analytics_v1(?, ?)',
            [userid, interval]
        );
        return rows[0] || [];
    },

    /**
     * Get order analytics V2
     */
    async getOrderAnalyticsV2(userid, interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_analytics_v2(?, ?)',
            [userid, interval]
        );
        return rows[0] || [];
    },

    /**
     * Get cart items V1
     */
    async getCartItemsV1(userid, secret, catalogId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_catalog_v1(?, ?, ?)',
            [userid, secret, catalogId]
        );
        return rows[0] || [];
    },

    /**
     * Get cart items V2
     */
    async getCartItemsV2(userid, catalogId, orderType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_catalog_v2(?, ?, ?)',
            [userid, catalogId, orderType]
        );
        return rows[0] || [];
    },

    /**
     * Get categories V1
     */
    async getCategoriesV1(userid, secret, catalogId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_catalog_category_v1(?, ?, ?)',
            [userid, secret, catalogId]
        );
        return rows[0] || [];
    },

    /**
     * Get categories V2
     */
    async getCategoriesV2(userid, catalogId, orderType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_catalog_category_v2(?, ?, ?)',
            [userid, catalogId, orderType]
        );
        return rows[0] || [];
    },

    /**
     * Create POS order V1
     */
    async createPosOrderV1(userid, mobile, customerName, status, table, orderType, items, charges, total, subTotal, discount) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_create_pos_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, mobile, customerName, status, table, orderType, items, charges, total, subTotal, discount]
        );
        return rows[0] || [];
    },

    /**
     * Create POS order V2
     */
    async createPosOrderV2(userid, mobile, customerName, billingName, status, table, orderType, items, charges, total, subTotal, discount, deliveryAddress, platform, orderId, noOfGuests, room) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_create_pos_v2(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, mobile, customerName, billingName, status, table, orderType, items, charges, total, subTotal, discount, deliveryAddress, platform, orderId, noOfGuests, room]
        );
        return rows[0] || [];
    },

    /**
     * Create POS order V3
     */
    async createPosOrderV3(userid, mobile, customerName, billingName, status, table, orderType, items, charges, total, subTotal, discount, deliveryAddress, platform, orderId, noOfGuests, room, customization, paymentJson, kotNumber) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_create_pos_v3(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, mobile, customerName, billingName, status, table, orderType, items, charges, total, subTotal, discount, deliveryAddress, platform, orderId, noOfGuests, room, customization, paymentJson, kotNumber]
        );
        return rows[0] || [];
    },

    /**
     * Print order V1
     */
    async printOrderV1(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_print_v1(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Print order items V1
     */
    async printOrderItemsV1(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_print_items_v1(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Update payment V1
     */
    async updatePaymentV1(orderId, paymentMode, razorPayId, amount, status, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_record_payment_v1(?, ?, ?, ?, ?, ?)',
            [orderId, paymentMode, razorPayId, amount, status, platform]
        );
        return rows[0] || [];
    },

    /**
     * Record payment V2
     */
    async recordPaymentV2(orderId, paymentMode, razorPayId, amount, status, platform, tip) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_record_payment_v2(?, ?, ?, ?, ?, ?, ?)',
            [orderId, paymentMode, razorPayId, amount, status, platform, tip]
        );
        return rows[0] || [];
    },

    /**
     * Get catalog receipt V1
     */
    async getCatalogReceiptV1(userid, orderId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_catalog_receipt_v1(?, ?)',
            [userid, orderId]
        );
        return rows[0] || [];
    },

    /**
     * Change order status V1
     */
    async changeOrderStatusV1(userid, orderId, status, remark) {
        const [rows] = await db.query(
            'CALL sp_anlook_change_catalog_order_status_v1(?, ?, ?, ?)',
            [userid, orderId, status, remark]
        );
        return rows[0] || [];
    },

    /**
     * Change order status V2
     */
    async changeOrderStatusV2(userid, orderId, status, remark, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_change_catalog_order_status_v2(?, ?, ?, ?, ?)',
            [userid, orderId, status, remark, platform]
        );
        return rows[0] || [];
    },

    /**
     * Get delivery person list V1
     */
    async getDeliveryPersonListV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_delivery_person_list_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Assign delivery person V1
     */
    async assignDeliveryPersonV1(userid, orderId, deliveryPerson, deliveryPersonMobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_assign_delivery_v1(?, ?, ?, ?)',
            [userid, orderId, deliveryPerson, deliveryPersonMobile]
        );
        return rows[0] || [];
    },

    /**
     * Update external delivery partner V1
     */
    async updateExternalDeliveryPartnerV1(orderId, deliveryPartner, deliveryPartnerStatus, deliveryPersonName, deliveryPersonMobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_external_delivery_partner_v1(?, ?, ?, ?, ?)',
            [orderId, deliveryPartner, deliveryPartnerStatus, deliveryPersonName, deliveryPersonMobile]
        );
        return rows[0] || [];
    },

    /**
     * Change item availability V1
     */
    async changeItemAvailabilityV1(userid, itemId, available, price, taxAmount) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_item_availability_v1(?, ?, ?, ?, ?)',
            [userid, itemId, available, price, taxAmount]
        );
        return rows[0] || [];
    },

    /**
     * Add restaurant table V1
     */
    async addRestaurantTableV1(userid, tableNumber) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_add_table_v1(?, ?)',
            [userid, tableNumber]
        );
        return rows[0] || [];
    },

    /**
     * Edit restaurant table V1
     */
    async editRestaurantTableV1(userid, tableId, tableNumber, guestCapacity, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_edit_table_v1(?, ?, ?, ?, ?)',
            [userid, tableId, tableNumber, guestCapacity, status]
        );
        return rows[0] || [];
    },

    /**
     * Get restaurant tables V1
     */
    async getRestaurantTablesV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_tables_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get order tables V1
     */
    async getOrderTablesV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_tables_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Set table status V1
     */
    async setTableStatusV1(userid, tableId, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_set_table_status_v1(?, ?, ?)',
            [userid, tableId, status]
        );
        return rows[0] || [];
    },

    /**
     * Add coupon V1
     */
    async addCouponV1(userid, couponCode, couponType, value, maxUse, startDate, endDate, minAmount, maxDiscount, freeItem, freeItemQuantity) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_add_coupon_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, couponCode, couponType, value, maxUse, startDate, endDate, minAmount, maxDiscount, freeItem, freeItemQuantity]
        );
        return rows[0] || [];
    },

    /**
     * Edit coupon V1
     */
    async editCouponV1(userid, couponId, couponCode, couponType, value, maxUse, startDate, endDate, minAmount, maxDiscount, freeItem, freeItemQuantity) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_edit_coupon_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, couponId, couponCode, couponType, value, maxUse, startDate, endDate, minAmount, maxDiscount, freeItem, freeItemQuantity]
        );
        return rows[0] || [];
    },

    /**
     * Validate coupon V1
     */
    async validateCouponV1(userid, couponCode, mobile, amount) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_validate_coupon_v1(?, ?, ?, ?)',
            [userid, couponCode, mobile, amount]
        );
        return rows[0] || [];
    },

    /**
     * Get coupon list V1
     */
    async getCouponListV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_coupons_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Delete coupon V1
     */
    async deleteCouponV1(userid, couponCode) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_delete_coupon_v1(?, ?)',
            [userid, couponCode]
        );
        return rows[0] || [];
    },

    /**
     * Apply coupon to order V1
     */
    async applyCouponToOrderV1(orderId, couponCode) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_apply_coupon_v1(?, ?)',
            [orderId, couponCode]
        );
        return rows[0] || [];
    },

    /**
     * Apply loyalty points V1
     */
    async applyLoyaltyPointsV1(userid, orderId, mobile, points) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_apply_loyalty_points_v1(?, ?, ?, ?)',
            [userid, orderId, mobile, points]
        );
        return rows[0] || [];
    },

    /**
     * Remove loyalty points V1
     */
    async removeLoyaltyPointsV1(orderId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_remove_loyalty_points_v1(?)',
            [orderId]
        );
        return rows[0] || [];
    },

    /**
     * Get order by table V1
     */
    async getOrderByTableV1(userid, table) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_by_table_v1(?, ?)',
            [userid, table]
        );
        return rows[0] || [];
    },

    /**
     * Get loyalty details V1
     */
    async getLoyaltyDetailsV1(userid, mobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_loyalty_points_v1(?, ?)',
            [userid, mobile]
        );
        return rows[0] || [];
    },

    /**
     * Add catalog item V1
     */
    async addCatalogItemV1(userid, retailerId, name, category, description, url, price, salePrice, currency, taxAmount, available, orderType, catalogId, hsnCode, variations) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_add_catalog_item_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, retailerId, name, category, description, url, price, salePrice, currency, taxAmount, available, orderType, catalogId, hsnCode, variations]
        );
        return rows[0] || [];
    },

    /**
     * Edit catalog item V1
     */
    async editCatalogItemV1(userid, itemId, retailerId, name, category, description, url, price, salePrice, currency, taxAmount, available, hsnCode, variations) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_edit_catalog_item_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, itemId, retailerId, name, category, description, url, price, salePrice, currency, taxAmount, available, hsnCode, variations]
        );
        return rows[0] || [];
    },

    /**
     * Add catalog category V1
     */
    async addCatalogCategoryV1(userid, name, type) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_add_catalog_category_v1(?, ?, ?)',
            [userid, name, type]
        );
        return rows[0] || [];
    },

    /**
     * Update charges V1
     */
    async updateChargesV1(userid, config, p1, p2, p3) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_charges_v1(?, ?, ?, ?, ?)',
            [userid, config, p1, p2, p3]
        );
        return rows[0] || [];
    },

    /**
     * Get charges V1
     */
    async getChargesV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_charges_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Update stock V1
     */
    async updateStockV1(userid, id, type, stock, inStock) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_stock_v1(?, ?, ?, ?, ?)',
            [userid, id, type, stock, inStock]
        );
        return rows[0] || [];
    },

    /**
     * Update customization V1
     */
    async updateCustomizationV1(userid, id, type, customization) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_customization_v1(?, ?, ?, ?)',
            [userid, id, type, customization]
        );
        return rows[0] || [];
    },

    /**
     * Get customer list V1
     */
    async getCustomerListV1(userid, digit) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_customer_list_v1(?, ?)',
            [userid, digit]
        );
        return rows[0] || [];
    },

    /**
     * Fetch customer V1
     */
    async fetchCustomerV1(userid, digit) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_fetch_customer_details_v1(?, ?)',
            [userid, digit]
        );
        return rows[0] || [];
    },

    /**
     * Fetch customer address V1
     */
    async fetchCustomerAddressV1(userid, digit) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_fetch_customer_address_v1(?, ?)',
            [userid, digit]
        );
        return rows[0] || [];
    },

    /**
     * Get POS orders
     */
    async getPosOrdersOrders(userid, secret, status, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_pos_orders_v1(?, ?, ?, ?, ?)',
            [userid, secret, status, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get POS orders V2
     */
    async getPosOrdersOrdersV2(userid, status, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_pos_orders_v2(?, ?, ?, ?)',
            [userid, status, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get POS orders V3
     */
    async getPosOrdersV3(userid, status, fromDate, toDate, pageIndex, recordsPerPage) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_pos_orders_v3(?, ?, ?, ?, ?, ?)',
            [userid, status, fromDate, toDate, pageIndex, recordsPerPage]
        );
        return rows[0] || [];
    },

    /**
     * Get order details V1
     */
    async getOrderDetailsV1(orderid, purpose = '') {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_details_v1(?, ?)',
            [orderid, purpose]
        );
        return rows[0] || [];
    },

    /**
     * Update order payment status
     */
    async updateOrderPaymentStatus(orderid, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_payment_status_v1(?, ?)',
            [orderid, status]
        );
        return rows[0] || [];
    },

    /**
     * Add delivery address
     */
    async addDeliveryAddress(userid, custMobile, custName, address, addressJson) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_add_customer_address_v1(?, ?, ?, ?, ?)',
            [userid, custMobile, custName, address, addressJson]
        );
        return rows[0] || [];
    },

    /**
     * Update order type options V1
     */
    async updateOrderTypeOptionsV1(userid, orderType, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_order_type_options_v1(?, ?, ?)',
            [userid, orderType, status]
        );
        return rows[0] || [];
    },

    /**
     * Get order type options V1
     */
    async getOrderTypeOptionsV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_type_options_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Update customer name V1
     */
    async updateCustomerNameV1(userid, custMobile, custName, billingName, address, orderId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_customer_details_v1(?, ?, ?, ?, ?, ?)',
            [userid, custMobile, custName, billingName, address, orderId]
        );
        return rows[0] || [];
    },

    /**
     * Add restaurant room V1
     */
    async addRestaurantRoomV1(userid, roomNumber) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_add_room_v1(?, ?)',
            [userid, roomNumber]
        );
        return rows[0] || [];
    },

    /**
     * Add payment method to POS order V1
     */
    async addPaymentMethodToPosOrderV1(orderid, paymentMethod) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_add_payment_method_v1(?, ?)',
            [orderid, paymentMethod]
        );
        return rows[0] || [];
    },

    /**
     * Set default delivery address V1
     */
    async setDefaultDeliveryAddressV1(userid, custMobile, address) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_set_default_address_v1(?, ?, ?)',
            [userid, custMobile, address]
        );
        return rows[0] || [];
    },

    /**
     * Select discount POS order V1
     */
    async selectDiscountPosOrderV1(orderId, discountId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_apply_pos_discount_v1(?, ?)',
            [orderId, discountId]
        );
        return rows[0] || [];
    },

    /**
     * Remove discount POS order V1
     */
    async removeDiscountPosOrderV1(orderId, discountId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_clear_pos_discount_v1(?, ?)',
            [orderId, discountId]
        );
        return rows[0] || [];
    },

    /**
     * Get POS discount list V1
     */
    async getPosDiscountListV1(userid, amount, orderType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_pos_discount_v1(?, ?, ?)',
            [userid, amount, orderType]
        );
        return rows[0] || [];
    },

    /**
     * Get POS discount list V2
     */
    async getPosDiscountListV2(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_pos_discount_v2(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get best selling products V1
     */
    async getBestSellingProductsV1(userid, interval, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_best_selling_products_v1(?, ?, ?)',
            [userid, interval, platform]
        );
        return rows[0] || [];
    },

    /**
     * Get restaurant rooms V1
     */
    async getRestaurantRoomsV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_rooms_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get POS payment methods V1
     */
    async getPosPaymentMethodsV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_get_payment_method_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get POS order customizations V1
     */
    async getPosOrderCustomizationsV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_pos_customization_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Cancel POS order V1
     */
    async cancelPosOrderV1(orderid, reason, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_cancel_order_v1(?, ?, ?)',
            [orderid, reason, platform]
        );
        return rows[0] || [];
    },

    /**
     * Add printer code to item V1
     */
    async addPrinterCodeToItemV1(userid, itemId, printerCode, printerAlias) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_add_printer_code_v1(?, ?, ?, ?)',
            [userid, itemId, printerCode, printerAlias]
        );
        return rows[0] || [];
    },

    /**
     * Update POS discount V1
     */
    async updatePosDiscountV1(userid, discount, chargeType, orderType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_update_order_discount_v1(?, ?, ?, ?)',
            [userid, discount, chargeType, orderType]
        );
        return rows[0] || [];
    },

    /**
     * Delete POS discount V1
     */
    async deletePosDiscountV1(userid, discountId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_delete_order_discount_v1(?, ?)',
            [userid, discountId]
        );
        return rows[0] || [];
    },

    /**
     * Add payment method option POS V1
     */
    async addPaymentMethodOptionPosV1(userid, paymentMethod) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_insert_payment_method_v1(?, ?)',
            [userid, paymentMethod]
        );
        return rows[0] || [];
    },

    /**
     * Delete payment method option POS V1
     */
    async deletePaymentMethodOptionPosV1(userid, paymentMethodId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_delete_payment_method_v1(?, ?)',
            [userid, paymentMethodId]
        );
        return rows[0] || [];
    },

    /**
     * Add customization POS V1
     */
    async addCustomizationPosV1(userid, customization, customizationType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_insert_customization_v1(?, ?, ?)',
            [userid, customization, customizationType]
        );
        return rows[0] || [];
    },

    /**
     * Delete customization POS V1
     */
    async deleteCustomizationPosV1(userid, customizationId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_delete_customization_v1(?, ?)',
            [userid, customizationId]
        );
        return rows[0] || [];
    },

    /**
     * Change customer order V1
     */
    async changeCustomerOrderV1(userid, orderId, custMobile, custName, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_change_customer_v1(?, ?, ?, ?, ?)',
            [userid, orderId, custMobile, custName, platform]
        );
        return rows[0] || [];
    },

    /**
     * Add printer V1
     */
    async addPrinterV1(userid, printerName, printerAlias) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_add_printer_v1(?, ?, ?)',
            [userid, printerName, printerAlias]
        );
        return rows[0] || [];
    },

    /**
     * Get printers V1
     */
    async getPrintersV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_printers_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get media gallery V1
     */
    async getMediaGalleryV1(userid, directory) {
        const [rows] = await db.query(
            'CALL sp_anlook_media_get_gallery_images_v1(?, ?)',
            [userid, directory]
        );
        return rows[0] || [];
    },

    /**
     * Get receipt details V1
     */
    async getReceiptDetailsV1(orderid, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_receipt_details_v1(?, ?)',
            [orderid, platform]
        );
        return rows[0] || [];
    },

    /**
     * Get receipt details items V1
     */
    async getReceiptDetailsItemsV1(orderid, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_receipt_details_items_v1(?, ?)',
            [orderid, platform]
        );
        return rows[0] || [];
    },

    /**
     * Insert image gallery V1
     */
    async insertImageGalleryV1(userid, filename, filecode, parentid, fileurl, filetype) {
        const [rows] = await db.query(
            'CALL sp_anlook_gallery_insert_file_v1(?, ?, ?, ?, ?, ?)',
            [userid, filename, filecode, parentid, fileurl, filetype]
        );
        return rows[0] || [];
    },

    /**
     * Update image gallery V1
     */
    async updateImageGalleryV1(userid, filecode) {
        const [rows] = await db.query(
            'CALL sp_anlook_gallery_update_file_v1(?, ?)',
            [userid, filecode]
        );
        return rows[0] || [];
    },

    // =========================================================================
    // Methods added for OrderController refactor
    // =========================================================================

    /**
     * Authorize request via Basic Auth header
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
     * Get order analytics
     */
    async getOrderAnalytics(userid, interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_order_analytics(?, ?)',
            [userid, interval]
        );
        return rows[0] || [];
    },

    /**
     * Get order analytics v2
     */
    async getOrderAnalytics2(userid, interval) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_order_analytics_v1(?, ?)',
            [userid, interval]
        );
        return rows[0] || [];
    },

    /**
     * Get order summary report
     */
    async getOrderSummaryReport(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_order_summary_report(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get order summary report V1
     */
    async getOrderSummaryReportV1(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_order_summary_report_v1(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get POS order summary report V1
     */
    async getPosOrderSummaryReportV1(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_pos_get_order_summary_report_v1(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Add restaurant table
     */
    async addRestaurantTable(userid, table) {
        const [rows] = await db.query(
            'CALL sp_anlook_restaurant_add_table(?, ?)',
            [userid, table]
        );
        return rows[0] || [];
    },

    /**
     * Get restaurant tables
     */
    async getRestaurantTable(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_restaurant_get_tables(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Update delivery provider configuration
     */
    async updateDeliveryProvider(userid, deliveryProvider) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_configuration(?, ?, ?, ?, ?)',
            [userid, 'DELIVERY_PROVIDER', deliveryProvider, '', '']
        );
        return rows[0] || [];
    },

    /**
     * Update print configuration
     */
    async updatePrintConfig(userid, config) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_configuration(?, ?, ?, ?, ?)',
            [userid, 'PRINT_CONFIG', config, '', '']
        );
        return rows[0] || [];
    },

    /**
     * Get delivery provider configuration
     */
    async getDeliveryProvider(userid, secret) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_configuration(?, ?, ?)',
            [userid, '', 'DELIVERY_PROVIDER']
        );
        return rows[0] || [];
    },

    /**
     * Get pending orders
     */
    async getPendingOrders(status) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_pending_orders_v1(?)',
            [status]
        );
        return rows[0] || [];
    },

    /**
     * Update pending orders status
     */
    async updatePendingOrders(orderid, status, statusType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_pending_orders_status_v1(?, ?, ?)',
            [orderid, status, statusType]
        );
        return rows[0] || [];
    },

    /**
     * Update delivery partner details V1
     */
    async updateDeliveryPartnerDetailsV1(orderid, deliveryPartner, deliveryPartnerStatus, deliveryPersonName, deliveryPersonMobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_delivery_partner_details_update_v1(?, ?, ?, ?, ?)',
            [orderid, deliveryPartner, deliveryPartnerStatus, deliveryPersonName, deliveryPersonMobile]
        );
        return rows[0] || [];
    },

    /**
     * Calculate delivery charges and discount V1
     */
    async calculateDeliveryChargesAndDiscountV1(orderid, orderType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_calculate_delivery_charges_and_discount_v1(?, ?)',
            [orderid, orderType]
        );
        return rows[0] || [];
    },

    /**
     * Get order details by order ID V1
     */
    async getOrderDetailsByOrderIdV1(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_order_details_by_orderid_v1(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Update delivery charges V1
     */
    async updateDeliveryChargesV1(userid, charges, fromAmount, toAmount, chargeType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_order_delivery_charges_v1(?, ?, ?, ?, ?)',
            [userid, charges, fromAmount, toAmount, chargeType]
        );
        return rows[0] || [];
    },

    /**
     * Update discount V1
     */
    async updateDiscountV1(userid, charges, fromAmount, toAmount, chargeType, orderType, maxDiscount) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_order_discount_v1(?, ?, ?, ?, ?, ?, ?)',
            [userid, charges, fromAmount, toAmount, chargeType, orderType, maxDiscount]
        );
        return rows[0] || [];
    },

    /**
     * Get order discount V1
     */
    async getOrderDiscountV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_discount_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get delivery charges V1
     */
    async getDeliveryChargesV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_charges_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Delete discount V1
     */
    async deleteDiscountV1(userid, discountId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_delete_order_discount_v1(?, ?)',
            [userid, discountId]
        );
        return rows[0] || [];
    },

    /**
     * Delete delivery charges V1
     */
    async deleteDeliveryChargesV1(userid, discountId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_delete_delivery_charges_v1(?, ?)',
            [userid, discountId]
        );
        return rows[0] || [];
    },

    /**
     * Update order charges configuration V1
     */
    async updateOrderChargesV1(userid, charges, fromAmount, toAmount, chargeType, chargeOn) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_charges_configuration_v1(?, ?, ?, ?, ?, ?)',
            [userid, charges, fromAmount, toAmount, chargeType, chargeOn]
        );
        return rows[0] || [];
    },

    /**
     * Get order charges configuration V1
     */
    async getOrderChargesV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_charges_configuration_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get settlement config V1
     */
    async getSettlementConfigV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_settlement_config_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get free items V1
     */
    async getFreeItemsV1(userid, amount, orderType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_free_items_v1(?, ?, ?)',
            [userid, amount, orderType]
        );
        return rows[0] || [];
    },

    /**
     * Add free items V1
     */
    async addFreeItemsV1(userid, minAmount, itemId, item, singleUse) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_add_free_items_v1(?, ?, ?, ?, ?)',
            [userid, minAmount, itemId, item, singleUse]
        );
        return rows[0] || [];
    },

    /**
     * Get coupon codes V1
     */
    async getCouponCodesV1(userid, amount, orderType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_coupon_codes_v1(?, ?, ?)',
            [userid, amount, orderType]
        );
        return rows[0] || [];
    },

    /**
     * Get merchant offers V1
     */
    async getMerchantOffersV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_merchant_offers_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get merchant coupon codes V1
     */
    async getMerchantCouponCodesV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_coupon_codes_v2(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Apply coupon code V1
     */
    async applyCouponCodeV1(orderid, couponCode) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_apply_coupon_code_v1(?, ?)',
            [orderid, couponCode]
        );
        return rows[0] || [];
    },

    /**
     * Change payment mode
     */
    async changePaymentMode(orderid, paymentMode, collectedBy, remark) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_change_payment_mode_v1(?, ?, ?, ?)',
            [orderid, paymentMode, collectedBy, remark]
        );
        return rows[0] || [];
    },

    /**
     * Create merchant coupon code V1
     */
    async createMerchantCouponCodeV1(userid, couponCode, discount, discountType, minAmount, maxDiscount, couponTitle, couponDescription, singleUse) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_create_coupon_code_v1(?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, couponCode, discount, discountType, minAmount, maxDiscount, couponTitle, couponDescription, singleUse]
        );
        return rows[0] || [];
    },

    /**
     * Disable merchant coupon code V1
     */
    async disableMerchantCouponCodeV1(userid, couponId, operation) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_disable_coupon_code_v1(?, ?, ?)',
            [userid, couponId, operation]
        );
        return rows[0] || [];
    },

    /**
     * Get merchant loyalty points config V1
     */
    async getMerchantLoyaltyPointsConfigV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_loyalty_points_config_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Update merchant loyalty points config V1
     */
    async updateMerchantLoyaltyPointsConfigV1(userid, points, value) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_loyalty_points_config_v1(?, ?, ?)',
            [userid, points, value]
        );
        return rows[0] || [];
    },

    /**
     * Get loyalty points V1
     */
    async getLoyaltyPointsV1(userid, custMobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_loyalty_points_v1(?, ?)',
            [userid, custMobile]
        );
        return rows[0] || [];
    },

    /**
     * Update restaurant timing V1
     */
    async updateRestaurantTimingV1(userid, opening, closing, weekOff) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_retaurant_timing_v1(?, ?, ?, ?)',
            [userid, opening, closing, weekOff]
        );
        return rows[0] || [];
    },

    /**
     * Get restaurant timing V1
     */
    async getRestaurantTimingV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_retaurant_timing_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Apply loyalty points V1
     */
    async applyLoyaltyPointsV1(orderid, couponCode) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_apply_loyalty_points_v1(?, ?)',
            [orderid, couponCode]
        );
        return rows[0] || [];
    },

    /**
     * Change item availability V1
     */
    async changeItemAvailabilityV1(userid, itemId, homeDelivery, takeaway, dining) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_change_catalog_item_availability_v1(?, ?, ?, ?, ?)',
            [userid, itemId, homeDelivery, takeaway, dining]
        );
        return rows[0] || [];
    },

    /**
     * Edit receipt data
     */
    async editReceiptData(userid, address, phone_no, gst, tagLine1, tagLine2, watermark1, watermark2) {
        const [rows] = await db.query(
            'CALL sp_anlook_edit_order_receipt_data(?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, address, phone_no, gst, tagLine1, tagLine2, watermark1, watermark2]
        );
        return rows[0] || [];
    },

    /**
     * Delete delivery person
     */
    async deleteDeliveryPerson(deliveryPerson) {
        const [rows] = await db.query(
            'CALL sp_anlook_delete_delivery_person(?)',
            [deliveryPerson]
        );
        return rows[0] || [];
    },

    /**
     * Generate payment link V2
     */
    async generatePaymentLinkV2(userid, orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_generate_payment_link(?, ?)',
            [userid, orderid]
        );
        return rows[0] || [];
    },

    /**
     * Insert catalog item V1
     */
    async insertCatalogItemV1(userid, item_name, item_id, status, item_description, dish, photo, item_name_trans, item_description_trans, category, ratings, price, discount, discount_price, size, size_id, size_trans, icon_dish, position, cat_id, category_name, sub_category, category_description, customizations) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_insert_catalog_item_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, item_name, item_id, status, item_description, dish, photo, item_name_trans, item_description_trans, category, ratings, price, discount, discount_price, size, size_id, size_trans, icon_dish, position, cat_id, category_name, sub_category, category_description, customizations]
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
     * Update catalog items V1
     */
    async updateCatalogItemsV1(userid, itemId, sizeId, itemName, category, size, sellingPrice, homeDeliveryPrice, takeawayPrice, diningPrice, taxPercentage) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_catalog_item_v2(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, itemId, sizeId, itemName, category, size, sellingPrice, homeDeliveryPrice, takeawayPrice, diningPrice, taxPercentage]
        );
        return rows[0] || [];
    },

    /**
     * Add item to cart
     */
    async addItemToCart(userid, productId, productName, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, phoneNumberId, trackId, action, itemImage, actualName, sizeWords, customization, createdOn = 'whatsapp') {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_catalog_order_v2(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, productId, productName, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, phoneNumberId, trackId, action, itemImage, actualName, sizeWords, customization, createdOn]
        );
        return rows[0] || [];
    },

    /**
     * Remove item from cart (also used for clear cart with action='clear')
     */
    async removeItemFromCart(userid, productId, productName, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, phoneNumberId, trackId, action, itemImage, actualName, sizeWords, customization, createdOn = 'whatsapp') {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_catalog_order_v2(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, productId, productName, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, phoneNumberId, trackId, action, itemImage, actualName, sizeWords, customization, createdOn]
        );
        return rows[0] || [];
    },

    /**
     * Print KOT V1
     */
    async printKotV1(orderId, orderType) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_print_kot_v1(?, ?)',
            [orderId, orderType]
        );
        return rows[0] || [];
    },

    /**
     * Assign delivery person
     */
    async assignDeliveryPerson(userid, orderid, deliveryPerson) {
        const [rows] = await db.query(
            'CALL sp_anlook_assign_delivery_person(?, ?, ?)',
            [userid, orderid, deliveryPerson]
        );
        return rows[0] || [];
    },

    /**
     * Get print receipt data
     */
    async getPrintReceiptData(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_catalog_order_details_by_id_v1(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Get print receipt data V2
     */
    async getPrintReceiptDataV2(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_catalog_order_details_by_id_v2(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Get print receipt data V3
     */
    async getPrintReceiptDataV3(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_catalog_order_details_by_id_v3(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Get cart details V1
     */
    async getCartDetailsV1(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_cart_details_v1(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Get POS order details V1
     */
    async getPosOrderDetailsV1(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_pos_order_details_v1(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Get order link status V1
     */
    async getOrderLinkStatusV1(orderId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_link_status_v1(?)',
            [orderId]
        );
        return rows[0] || [];
    },

    /**
     * Generate order V1
     */
    async generateOrderV1(userid, custMobile, orderType, orderTrack) {
        const [rows] = await db.query(
            'CALL sp_anlook_generate_catalog_order_no_v1(?, ?, ?, ?)',
            [userid, custMobile, orderType, orderTrack]
        );
        return rows[0] || [];
    },

    /**
     * Get order details V1 (with purpose parameter)
     */
    async getOrderDetailsV1(orderid, purpose = '') {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_details_v1(?, ?)',
            [orderid, purpose]
        );
        return rows[0] || [];
    },

    /**
     * Get WhatsApp credentials
     */
    async getWhatsappCredentials(userid, secret = '') {
        const [rows] = await db.query(
            'CALL sp_anlook_get_whatsapp_credetials(?, ?)',
            [userid, secret]
        );
        return rows[0] || [];
    },

    /**
     * Update order track ID
     */
    async updateOrderTrackId(orderId, trackId, response = '') {
        const [rows] = await db.query(
            'CALL sp_anlook_update_order_track_id(?, ?, ?)',
            [orderId, trackId, response]
        );
        return rows[0] || [];
    },

    // =========================================================================
    // Methods added for missing controller references
    // =========================================================================

    /**
     * Get receipt data
     * @param {string} orderid - Order ID
     * @returns {Promise<Array>} Receipt data
     */
    async getReceiptData(orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_order_receipt_data(?)',
            [orderid]
        );
        return rows[0] || [];
    },

    /**
     * Get order delivery info
     * @param {string} userid - User ID
     * @param {string} orderid - Order ID
     * @param {string} platform - Platform
     * @returns {Promise<Array>} Delivery info
     */
    async getOrderDeliveryInfo(userid, orderid, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_order_delivery_info_v1(?, ?, ?)',
            [userid, orderid, platform]
        );
        return rows[0] || [];
    },

    /**
     * Clear cart for POS order
     * @param {string} orderId - Order ID
     * @returns {Promise<Array>} Result
     */
    async clearCartPosV1(orderId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_clear_cart_v1(?)',
            [orderId]
        );
        return rows[0] || [];
    },

    /**
     * Generate daily order number
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Generated order number
     */
    async generateDailyOrderNumberV1(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_generate_daily_order_id_v1(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get delivery address for customer
     * @param {string} userid - User ID
     * @param {string} custMobile - Customer mobile number
     * @returns {Promise<Array>} Delivery addresses
     */
    async getDeliveryAddressV1(userid, custMobile) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_fetch_customer_address_v1(?, ?)',
            [userid, custMobile]
        );
        return rows[0] || [];
    },

    // =========================================================================
    // Methods added for remaining OrderController hybrid endpoints
    // =========================================================================

    /**
     * Record payment capture from webhook (Razorpay/virtual account)
     * NOTE: C# passes params as (accNo, utr, mode, sender, amount, response)
     * but controller calls as (utr, razorid, mode, sender, amount, response)
     * — the SP swaps accNo/utr internally
     */
    async orderPaymentCaptured(utr, accNo, mode, sender, amount, response) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_payment_capture(?, ?, ?, ?, ?, ?)',
            [accNo, utr, mode, sender, amount, response]
        );
        return rows[0] || [];
    },

    /**
     * Insert catalog order item V1
     */
    async insertCatelogOrder(userid, productId, productName, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, phoneNumberId, trackId) {
        const [rows] = await db.query(
            'CALL sp_anlook_insert_catalog_order_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, productId, productName, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, phoneNumberId, trackId]
        );
        return rows[0] || [];
    },

    /**
     * Place POS order item V1
     * NOTE: C# param order puts createdOn (platform) BEFORE status/paymentMode in SP call
     */
    async placePosOrderV1(userid, productId, productName, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, sizeId, trackId, action, itemImage, actualName, sizeWords, customization, orderStatus, paymentMode, address, tableNo, dailyOrderNumber, platform) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_place_pos_order_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, productId, productName, quantity, itemPrice, currency, custMobile, custName, apiRes, orderId, sizeId, trackId, action, itemImage, actualName, sizeWords, customization, platform, orderStatus, paymentMode, address, tableNo, dailyOrderNumber]
        );
        return rows[0] || [];
    },

    /**
     * Place POS main order V1
     */
    async placePosOrderMainV1(userid, custMobile, custName, orderId, orderPrice, orderStatus, paymentMode, address, tableNo, dailyOrderNumber) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_place_pos_order_main_v1(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, custMobile, custName, orderId, orderPrice, orderStatus, paymentMode, address, tableNo, dailyOrderNumber]
        );
        return rows[0] || [];
    },

    /**
     * Place POS main order V2
     */
    async placePosOrderMainV2(userid, custMobile, custName, orderId, orderPrice, orderStatus, paymentMode, address, tableNo, dailyOrderNumber) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_place_pos_order_main_v2(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, custMobile, custName, orderId, orderPrice, orderStatus, paymentMode, address, tableNo, dailyOrderNumber]
        );
        return rows[0] || [];
    },

    /**
     * Insert payment record for POS V1
     */
    async insertPaymentRecordPosV1(userid, orderId, receivedAmount, paymentMode) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_pos_insert_payment_record_v1(?, ?, ?, ?)',
            [userid, orderId, receivedAmount, paymentMode]
        );
        return rows[0] || [];
    },

    /**
     * Get POS order items V1
     */
    async getPosOrderItemsV1(orderId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_pos_order_items_v1(?)',
            [orderId]
        );
        return rows[0] || [];
    },

    /**
     * Get POS order main V1 (base SP)
     */
    async getPosOrderMainV1(orderId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_pos_order_main_details_v1(?)',
            [orderId]
        );
        return rows[0] || [];
    },

    /**
     * Get POS order main details V1 (composite)
     * C# calls getPosOrderMainV1 + getPosOrderItemsV1 and merges them
     * via orderDetails1.toOrderDetails(orderItems1)
     */
    async getPosOrderMainDetailsV1(orderId) {
        const mainOrder = await this.getPosOrderMainV1(orderId);
        const orderItems = await this.getPosOrderItemsV1(orderId);

        if (mainOrder.length > 0) {
            const orderDetails = mainOrder[0];
            return { id: 'Y', ...orderDetails, items: orderItems };
        }
        return { id: 'N' };
    },

    /**
     * Generate payment link (v1)
     */
    async generatePaymentLink(userid, orderid) {
        const [rows] = await db.query(
            'CALL sp_anlook_generate_payment_link(?, ?)',
            [userid, orderid]
        );
        return rows[0] || [];
    },

    /**
     * Update payment link
     */
    async updatePaymentLink(userid, orderid, virtualAcc, virtualIfsc, paymentLink) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_payment_link(?, ?, ?, ?, ?)',
            [userid, orderid, virtualAcc, virtualIfsc, paymentLink]
        );
        return rows[0] || [];
    },

    /**
     * Update order payment status V1
     */
    async updateOrderPaymentStatus(orderid, status) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_update_payment_status_v1(?, ?)',
            [orderid, status]
        );
        return rows[0] || [];
    },

    /**
     * Generate order (generate catalog order number)
     */
    async generateOrder(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_generate_categolue_order_no(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Generate payin link V1
     */
    async generatePayinLink(userid, refId, amount, purpose) {
        const [rows] = await db.query(
            'CALL sp_anlook_generate_payment_link_v1(?, ?, ?, ?)',
            [userid, refId, amount, purpose]
        );
        return rows[0] || [];
    }
};

module.exports = OrderServices;
