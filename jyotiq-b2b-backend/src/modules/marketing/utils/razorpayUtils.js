/**
 * razorpayUtils.js
 * Razorpay API utility — Orders, Payments, Refunds, Verification
 */

const https   = require('https');
const crypto  = require('crypto');

const RAZORPAY_BASE_URL = 'api.razorpay.com';
const RAZORPAY_VERSION  = '/v1';

// ─────────────────────────────────────────────
// HELPER: Base64 auth header
// ─────────────────────────────────────────────
function getAuthHeader(keyId, keySecret) {
    return 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
}

// ─────────────────────────────────────────────
// HELPER: HTTPS request wrapper
// ─────────────────────────────────────────────
function razorpayRequest({ method, path, keyId, keySecret, body = null }) {
    return new Promise((resolve, reject) => {
        const payload = body ? JSON.stringify(body) : null;

        const options = {
            hostname: RAZORPAY_BASE_URL,
            port:     443,
            path:     `${RAZORPAY_VERSION}${path}`,
            method,
            headers: {
                'Authorization': getAuthHeader(keyId, keySecret),
                'Content-Type':  'application/json',
                ...(payload && { 'Content-Length': Buffer.byteLength(payload) })
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        resolve(parsed);
                    } else {
                        reject({
                            statusCode: res.statusCode,
                            error:      parsed.error || parsed,
                            raw:        data
                        });
                    }
                } catch (_) {
                    reject({ statusCode: res.statusCode, raw: data });
                }
            });
        });

        req.on('error', reject);
        if (payload) req.write(payload);
        req.end();
    });
}

// ─────────────────────────────────────────────
// ORDERS
// ─────────────────────────────────────────────

/**
 * Create a Razorpay order
 * @param {string} keyId
 * @param {string} keySecret
 * @param {number} amount       - Amount in paise (e.g. 5000 = ₹50.00)
 * @param {string} currency     - e.g. 'INR'
 * @param {string} receipt      - Your internal receipt ID
 * @param {object} notes        - Key-value metadata
 * @returns {Promise<object>}   - Razorpay order object
 *
 * Response: { id, entity, amount, currency, receipt, status, attempts, notes, created_at }
 */
async function createOrder(keyId, keySecret, amount, currency = 'INR', receipt, notes = {}) {
    return await razorpayRequest({
        method:    'POST',
        path:      '/orders',
        keyId,
        keySecret,
        body: { amount, currency, receipt, notes }
    });
}

/**
 * Fetch a Razorpay order by order ID
 * @param {string} keyId
 * @param {string} keySecret
 * @param {string} orderId      - e.g. 'order_DaaS6LOUAASb7Y'
 * @returns {Promise<object>}   - Razorpay order object
 */
async function getOrder(keyId, keySecret, orderId) {
    return await razorpayRequest({
        method:    'GET',
        path:      `/orders/${orderId}`,
        keyId,
        keySecret
    });
}

/**
 * Fetch all payments for a given order
 * @param {string} keyId
 * @param {string} keySecret
 * @param {string} orderId
 * @returns {Promise<object>}   - { entity: 'collection', count, items: [...] }
 */
async function getOrderPayments(keyId, keySecret, orderId) {
    return await razorpayRequest({
        method:    'GET',
        path:      `/orders/${orderId}/payments`,
        keyId,
        keySecret
    });
}

/**
 * Fetch all orders (with optional filters)
 * @param {string} keyId
 * @param {string} keySecret
 * @param {object} filters      - { from, to, count, skip, receipt, authorized, expand[] }
 * @returns {Promise<object>}   - { entity: 'collection', count, items: [...] }
 */
async function getOrders(keyId, keySecret, filters = {}) {
    const query = new URLSearchParams(filters).toString();
    const path  = query ? `/orders?${query}` : '/orders';
    return await razorpayRequest({ method: 'GET', path, keyId, keySecret });
}

// ─────────────────────────────────────────────
// PAYMENTS
// ─────────────────────────────────────────────

/**
 * Fetch a payment by payment ID
 * @param {string} keyId
 * @param {string} keySecret
 * @param {string} paymentId    - e.g. 'pay_DaaS6LOUAASb7Y'
 * @returns {Promise<object>}
 */
async function getPayment(keyId, keySecret, paymentId) {
    return await razorpayRequest({
        method:    'GET',
        path:      `/payments/${paymentId}`,
        keyId,
        keySecret
    });
}

/**
 * Capture a payment (only needed for manual capture flow)
 * @param {string} keyId
 * @param {string} keySecret
 * @param {string} paymentId
 * @param {number} amount       - Must match order amount in paise
 * @param {string} currency
 * @returns {Promise<object>}
 */
async function capturePayment(keyId, keySecret, paymentId, amount, currency = 'INR') {
    return await razorpayRequest({
        method:    'POST',
        path:      `/payments/${paymentId}/capture`,
        keyId,
        keySecret,
        body: { amount, currency }
    });
}

// ─────────────────────────────────────────────
// REFUNDS
// ─────────────────────────────────────────────

/**
 * Initiate a refund on a payment
 * @param {string} keyId
 * @param {string} keySecret
 * @param {string} paymentId
 * @param {number} amount       - Partial or full refund in paise (omit for full refund)
 * @param {object} notes
 * @returns {Promise<object>}
 */
async function createRefund(keyId, keySecret, paymentId, amount = null, notes = {}) {
    const body = { notes };
    if (amount) body.amount = amount;   // omit = full refund
    return await razorpayRequest({
        method:    'POST',
        path:      `/payments/${paymentId}/refund`,
        keyId,
        keySecret,
        body
    });
}

/**
 * Fetch a specific refund
 * @param {string} keyId
 * @param {string} keySecret
 * @param {string} paymentId
 * @param {string} refundId
 * @returns {Promise<object>}
 */
async function getRefund(keyId, keySecret, paymentId, refundId) {
    return await razorpayRequest({
        method:    'GET',
        path:      `/payments/${paymentId}/refunds/${refundId}`,
        keyId,
        keySecret
    });
}

// ─────────────────────────────────────────────
// SIGNATURE VERIFICATION
// Verify payment after checkout — call this in your webhook/callback
// ─────────────────────────────────────────────

/**
 * Verify Razorpay payment signature
 * @param {string} keySecret
 * @param {string} orderId      - razorpay_order_id from checkout response
 * @param {string} paymentId    - razorpay_payment_id from checkout response
 * @param {string} signature    - razorpay_signature from checkout response
 * @returns {boolean}           - true if signature is valid
 */
function verifyPaymentSignature(keySecret, orderId, paymentId, signature) {
    const body     = `${orderId}|${paymentId}`;
    const expected = crypto
        .createHmac('sha256', keySecret)
        .update(body)
        .digest('hex');
    return expected === signature;
}

/**
 * Verify Razorpay webhook signature
 * @param {string} webhookSecret    - Razorpay dashboard webhook secret
 * @param {string} rawBody          - Raw request body string (not parsed)
 * @param {string} receivedSignature - X-Razorpay-Signature header value
 * @returns {boolean}
 */
function verifyWebhookSignature(webhookSecret, rawBody, receivedSignature) {
    const expected = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');
    return expected === receivedSignature;
}

// ─────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────
module.exports = {
    // Orders
    createOrder,
    getOrder,
    getOrders,
    getOrderPayments,

    // Payments
    getPayment,
    capturePayment,

    // Refunds
    createRefund,
    getRefund,

    // Verification
    verifyPaymentSignature,
    verifyWebhookSignature
};
