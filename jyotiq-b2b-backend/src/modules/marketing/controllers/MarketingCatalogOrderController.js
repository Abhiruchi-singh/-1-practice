const express = require('express');
const router = express.Router();
const CatalogOrderServices = require('../services/Catalog/catalogOrderServices');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');
const razorpayUtils = require('../utils/razorpayUtils');
const whatsappUtils = require('../utils/whatsappUtils');
const commonFunction = require('../utils/commonFunction');
const CONTROLLER_NAME = 'MarketingCatalogOrderController';

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const PAYMENT_PAGE_URL = process.env.PAYMENT_PAGE_URL || 'https://astroraag.com/public/api/catalog_payment.php';

const LOG = './logs/';

// router.use(createAuthMiddleware(CONTROLLER_NAME, CatalogOrderServices.authorization));

// ════════════════════════════════════════
// GET PROVIDER SLOTS
// ════════════════════════════════════════

/**
 * POST /getProviderSlots
 * Body: { userid, provider_id, date }   date: "2026-03-15"
 */
router.post('/getProviderSlots', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Slots Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getProviderSlots', userId, ipAddress, req.body);

        const { userid, provider_id, date } = req.body;
        if (!userid || !provider_id || !date) {
            response.responseMessage = 'userid, provider_id and date are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogOrderServices.getProviderSlots(userid, provider_id, date);

        if (spRes.length > 0 && spRes[0].Id === 'N') {
            response.responseMessage = spRes[0].Message;
            return res.status(200).json(response);
        }

        // Group slots by session (Morning / Afternoon / Evening)
        const morning = spRes.filter(s => s.start_time_raw >= '05:00:00' && s.start_time_raw < '12:00:00');
        const afternoon = spRes.filter(s => s.start_time_raw >= '12:00:00' && s.start_time_raw < '17:00:00');
        const evening = spRes.filter(s => s.start_time_raw >= '17:00:00');

        response.responseCode = '00';
        response.responseMessage = 'Slots Fetched Successfully';
        response.data = { morning, afternoon, evening };
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getProviderSlots', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ════════════════════════════════════════
// CREATE ORDER
// ════════════════════════════════════════

/**
 * POST /createOrder
 * Body: {
 *   userid, contact_id, provider_id, order_type,
 *   scheduled_date?, scheduled_start?, scheduled_end?,
 *   subtotal, discount_amount?, total_amount,
 *   notes?, metadata?,
 *   items: [{ item_id, option_id, quantity, unit_price, notes }]
 * }
 */
router.post('/createOrder', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Create Order', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'createOrder', userId, ipAddress, req.body);

        let {
            userid, contact_number, provider_id, order_type,
            scheduled_date, scheduled_start, scheduled_end,
            subtotal, discount_amount, total_amount,
            notes, metadata, items,
            // ── payment fields
            contact_name, contact_email,        // for WhatsApp + payment URL
            currency = 'INR',
            wa_id,                              // WhatsApp number to send message to
            api_url, api_token                  // WhatsApp API credentials
        } = req.body;

        if (!userid || !contact_number || !provider_id || !order_type || !items?.length) {
            response.responseMessage = 'userid, contact_number, provider_id, order_type and items are required';
            return res.status(200).json(response);
        }

        if (order_type === 'appointment' && (!scheduled_date || !scheduled_start || !scheduled_end)) {
            response.responseMessage = 'scheduled_date, scheduled_start and scheduled_end are required for appointments';
            return res.status(200).json(response);
        }

        // ─── STEP 1: Create catalog order in DB ───────────────────────
        const spRes = await CatalogOrderServices.createOrder(
            userid, contact_number, provider_id, order_type,
            scheduled_date, scheduled_start, scheduled_end,
            subtotal, discount_amount, total_amount,
            notes, metadata, items
        );

        if (!spRes.length || spRes[0].Id !== 'Y') {
            response.responseMessage = spRes[0]?.Message || 'Failed to Create Order';
            return res.status(200).json(response);
        }

        const orderId = spRes[0].order_id;
        const orderRef = spRes[0].order_ref;
        const contactId = spRes[0].fk_contact_id || 0;

        // ─── STEP 2: Create Razorpay order ────────────────────────────
        // Razorpay expects amount in paise (multiply ₹ by 100)
        const amountPaise = Math.round(parseFloat(total_amount) * 100);

        let razorpayOrder = null;
        let gatewayOrderId = null;

        try {
            razorpayOrder = await razorpayUtils.createOrder(
                RAZORPAY_KEY_ID,
                RAZORPAY_KEY_SECRET,
                amountPaise,
                currency,
                orderRef,                            // receipt = our order_ref
                {
                    order_id: String(orderId),
                    contact_number: contact_number,
                    order_type: order_type
                }
            );
            gatewayOrderId = razorpayOrder.id;      // e.g. order_DaaS6LOUAASb7Y
        } catch (rzpError) {
            requestLogger.logError(CONTROLLER_NAME, 'createOrder:razorpay', userId, ipAddress, rzpError);
            // Don't fail the whole request — continue without payment link
        }

        // ─── STEP 3: Save payment record in catalog_payments ──────────
        if (gatewayOrderId) {
            await CatalogOrderServices.createPaymentRecord(
                orderId,
                contactId,
                'razorpay',
                gatewayOrderId,
                total_amount,
                currency
            );
        }

        // ─── STEP 4: Build payment URL ────────────────────────────────
        // https://astroraag.com/public/api/catalog_payment.php
        //   ?orderid=order_xxx&amount=500&name=John&mobile=+91xxx&email=x@y.com&currency=INR
        let paymentUrl = null;
        if (gatewayOrderId) {
            const params = new URLSearchParams({
                orderid: gatewayOrderId,
                amount: total_amount,
                name: contact_name || contact_number,
                mobile: `+${contact_number}`,
                email: contact_email || '',
                currency
            });
            paymentUrl = `${PAYMENT_PAGE_URL}?${params.toString()}`;
        }

         commonFunction.writeLog(LOG, 'CatalogOrder',
                `account_status_webhook result for : has_account=${paymentUrl}`);

                
         commonFunction.writeLog(LOG, 'CatalogOrder',
                `account_status_webhook result for : has_account=${wa_id}`);

                
         commonFunction.writeLog(LOG, 'CatalogOrder',
                `account_status_webhook result for : has_account=${api_token}`);

        const spCredentialsObj = await CatalogOrderServices.getWhatsappCredentials(userid, '');

        if (spCredentialsObj.length > 0) {
                const creds = spCredentialsObj[0];
                const api_url = `https://graph.facebook.com/v17.0/${creds.phone_no_id}/messages`;
                const api_token = creds.token;
                wa_id = contact_number;
                        // ─── STEP 5: Send WhatsApp message with Pay Now button ─────────
        if (wa_id && api_url && api_token && paymentUrl) {
            try {
                await sendOrderWhatsAppMessage({
                    waId: wa_id,
                    contactName: contact_name || 'Customer',
                    orderRef,
                    orderType: order_type,
                    totalAmount: total_amount,
                    currency,
                    scheduledDate: scheduled_date,
                    scheduledStart: scheduled_start,
                    paymentUrl,
                    apiUrl: api_url,
                    apiToken: api_token
                });
            } catch (waError) {
                // requestLogger.logError(CONTROLLER_NAME, 'createOrder:whatsapp', userId, ipAddress, waError);
            }
        }
        }



        // ─── STEP 6: Respond ──────────────────────────────────────────
        response.responseCode = '00';
        response.responseMessage = spRes[0].Message;
        response.data = {
            order_id: orderId,
            order_ref: orderRef,
            gateway_order_id: gatewayOrderId,
            payment_url: paymentUrl,
            amount: total_amount,
            currency
        };

        return res.status(200).json(response);

    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'createOrder', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});


// ─────────────────────────────────────────────
// HELPER: Build and send WhatsApp order message
// Sends: text summary + cta_url_button "Pay Now"
// ─────────────────────────────────────────────
async function sendOrderWhatsAppMessage({
    waId, contactName, orderRef, orderType,
    totalAmount, currency, scheduledDate, scheduledStart,
    paymentUrl, apiUrl, apiToken
}) {
    const currencySymbol = currency === 'INR' ? '₹' : currency;

    // ── Message 1: order summary text
    let summaryLines = [
        `🧾 *Order Confirmed!*`,
        ``,
        `Hi ${contactName}, your order has been placed successfully.`,
        ``,
        `📋 *Order Ref:* ${orderRef}`,
        `🛒 *Service:* ${orderType}`,
    ];

    if (scheduledDate) {
        summaryLines.push(`📅 *Date:* ${scheduledDate}`);
    }
    if (scheduledStart) {
        summaryLines.push(`🕐 *Time:* ${scheduledStart}`);
    }

    summaryLines.push(`💰 *Amount:* ${currencySymbol}${parseFloat(totalAmount).toFixed(2)}`);
    summaryLines.push(``);
    summaryLines.push(`Please complete your payment to confirm the booking.`);

    const summaryPayload = JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: waId,
        type: 'text',
        text: { body: summaryLines.join('\n'), preview_url: false }
    });

    await whatsappUtils.sendMessage(apiUrl, apiToken, summaryPayload);

    // ── 500ms gap
    await new Promise(r => setTimeout(r, 500));

    // ── Message 2: CTA URL button "Pay Now"
    const ctaPayload = JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: waId,
        type: 'interactive',
        interactive: {
            type: 'cta_url',
            body: { text: `Tap below to pay ${currencySymbol}${parseFloat(totalAmount).toFixed(2)} securely 🔒` },
            footer: { text: 'Powered by Prmoto' },
            action: {
                name: 'cta_url',
                parameters: {
                    display_text: '💳 Pay Now',
                    url: paymentUrl
                }
            }
        }
    });

    await whatsappUtils.sendMessage(apiUrl, apiToken, ctaPayload);
}


// ════════════════════════════════════════
// GET ORDERS
// ════════════════════════════════════════

/**
 * POST /getOrders
 * Body: { userid, order_type?, status?, contact_id?, from_date?, to_date? }
 */
router.post('/getOrders', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Orders Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getOrders', userId, ipAddress, req.body);

        if (!req.body?.userid) {
            response.responseMessage = 'userid is required';
            return res.status(200).json(response);
        }

        const { userid, order_type, status, contact_id, from_date, to_date } = req.body;
        const spRes = await CatalogOrderServices.getOrders(
            userid, order_type, status, contact_id, from_date, to_date
        );

        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Orders Fetched Successfully';
            response.data = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getOrders', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ════════════════════════════════════════
// GET ORDER DETAIL
// ════════════════════════════════════════

/**
 * POST /getOrderDetail
 * Body: { userid, order_id }
 */
router.post('/getOrderDetail', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Order Not Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getOrderDetail', userId, ipAddress, req.body);

        const { userid, order_id } = req.body;
        if (!userid || !order_id) {
            response.responseMessage = 'userid and order_id are required';
            return res.status(200).json(response);
        }

        const { order, items } = await CatalogOrderServices.getOrderDetail(userid, order_id);

        if (order.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Order Fetched Successfully';
            response.data = { ...order[0], items };
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getOrderDetail', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ════════════════════════════════════════
// UPDATE ORDER STATUS
// ════════════════════════════════════════

/**
 * POST /updateOrderStatus
 * Body: { userid, order_id, status, cancellation_reason? }
 * status: pending | confirmed | cancelled | completed | no_show | refunded
 */
router.post('/updateOrderStatus', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Update Order', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'updateOrderStatus', userId, ipAddress, req.body);

        const { userid, order_id, status, cancellation_reason } = req.body;
        if (!userid || !order_id || !status) {
            response.responseMessage = 'userid, order_id and status are required';
            return res.status(200).json(response);
        }

        const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed', 'no_show', 'refunded'];
        if (!validStatuses.includes(status)) {
            response.responseMessage = `Invalid status. Allowed: ${validStatuses.join(', ')}`;
            return res.status(200).json(response);
        }

        const spRes = await CatalogOrderServices.updateOrderStatus(
            userid, order_id, status, cancellation_reason
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Update Order';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'updateOrderStatus', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ════════════════════════════════════════
// INITIATE PAYMENT
// ════════════════════════════════════════

/**
 * POST /initiatePayment
 * Body: { userid, order_id, payment_gateway, gateway_order_id, amount, currency?, payment_method? }
 */
router.post('/initiatePayment', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Initiate Payment', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'initiatePayment', userId, ipAddress, req.body);

        const { userid, order_id, payment_gateway, gateway_order_id, amount, currency, payment_method } = req.body;
        if (!userid || !order_id || !payment_gateway || !gateway_order_id || !amount) {
            response.responseMessage = 'userid, order_id, payment_gateway, gateway_order_id and amount are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogOrderServices.initiatePayment(
            userid, order_id, payment_gateway,
            gateway_order_id, amount, currency, payment_method
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
            response.data = { payment_id: spRes[0].payment_id };
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Initiate Payment';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'initiatePayment', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ════════════════════════════════════════
// VERIFY PAYMENT
// ════════════════════════════════════════

/**
 * POST /verifyPayment
 * Body: { userid, gateway_order_id, gateway_payment_id, status }
 */
router.post('/verifyPayment', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Payment Verification Failed', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'verifyPayment', userId, ipAddress, req.body);

        const { userid, gateway_order_id, gateway_payment_id, status } = req.body;
        if (!userid || !gateway_order_id || !gateway_payment_id || !status) {
            response.responseMessage = 'userid, gateway_order_id, gateway_payment_id and status are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogOrderServices.verifyPayment(
            userid, gateway_order_id, gateway_payment_id, status
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
            response.data = { order_id: spRes[0].order_id };
        } else {
            response.responseMessage = spRes[0]?.Message || 'Payment Verification Failed';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'verifyPayment', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ════════════════════════════════════════
// MARK WHATSAPP NOTIFIED
// ════════════════════════════════════════

/**
 * POST /markWhatsappNotified
 * Body: { userid, order_id }
 */
router.post('/markWhatsappNotified', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'markWhatsappNotified', userId, ipAddress, req.body);

        const { userid, order_id } = req.body;
        if (!userid || !order_id) {
            response.responseMessage = 'userid and order_id are required';
            return res.status(200).json(response);
        }

        const spRes = await CatalogOrderServices.markWhatsappNotified(userid, order_id);
        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'markWhatsappNotified', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

module.exports = router;
