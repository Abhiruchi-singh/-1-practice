/**
 * Marketing module routes
 * Base mount: /api/marketing
 *
 * All grovit-marketing-api controllers live here.
 * Request/response bodies and handler logic are unchanged;
 * only the URL prefix changed to /api/marketing/<area>/...
 */
const express = require('express');

const router = express.Router();

// Phase 1
router.use('/whatsapp', require('./controllers/MarketingWhatsappController'));
router.use('/sms', require('./controllers/MarketingSmsController'));
router.use('/email', require('./controllers/MarketingEmailController'));
router.use('/account', require('./controllers/MarketingAccountController'));
// Task #46: Campaign Wizard Drafts — support both /campaign-drafts and /campaign/drafts aliases
router.use(['/campaign-drafts', '/campaign/drafts', '/v1.0/campaign-drafts', '/v1.0/campaign/drafts'], require('./controllers/campaignDraftController'));
router.use('/campaign', require('./controllers/MarketingCampaignController'));

// Remaining controllers
router.use('/auth', require('./controllers/MarketingAuthController'));
router.use('/user', require('./controllers/MarketingUserController'));

// Task #54: Save Unknown Chat Contact
router.use(['/chat', '/v1.0/chat'], require('./controllers/MarketingChatContactController'));
router.use('/admin', require('./controllers/MarketingAdminController'));
router.use('/superadmin', require('./controllers/MarketingSuperAdminController'));
router.use('/transactions', require('./controllers/MarketingTransactionsController'));
router.use('/marketing', require('./controllers/MarketingCoreController'));
router.use('/contact', require('./controllers/MarketingContactController'));
router.use('/doordash', require('./controllers/MarketingDoordashController'));
router.use('/entitlement', require('./controllers/MarketingEntitlementController'));
router.use('/inventory', require('./controllers/MarketingInventoryController'));
router.use('/lead-management', require('./controllers/MarketingLeadManagementController'));
router.use('/notification', require('./controllers/MarketingNotificationController'));
router.use('/order', require('./controllers/MarketingOrderController'));
router.use('/catalog', require('./controllers/MarketingCatalogController'));
router.use('/catalog-order', require('./controllers/MarketingCatalogOrderController'));
router.use('/chatbot', require('./controllers/MarketingChatbotController'));
router.use('/subscription', require('./controllers/MarketingSubscriptionController'));
router.use('/meta', require('./controllers/MarketingMetaController'));

module.exports = router;
