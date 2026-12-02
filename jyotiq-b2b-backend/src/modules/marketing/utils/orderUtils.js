/**
 * OrderUtils - NodeJS conversion of OrderUtils.cs
 * Contains utility functions for order processing
 * (order summary generation, payment link creation, MD5 hashing)
 */

const crypto = require('crypto');
const axios = require('axios');

/**
 * Create a task for Peckky integration
 * @param {string} url - The API URL
 * @param {object} payload - Request payload object
 * @param {string} sessionId - PHP Session ID
 * @returns {Promise<string>} - Response string
 */
async function createTaskPeckky(url, payload, sessionId) {
    try {
        const formData = new URLSearchParams();
        for (const [key, value] of Object.entries(payload)) {
            formData.append(key, value);
        }

        const response = await axios.post(url, formData.toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Cookie': `PHPSESSID=${sessionId};`
            }
        });

        return typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    } catch (error) {
        return error.message;
    }
}

/**
 * Generate MD5 hash of a string
 * @param {string} input - Input string to hash
 * @returns {string} - MD5 hash in lowercase hex
 */
function getMd5Hash(input) {
    return crypto.createHash('md5').update(input, 'utf8').digest('hex');
}

/**
 * Create order summary string
 * @param {string} discount - Discount amount
 * @param {string} couponCode - Coupon code used
 * @param {number} subtotal - Order subtotal
 * @param {string} couponCodeDiscount - Coupon discount amount
 * @param {string} loyaltyPointsOff - Loyalty points discount
 * @param {string} deliveryFee - Delivery fee
 * @param {string} deliveryDistance - Delivery distance
 * @param {number} taxes - Tax amount
 * @param {number} total - Order total
 * @param {string} orderId - Order ID
 * @returns {string} - Formatted order summary
 */
function createOrderSummary(discount, couponCode, subtotal, couponCodeDiscount,
    loyaltyPointsOff, deliveryFee, deliveryDistance, taxes, total, orderId) {

    let orderSummary = `🧾 **Order Summary**:\n` +
        `- 🛒 Subtotal: Rs.${subtotal.toFixed(2)}\n`;

    if (discount !== '' && parseFloat(discount) > 0) {
        orderSummary += `- 💰 Discount: Rs.${parseFloat(discount).toFixed(2)}\n`;
    }

    if (couponCode !== '') {
        orderSummary += `- 💰 Coupon Code Discount : Rs.${parseFloat(couponCodeDiscount).toFixed(2)}\n`;
    }

    if (loyaltyPointsOff !== '' && parseFloat(loyaltyPointsOff) > 0) {
        orderSummary += `- 💰 Loyalty Points Off : Rs.${parseFloat(loyaltyPointsOff).toFixed(2)}\n`;
    }

    if (deliveryFee !== '' && parseFloat(deliveryFee) > 0) {
        orderSummary += `- 🚚 Delivery Fee (${deliveryDistance}) : Rs.${parseFloat(deliveryFee).toFixed(2)}\n`;
    }

    orderSummary += `- 💰 Taxes: Rs.${taxes.toFixed(2)}\n` +
        `----------------------\n` +
        `**💵 Total: Rs.${total.toFixed(2)}**\n`;

    const orderDetailsLink = `https://catalog.anlook.com/receipt?orderid=${getMd5Hash(orderId)}`;
    orderSummary += `order details : ${orderDetailsLink}`;

    return orderSummary;
}

/**
 * Create payment link payload for WhatsApp
 * @param {string} custMobile - Customer mobile number
 * @param {string} orderSummary - Order summary text
 * @param {string} qrLink - QR code image link
 * @param {string} paymentLink - Payment URL
 * @param {boolean} actionButton - Whether to include action button (default true)
 * @returns {string} - JSON payload string
 */
function createPaymentLinkPayload(custMobile, orderSummary, qrLink, paymentLink, actionButton = true) {
    const basePayload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: custMobile,
        type: 'interactive'
    };

    const interactive = {
        type: 'cta_url',
        body: {
            text: orderSummary
        },
        action: {
            name: 'cta_url',
            parameters: {
                display_text: 'Pay Now',
                url: actionButton ? paymentLink : ''
            }
        }
    };

    // Add header with QR image if provided
    if (qrLink !== '') {
        interactive.header = {
            type: 'image',
            image: {
                link: qrLink
            }
        };
    }

    basePayload.interactive = interactive;

    return JSON.stringify(basePayload);
}

/**
 * Create a simple text message payload for WhatsApp
 * @param {string} custMobile - Customer mobile number
 * @param {string} message - Message text
 * @returns {string} - JSON payload string
 */
function createTextMessagePayload(custMobile, message) {
    const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: custMobile,
        type: 'text',
        text: {
            body: message
        }
    };

    return JSON.stringify(payload);
}

/**
 * Generate a unique order ID
 * @param {string} prefix - Prefix for the order ID
 * @returns {string} - Unique order ID
 */
function generateOrderId(prefix = 'ORD') {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `${prefix}${timestamp}${random}`.toUpperCase();
}

module.exports = {
    createTaskPeckky,
    getMd5Hash,
    createOrderSummary,
    createPaymentLinkPayload,
    createTextMessagePayload,
    generateOrderId
};
