const crypto = require('crypto');
const env = require('../../config/env');

const createOrder = async ({ amount, currency = 'INR', receipt, notes = {} }) => {
  const auth = Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`
    },
    body: JSON.stringify({
      amount,
      currency,
      receipt,
      notes
    })
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data?.error?.description || 'Failed to create Razorpay order.');
    error.statusCode = response.status;
    error.details = data;
    throw error;
  }

  return data;
};

const createPreference = async ({
  title,
  quantity = 1,
  unitPrice,
  externalReference,
  notificationUrl,
  currencyId = 'BRL'
}) => {

  
  const response = await fetch(
    'https://api.mercadopago.com/checkout/preferences',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.mercadoPagoToken}`
      },
      body: JSON.stringify({
        items: [
          {
            title,
            quantity,
            unit_price: Number(unitPrice),
            currency_id: currencyId
          }
        ],
        external_reference:externalReference,
        notification_url: "https://grovit.ai/api/v1/paymentCapture.php"
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(
      data?.message || 'Failed to create Mercado Pago preference.'
    );
    error.statusCode = response.status;
    error.details = data;
    throw error;
  }

  return data;
};

const verifyPaymentSignature = ({ orderId, paymentId, signature }) => {
  if (!env.razorpayKeySecret || !signature) return false;

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
  const signatureBuffer = Buffer.from(String(signature), 'utf8');

  return expectedBuffer.length === signatureBuffer.length
    && crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
};

const verifyWebhookSignature = (rawBody, signature) => {
  if (!env.razorpayWebhookSecret || !rawBody || !signature) return false;

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayWebhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
  const signatureBuffer = Buffer.from(String(signature), 'utf8');

  return expectedBuffer.length === signatureBuffer.length
    && crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
};

module.exports = {
  createOrder,
  verifyPaymentSignature,
  verifyWebhookSignature,
  createPreference
};