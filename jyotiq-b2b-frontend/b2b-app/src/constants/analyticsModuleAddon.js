/** Session / payment-return key for Advanced Analytics module checkout. */
export const ANALYTICS_MODULE_PURCHASE_KEY = 'analytics_module';

/**
 * Advanced Analytics add-on — POST /subscriptions/:id/buy-addon-module
 * Entitlement: accessCode ADVANCE_ANALYTICS (GET /entitlements/tenants/:id/effective)
 */
export const ANALYTICS_MODULE_ADDON = {
  key: ANALYTICS_MODULE_PURCHASE_KEY,
  accessCode: 'ADVANCE_ANALYTICS',
  productId: 1,
  moduleId: 9,
  extraQty: 1,
  returnPath: '/dashboard/analytics/overview',
};
