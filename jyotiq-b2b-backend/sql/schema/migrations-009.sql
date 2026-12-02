-- ============================================================================
-- migrations-009.sql
-- Backfill display metadata on `features` (display_category, display_group,
-- tooltip, display_order) to match the UAT catalog data.
--
-- IMPORTANT:
-- * Matches rows by (modules.module_code, features.feature_code) — NOT by id,
--   because ids differ between UAT and prod databases.
-- * Requires the columns to already exist (they were added to prod manually):
--     ALTER TABLE features
--       ADD COLUMN display_category VARCHAR(100) NULL AFTER status,
--       ADD COLUMN display_group    VARCHAR(150) NULL AFTER display_category,
--       ADD COLUMN tooltip          VARCHAR(255) NULL AFTER display_group,
--       ADD COLUMN display_order    INT NOT NULL DEFAULT 0 AFTER tooltip;
-- * Safe to re-run: UPDATEs are idempotent; features/modules that do not exist
--   in the target DB are simply not matched (0 rows affected).
-- ============================================================================

START TRANSACTION;

-- ---------------------------------------------------------------------------
-- BOOKINGS_MANAGEMENT
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'BOOKINGS_MANAGEMENT'
SET f.display_category = 'BOOKINGS', f.display_group = 'Booking Dashboard',
    f.tooltip = 'Centralized overview of all your appointments and active bookings', f.display_order = 30
WHERE f.feature_code = 'BOOKING_DASHBOARD';

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'BOOKINGS_MANAGEMENT'
SET f.display_category = 'BOOKINGS', f.display_group = 'Calendar & Slot Management',
    f.tooltip = 'Complete control over your availability and time slots', f.display_order = 10
WHERE f.feature_code IN ('BOOKING_CALENDER', 'SLOT_MANAGEMENT');

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'BOOKINGS_MANAGEMENT'
SET f.display_category = 'BOOKINGS', f.display_group = 'Live Sessions & Meetings',
    f.tooltip = 'Seamlessly create sessions and auto-generate meeting links', f.display_order = 20
WHERE f.feature_code IN ('LIVE_SESSION', 'SESSION_DETAILS', 'NEW_SESSION', 'MEETING_LINK');

-- ---------------------------------------------------------------------------
-- WHATSAPP_MARKETING
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'WHATSAPP_MARKETING'
SET f.display_category = 'WHATSAPP', f.display_group = 'Template Management',
    f.tooltip = 'Build reusable message templates with custom footer options', f.display_order = 80
WHERE f.feature_code IN ('CREATE_TEMPLATE', 'TEMPLATE_LIST');

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'WHATSAPP_MARKETING'
SET f.display_category = 'WHATSAPP', f.display_group = 'Campaigns & Analytics',
    f.tooltip = 'Launch targeted campaigns and track message delivery in real-time', f.display_order = 70
WHERE f.feature_code IN ('CREATE_CAMPAIGN', 'CAMPAIGN_LIST', 'CAMPAIGN_LOGS', 'MESSAGE_LOGS');

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'WHATSAPP_MARKETING'
SET f.display_category = 'WHATSAPP', f.display_group = 'Branding & Tools',
    f.tooltip = 'Custom QR codes and review card watermarks for brand visibility', f.display_order = 90
WHERE f.feature_code IN ('TEMPLATE_FOOTER_EDIT', 'REVIEW_CARD_WATERMARK', 'QR_CODES');

-- ---------------------------------------------------------------------------
-- CATALOG_MANAGEMENT
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'CATALOG_MANAGEMENT'
SET f.display_category = 'CATALOG', f.display_group = 'Interactive Catalogue Builder',
    f.tooltip = 'Design, customize, and manage beautiful product or service catalogues to showcase your offerings',
    f.display_order = 60
WHERE f.feature_code IN ('CATALOG_MANAGEMENT', 'CATALOG_OFFERS');

-- ---------------------------------------------------------------------------
-- CRM
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'CRM'
SET f.display_category = 'CRM', f.display_group = 'Contact Management & Chat',
    f.tooltip = 'Manage your client directory and communicate via direct chat', f.display_order = 50
WHERE f.feature_code = 'CRM_CLIENTS_CHAT';

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'CRM'
SET f.display_category = 'CRM', f.display_group = 'Smart Lead Search & Discovery',
    f.tooltip = 'Discover new contacts by filtering based on location, radius, and business type', f.display_order = 40
WHERE f.feature_code IN ('CRM_CONTACT_MANAGEMENT', 'CRM_NEW_CONTACTS');

-- ---------------------------------------------------------------------------
-- CONTENT_MANAGEMENT
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'CONTENT_MANAGEMENT'
SET f.display_category = 'CONTENT STUDIO', f.display_group = 'Content Dashboard & Library',
    f.tooltip = 'Organize, store, and manage all your digital assets and media in one secure hub', f.display_order = 130
WHERE f.feature_code IN ('CONTENT_DASHBOARD', 'CONTENT_LIBRARY', 'CONTENT_PERFORMANCE');

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'CONTENT_MANAGEMENT'
SET f.display_category = 'CONTENT STUDIO', f.display_group = 'Rich Content Editor',
    f.tooltip = 'Built-in design tools to create, tweak, and perfect your marketing materials', f.display_order = 140
WHERE f.feature_code = 'CONTENT_EDITOR';

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'CONTENT_MANAGEMENT'
SET f.display_category = 'CONTENT STUDIO', f.display_group = 'Content Distribution',
    f.tooltip = 'Deploy and distribute your approved content across multiple channels with a single click', f.display_order = 150
WHERE f.feature_code = 'CONTENT_DISTRIBUTION';

-- ---------------------------------------------------------------------------
-- REVIEWS_MANAGEMENT
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'REVIEWS_MANAGEMENT'
SET f.display_category = 'REVIEWS & REPUTATION', f.display_group = 'Review Dashboard & Management',
    f.tooltip = 'A centralized hub to monitor, track, and respond to all your customer feedback', f.display_order = 100
WHERE f.feature_code IN ('REVIEW_DASHBOARD', 'REVIEWS_MANAGEMENT');

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'REVIEWS_MANAGEMENT'
SET f.display_category = 'REVIEWS & REPUTATION', f.display_group = 'Automated Review Requests',
    f.tooltip = 'Seamlessly trigger automated feedback requests post-service to build your online reputation', f.display_order = 110
WHERE f.feature_code = 'REQUEST_REVIEW';

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'REVIEWS_MANAGEMENT'
SET f.display_category = 'REVIEWS & REPUTATION', f.display_group = 'Review Sharing',
    f.tooltip = 'Easily broadcast positive customer reviews across your social channels to build trust', f.display_order = 120
WHERE f.feature_code = 'REVIEW_SHARING';

-- ---------------------------------------------------------------------------
-- INFLUENCER
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'INFLUENCER'
SET f.display_category = 'INFLUENCER', f.display_group = 'Referral Management',
    f.tooltip = 'Generate and track unique referral codes for your influencer partners', f.display_order = 160
WHERE f.feature_code = 'INFLUENCER_REFERRAL_CODE';

-- ---------------------------------------------------------------------------
-- SMS_MARKETING
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'SMS_MARKETING'
SET f.display_category = 'SMS & EMAIL', f.display_group = 'Campaigns & Logs',
    f.tooltip = 'Create, schedule, and track the delivery of your marketing campaigns', f.display_order = 220
WHERE f.feature_code = 'SMS_EMAIL_CAMPAIGNS';

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'SMS_MARKETING'
SET f.display_category = 'SMS & EMAIL', f.display_group = 'Template Builder',
    f.tooltip = 'Design and save reusable templates for faster outreach', f.display_order = 230
WHERE f.feature_code = 'SMS_EMAIL_TEMPLATES';

-- ---------------------------------------------------------------------------
-- INSTAGRAM (values present in UAT)
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'INSTAGRAM'
SET f.display_category = 'INSTAGRAM', f.display_group = 'DM, Comment & Story Automations',
    f.tooltip = 'Automatically trigger personalized replies and direct messages for Posts, Reels, and Story mentions',
    f.display_order = 200
WHERE f.feature_code = 'IG_DM_AUTOMATIONS';

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'INSTAGRAM'
SET f.display_category = 'INSTAGRAM', f.display_group = 'Content & Ads Sync',
    f.tooltip = 'Manage your social posts and integrate Click-to-WhatsApp ads', f.display_order = 210
WHERE f.feature_code = 'IG_ADS_SYNC';

-- ---------------------------------------------------------------------------
-- AI_CALLING / WHATSAPP_AUTO (exist in UAT; no-op if module absent in prod)
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'AI_CALLING'
SET f.display_category = 'AI CALLING', f.display_group = 'AI Voice Calling',
    f.tooltip = 'Automated AI voice calls with human-like interactions.', f.display_order = 1
WHERE f.feature_code = 'AI_VOICE_CALLING';

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'WHATSAPP_AUTO'
SET f.display_category = 'WHATSAPP', f.display_group = 'Intelligent Bot Automation',
    f.tooltip = 'Automate WhatsApp replies with intelligent chatbots.', f.display_order = 3
WHERE f.feature_code = 'WA_BOT_AUTO';

-- ---------------------------------------------------------------------------
-- OPTIONAL: prod-only features that do NOT exist in UAT.
-- Grouped under the same display categories UAT uses for these modules.
-- Review/remove if the frontend should hide them instead.
-- ---------------------------------------------------------------------------
UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'SMS_MARKETING'
SET f.display_category = 'SMS & EMAIL', f.display_group = 'Campaigns & Logs',
    f.tooltip = 'Create, schedule, and track the delivery of your marketing campaigns', f.display_order = 220
WHERE f.feature_code IN ('SMS_CAMPAIGN_LIST', 'SMS_CAMPAIGN_LOGS', 'SMS_CREATE_CAMPAIGN', 'SMS_MESSAGE_LOGS')
  AND f.display_category IS NULL;

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'SMS_MARKETING'
SET f.display_category = 'SMS & EMAIL', f.display_group = 'Template Builder',
    f.tooltip = 'Design and save reusable templates for faster outreach', f.display_order = 230
WHERE f.feature_code IN ('SMS_CREATE_TEMPLATE', 'SMS_TEMPLATE_LIST')
  AND f.display_category IS NULL;

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'INSTAGRAM'
SET f.display_category = 'INSTAGRAM', f.display_group = 'DM, Comment & Story Automations',
    f.tooltip = 'Automatically trigger personalized replies and direct messages for Posts, Reels, and Story mentions',
    f.display_order = 200
WHERE f.feature_code IN ('INSTAGRAM_DMS', 'INSTAGRAM_COMMENTS', 'INSTAGRAM_AUTOMATIONS')
  AND f.display_category IS NULL;

UPDATE features f JOIN modules m ON m.id = f.module_id AND m.module_code = 'INSTAGRAM'
SET f.display_category = 'INSTAGRAM', f.display_group = 'Content & Ads Sync',
    f.tooltip = 'Manage your social posts and integrate Click-to-WhatsApp ads', f.display_order = 210
WHERE f.feature_code IN ('INSTAGRAM_POSTS', 'INSTAGRAM_REELS', 'INSTAGRAM_STORIES', 'INSTAGRAM_CTWA')
  AND f.display_category IS NULL;

COMMIT;

-- ---------------------------------------------------------------------------
-- Verification: should return 0 rows once everything is backfilled
-- ---------------------------------------------------------------------------
-- SELECT f.id, f.feature_code, m.module_code
-- FROM features f JOIN modules m ON m.id = f.module_id
-- WHERE f.display_category IS NULL;
