/** Session / payment-return key for Email Marketing module checkout. */
export const EMAIL_MODULE_PURCHASE_KEY = 'email_module';

/**
 * Email Marketing module add-on — POST /subscriptions/:id/buy-addon-module
 * Entitlement: accessCode EMAIL_MARKETING (GET /entitlements/tenants/:id/effective)
 */
export const EMAIL_MODULE_ADDON = {
  key: EMAIL_MODULE_PURCHASE_KEY,
  accessCode: 'EMAIL_MARKETING',
  productId: 1,
  moduleId: 6,
  extraQty: 1,
  returnPath: '/dashboard/email/templates',
};
