/**
 * Shared live-preview rail width for email create template and email campaign.
 * Scales with viewport; capped so the form column keeps room on large displays.
 */
export const EMAIL_PREVIEW_RAIL_WIDTH_CLASS = [
  'w-[clamp(300px,34vw,520px)]',
  'min-w-[300px]',
  'max-w-[min(40vw,520px)]',
  '2xl:w-[clamp(340px,32vw,520px)]',
].join(' ');

/** Full aside rail on create-template page (responsive stack on small screens). */
export const EMAIL_CREATE_PREVIEW_RAIL_CLASS = [
  'order-2 flex w-full shrink-0 flex-col overflow-hidden',
  'border-t border-[#e9edef] bg-[#f8fafc]',
  'h-[min(480px,58dvh)] min-h-[360px]',
  'xl:order-none xl:h-full xl:min-h-0',
  'xl:border-l xl:border-t-0',
  EMAIL_PREVIEW_RAIL_WIDTH_CLASS,
  'xl:max-h-none',
].join(' ');

/** Side-by-side campaign wizard preview column (always desktop split). */
export const EMAIL_CAMPAIGN_PREVIEW_RAIL_CLASS = [
  'flex h-full min-h-0 shrink-0 flex-col overflow-hidden',
  'border-l border-[#e9edef] bg-[#f8fafc]',
  EMAIL_PREVIEW_RAIL_WIDTH_CLASS,
].join(' ');
