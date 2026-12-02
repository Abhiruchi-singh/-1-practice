/** Session / payment-return key for Catalogue module checkout. */
export const CATALOG_MODULE_PURCHASE_KEY = 'catalog_module';

/**
 * Catalogue module add-on — POST /subscriptions/:id/buy-addon-module
 * Entitlement: accessCode CATALOG_MANAGEMENT (GET /entitlements/tenants/:id/effective)
 */
export const CATALOG_MODULE_ADDON = {
  key: CATALOG_MODULE_PURCHASE_KEY,
  accessCode: 'CATALOG_MANAGEMENT',
  productId: 1,
  moduleId: 8,
  extraQty: 1,
  returnPath: '/dashboard/orders/catalogue3',
};
