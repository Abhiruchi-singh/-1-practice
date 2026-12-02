/** Session / payment-return key for SMS Marketing module checkout. */
export const SMS_MODULE_PURCHASE_KEY = 'sms_module';

/**
 * SMS Marketing module add-on — POST /subscriptions/:id/buy-addon-module
 * Entitlement: accessCode SMS_MARKETING (MODULE, GET /entitlements/tenants/:id/effective)
 */
export const SMS_MODULE_ADDON = {
  key: SMS_MODULE_PURCHASE_KEY,
  accessCode: 'SMS_MARKETING',
  /** Legacy entitlement code still present in some tenants / caches */
  accessCodeAliases: ['MESSAGE'],
  productId: 1,
  moduleId: 11,
  extraQty: 1,
  returnPath: '/dashboard/sms/templates',
};
