/**
 * prmoto.service runs the marketing module's own code in-process: no call leaves for a prmoto host.
 */
jest.mock('../src/modules/marketing/controllers/MarketingWhatsappController', () => ({
  executeTemplate: jest.fn(async () => ({ responseCode: '00', responseMessage: 'Message Sent', response: null })),
  sendInstantMessage: jest.fn(async () => ({ responseCode: '00', responseMessage: 'Message Sent Successfully', response: null }))
}));
jest.mock('../src/modules/marketing/controllers/MarketingCampaignController', () => ({
  getContactsV1: jest.fn(async () => ({ responseCode: '00', responseMessage: 'SUCCESS', data: [{ id: 1 }], metadata: { total: 1 } }))
}));
jest.mock('../src/modules/marketing/services/User/userServices', () => ({
  register: jest.fn()
}));

const whatsapp = require('../src/modules/marketing/controllers/MarketingWhatsappController');
const campaign = require('../src/modules/marketing/controllers/MarketingCampaignController');
const UserServices = require('../src/modules/marketing/services/User/userServices');
const prmoto = require('../src/integrations/products/prmoto.service');

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn(() => { throw new Error('no network call expected'); });
});

describe('register', () => {
  test('creates the marketing account with the local sign-up procedure', async () => {
    UserServices.register.mockResolvedValue([{ Message: 'SUCCESS', Id: 'Registered', userid: 'A2001' }]);

    const result = await prmoto.register(7, '9876543210', 'owner@example.com', 'Demo', '91');

    expect(UserServices.register).toHaveBeenCalledWith({
      parentId: 7, parentAccountId: 7, mobile: '9876543210', email: 'owner@example.com', userName: 'Demo', countryCode: '91'
    });
    expect(result).toEqual({
      responseCode: '00', responseMessage: 'Registered', response: { Message: 'SUCCESS', Id: 'Registered', userid: 'A2001' }
    });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('passes the refusal message back when the procedure refuses', async () => {
    UserServices.register.mockResolvedValue([{ Message: 'FAILED', Id: 'Mobile already registered' }]);

    const result = await prmoto.register(7, '9876543210', 'owner@example.com', 'Demo');

    expect(result).toEqual({ responseCode: '01', responseMessage: 'Mobile already registered', response: null });
    expect(UserServices.register.mock.calls[0][0].countryCode).toBe('91');
  });

  test('reports a failure when the procedure returns nothing', async () => {
    UserServices.register.mockResolvedValue([]);

    const result = await prmoto.register(7, '9876543210', 'owner@example.com', 'Demo');

    expect(result.responseCode).toBe('01');
  });
});

test('executeTemplate runs the local WhatsApp template send, without the bearer token', async () => {
  const result = await prmoto.executeTemplate({
    token: '', userid: 'A2001', secret: 'N', templateName: 'review_request', templateID: 't1',
    contacts: ['919876543210'], bodyParams: ['Asha']
  });

  expect(whatsapp.executeTemplate).toHaveBeenCalledWith({
    userid: 'A2001', secret: 'N', templateName: 'review_request', templateID: 't1', languageCode: 'en',
    messaging_product: 'whatsapp', contacts: ['919876543210'], headerParams: [], bodyParams: ['Asha'],
    type: 'template', execute_type: 455
  });
  expect(result.responseCode).toBe('00');
  expect(global.fetch).not.toHaveBeenCalled();
});

test('sendMessage runs the local instant message send', async () => {
  const result = await prmoto.sendMessage('', 'A2001', 'N', '919876543210', 'Thank you for booking');

  expect(whatsapp.sendInstantMessage).toHaveBeenCalledWith({
    userid: 'A2001', secret: 'N', contact: '919876543210', message: 'Thank you for booking'
  });
  expect(result.responseCode).toBe('00');
  expect(global.fetch).not.toHaveBeenCalled();
});

test('getCustomers reads the local contact list', async () => {
  const result = await prmoto.getCustomers('A1001', 2, 25);

  expect(campaign.getContactsV1).toHaveBeenCalledWith({ userid: 'A1001', pageIndex: 2, recordPerPage: 25 });
  expect(result).toEqual({ responseCode: '00', responseMessage: 'SUCCESS', data: [{ id: 1 }], metadata: { total: 1 } });
  expect(global.fetch).not.toHaveBeenCalled();
});

test('no prmoto host is left in the client', () => {
  const source = require('fs').readFileSync(require.resolve('../src/integrations/products/prmoto.service'), 'utf8');
  expect(source).not.toMatch(/prmoto\.com/);
});
