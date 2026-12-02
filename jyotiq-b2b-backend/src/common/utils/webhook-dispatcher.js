// common/utils/webhook-dispatcher.js
const crypto = require('crypto');
const axios = require('axios');
const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const dispatch = async (tenantId, { serviceId, providerId, eventName, payload }) => {
  try {
    const result = await callProcedure('sp_catalog_webhook_list', [tenantId, serviceId || null]);
    const webhooks = (result[0] || []).filter(
      w => w.event_name === eventName && w.is_active
    );

    for (const wh of webhooks) {
      const body = JSON.stringify({ event: eventName, data: payload, tenantId });
      const signature = wh.secret
        ? crypto.createHmac('sha256', wh.secret).update(body).digest('hex')
        : null;

      try {
        const response = await axios.post(wh.url, body, {
          headers: {
            'Content-Type': 'application/json',
            ...(signature ? { 'X-Webhook-Signature': signature } : {})
          },
          timeout: 5000
        });

        await callProcedure('sp_catalog_webhook_log_insert', [
          wh.id, payload.id, eventName, body, 'SUCCESS', response.status,
          JSON.stringify(response.data).substring(0, 500), 1
        ]);
      } catch (err) {
        await callProcedure('sp_catalog_webhook_log_insert', [
          wh.id, payload.id, eventName, body, 'FAILED', null,
          err.message, 1
        ]);
      }
    }
  } catch (err) {
    console.error('Webhook dispatch error:', err.message);
  }
};

module.exports = { dispatch };