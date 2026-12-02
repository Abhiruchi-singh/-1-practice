import { deriveUserSeatBilling } from './userSeatBilling.js';

/**
 * Whether the 3-step capacity upgrade wizard should run before the legacy flow.
 * @param {object|null|undefined} pricingAccess - checkPricingAccess result
 * @param {{ requireOverage?: boolean }} [options]
 */
export function shouldShowCapacityUpgradeFlow(pricingAccess, options = {}) {
  if (!pricingAccess) return false;

  const billing = deriveUserSeatBilling(pricingAccess);
  if (!billing) return pricingAccess.allowed === false;

  if (pricingAccess.allowed === false) return true;
  if (options.requireOverage === false) return false;

  return Boolean(billing.willIncurOverage || billing.atOrOverLimit);
}
