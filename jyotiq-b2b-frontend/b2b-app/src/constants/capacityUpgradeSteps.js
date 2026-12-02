/** @typedef {'plan' | 'quota' | 'overage'} CapacityUpgradeStepId */

export const CAPACITY_UPGRADE_STEPS = /** @type {const} */ ({
  PLAN: 'plan',
  QUOTA: 'quota',
  OVERAGE: 'overage',
});

/** @type {CapacityUpgradeStepId[]} */
export const CAPACITY_UPGRADE_STEP_ORDER = [
  CAPACITY_UPGRADE_STEPS.PLAN,
  CAPACITY_UPGRADE_STEPS.QUOTA,
  CAPACITY_UPGRADE_STEPS.OVERAGE,
];

export const CAPACITY_UPGRADE_FLOW_VERSION = '1';
