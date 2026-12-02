/**
 * The WhatsApp send routes and the in-process functions behind them answer the same way.
 */
const express = require('express');
const request = require('supertest');

const whatsappRoutes = require('../src/modules/marketing/controllers/MarketingWhatsappController');

const app = express();
app.use(express.json());
app.use('/api/marketing/whatsapp', whatsappRoutes);

describe('executeTemplate', () => {
  const missing = { responseCode: '01', responseMessage: 'Missing required fields', response: null };

  test('route still answers 200 with the response object', async () => {
    const res = await request(app).post('/api/marketing/whatsapp/executeTemplate').send({ userid: 'A2001' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(missing);
  });

  test('in-process call returns the same object', async () => {
    await expect(whatsappRoutes.executeTemplate({ userid: 'A2001' })).resolves.toEqual(missing);
  });
});

describe('sendInstantMessage', () => {
  const missing = {
    responseCode: '01', responseMessage: 'Missing required fields: userid, secret, contact, message', response: null
  };

  test('route still answers 200 with the response object', async () => {
    const res = await request(app).post('/api/marketing/whatsapp/sendInstantMessage').send({ userid: 'A2001' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(missing);
  });

  test('in-process call returns the same object', async () => {
    await expect(whatsappRoutes.sendInstantMessage({ userid: 'A2001' })).resolves.toEqual(missing);
  });
});
