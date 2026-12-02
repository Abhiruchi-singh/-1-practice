const mockExecute = jest.fn();
const mockConfig = jest.fn();
jest.mock('../src/modules/product-catalog/catalog.repository', () => ({ getBookingCommunicationConfig: (...a) => mockConfig(...a) }));
jest.mock('../src/integrations/products/prmoto.service', () => ({ executeTemplate: (...a) => mockExecute(...a) }));
jest.mock('../src/infrastructure/database/transaction-manager', () => ({ withTransaction: async fn => fn({}) }));
jest.mock('../src/modules/auth/auth.repository', () => ({}));
jest.mock('../src/integrations/payments/razorpay.service', () => ({}));
jest.mock('../src/integrations/payments/mercado-pago.service', () => ({}));
jest.mock('../src/common/utils/webhook-dispatcher', () => ({}));
jest.mock('../src/modules/subscription/subscription.repository', () => ({}));
jest.mock('../src/modules/influencer/influencer.repository', () => ({}));
jest.mock('../src/modules/influencer/influencer.service', () => ({}));
jest.mock('../src/modules/slot-management/slot.service', () => ({}));
const { rescheduleBooking } = require('../src/modules/product-catalog/catalog.service');

test('rescheduleBooking sends each slot its own date and time', async () => {
  mockConfig.mockResolvedValue({ user_id: 'u', template_name: 't', template_id: 'i' });
  mockExecute.mockResolvedValue({ ok: true });
  await rescheduleBooking({
    tenantId: 12, mobileNumber: '999', customer_name: 'Asha', advisor_name: 'Dr A',
    first_slot_date: 'D1', first_slot_time: 'T1', second_slot_date: 'D2', second_slot_time: 'T2', third_slot_date: 'D3', third_slot_time: 'T3',
  });
  expect(mockExecute.mock.calls[0][0].bodyParams).toEqual(['Asha', 'Dr A', 'D1', 'T1', 'D2', 'T2', 'D3', 'T3']);
});
