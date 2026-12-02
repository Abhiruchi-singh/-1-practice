/** Shared layout tokens — keep billing section heights stable across load states. */

/** Typical usage service count from GET /pricing/usage. */
export const USAGE_SKELETON_SLOT_COUNT = 10;

/**
 * Grid min-height for 10 cards: 10 rows mobile, 5 rows md (2 cols), 4 rows xl (3 cols).
 * Row 5.5rem (88px), gap 0.75rem (12px).
 */
export const USAGE_GRID_BODY_MIN_CLASS =
  'min-h-[calc(10*5.5rem+9*0.75rem)] md:min-h-[calc(5*5.5rem+4*0.75rem)] xl:min-h-[calc(4*5.5rem+3*0.75rem)]';

export const USAGE_GRID_CLASS = 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 content-start';

/** Reserve toolbar height in compact section headers while badges load. */
export const BILLING_HEADER_ACTIONS_MIN_CLASS =
  'flex flex-wrap items-center justify-end gap-1.5 min-h-[28px]';

/** Overview subscription card — stable height while entitlements load. */
export const SUBSCRIPTION_OVERVIEW_CARD_MIN_CLASS = 'min-h-[26.5rem]';

/** Current plan body — premium split panel. */
export const CURRENT_PLAN_BODY_MIN_CLASS = 'min-h-[14rem]';

/** @deprecated Merged plan + pending bills card — sections are now split. */
export const SUBSCRIPTION_AND_BILLS_MIN_CLASS = 'min-h-[18rem]';

/** @deprecated Compact plan row inside merged card. */
export const PLAN_SUBSCRIPTION_BODY_MIN_CLASS = 'min-h-[5.75rem]';

/** Pending charges: header banner + up to 2 charge cards. */
export const PENDING_CHARGES_BODY_MIN_CLASS = 'min-h-[22rem]';

/** Pending bills: compact summary strip + one bill row. */
export const PENDING_BILLS_BODY_MIN_CLASS = 'min-h-[13rem]';
