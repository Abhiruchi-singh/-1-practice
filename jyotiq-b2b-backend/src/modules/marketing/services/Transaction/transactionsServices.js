/**
 * TransactionsServices - Node.js conversion of TransactionsServices.cs
 * Contains transaction-related business logic services for reports,
 * wallet, settlements, payouts, and payment links.
 */

const db = require('../../config/db');

const TransactionsServices = {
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
     * Get transaction report
     * @param {string} userid - User ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Transaction report
     */
    async getTransactionReport(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_transaction_report(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get transaction report V1
     * @param {string} userid - User ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @param {string} paymentMode - Payment mode filter
     * @returns {Promise<Array>} Transaction report
     */
    async getTransactionReportV1(userid, fromDate, toDate, paymentMode) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_transaction_report_v1(?, ?, ?, ?)',
            [userid, fromDate, toDate, paymentMode]
        );
        return rows[0] || [];
    },

    /**
     * Get transaction analytics V1
     * @param {string} userid - User ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Transaction analytics
     */
    async getTransactionAnalyticsV1(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_get_transaction_analytics_v1(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Get wallet details
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Wallet details
     */
    async getWalletDetails(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_wallet_details(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all settlement bank accounts
     * @param {string} userid - User ID
     * @returns {Promise<Array>} Settlement bank accounts
     */
    async getAllSettlementBankAccounts(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_all_settlement_accounts(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all payouts
     * @param {string} userid - User ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Payout report
     */
    async getAllPayouts(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_payout_report(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    },

    /**
     * Process payout
     * @param {string} userid - User ID
     * @param {string} amount - Payout amount
     * @param {string} mode - Payout mode
     * @returns {Promise<Array>} Process response
     */
    async payoutProcess(userid, amount, mode) {
        const [rows] = await db.query(
            'CALL sp_anlook_process_settlement(?, ?, ?)',
            [userid, amount, mode]
        );
        return rows[0] || [];
    },

    /**
     * Process refund
     * @param {string} userid - User ID
     * @param {string} amount - Refund amount
     * @param {string} transactionId - Transaction ID to refund
     * @returns {Promise<Array>} Refund response
     */
    async refundProcess(userid, amount, transactionId) {
        const [rows] = await db.query(
            'CALL sp_anlook_order_refund_process_v1(?, ?, ?)',
            [userid, amount, transactionId]
        );
        return rows[0] || [];
    },

    /**
     * Add settlement bank account
     * @param {string} userid - User ID
     * @param {string} account - Account number
     * @param {string} ifsc - IFSC code
     * @param {string} bankName - Bank name
     * @param {string} bankHolderName - Account holder name
     * @returns {Promise<Array>} Add response
     */
    async addSettlementBankAccount(userid, account, ifsc, bankName, bankHolderName) {
        const [rows] = await db.query(
            'CALL sp_anlook_add_settlement_account(?, ?, ?, ?, ?)',
            [userid, account, ifsc, bankName, bankHolderName]
        );
        return rows[0] || [];
    },

    /**
     * Generate pay-in link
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
     * Update pay-in link status
     * @param {string} refid - Reference ID
     * @param {string} status - Payment status
     * @param {string} amount - Payment amount
     * @param {string} rrn - RRN number
     * @param {string} payuid - Payment UID
     * @returns {Promise<Array>} Update response
     */
    async updatePayinLink(refid, status, amount, rrn, payuid) {
        const [rows] = await db.query(
            'CALL sp_anlook_update_payment_link_v1(?, ?, ?, ?, ?)',
            [refid, status, amount, rrn, payuid]
        );
        return rows[0] || [];
    },

    /**
     * Get processed settlements V1
     * @param {string} userid - User ID
     * @param {string} fromDate - Start date
     * @param {string} toDate - End date
     * @returns {Promise<Array>} Processed settlements
     */
    async getProcessedSettlementsV1(userid, fromDate, toDate) {
        const [rows] = await db.query(
            'CALL sp_anlook_admin_get_settlements_v1(?, ?, ?)',
            [userid, fromDate, toDate]
        );
        return rows[0] || [];
    }
};

module.exports = TransactionsServices;
