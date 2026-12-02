const crypto = require('crypto');
const env = require('../../config/env');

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
                external_reference: externalReference,
                notification_url: "https://grovit.ai/api/v1/paymentCapture.php",
                // Redirect URLs
                back_urls: {
                    success: "https://catalog.grovit.ai/payment-update?status=success&tenantId=40",
                    failure: "https://catalog.grovit.ai/payment-update?status=failure&tenantId=40",
                    pending: "https://catalog.grovit.ai/payment-update?status=pending&tenantId=40"
                },

                // Auto redirect after approved payment
                auto_return: "approved"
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

module.exports = {
    createPreference
};