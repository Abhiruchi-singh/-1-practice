/**
 * requireUsageLimit Middleware
 * 
 * Reusable middleware that checks whether a user's usage for a specific service
 * is within their existing subscription plan's free limit (plus any purchased add-ons).
 *
 * Uses the EXISTING subscription system (EntitlementServices) to know what plan
 * the user is on, then checks the addon_service_limits table for quantity limits.
 *
 * Usage in any controller:
 *   router.post('/createTemplate', jwtAuth, requireUsageLimit('templates'), handler);
 *   router.post('/createChatbot', jwtAuth, requireUsageLimit('chatbots'), handler);
 *   router.post('/addContact',    jwtAuth, requireUsageLimit('contacts', 1), handler);
 *
 * Behavior:
 *   - If usage is WITHIN limit → calls next()
 *   - If usage is EXCEEDED   → returns responseCode '02' with add-on pricing
 *   - If no subscription     → returns responseCode '03'
 */

const SubscriptionAddonService = require('../services/Pricing/subscriptionAddonService');

/**
 * Creates a middleware that checks usage limits for a service
 * @param {string} serviceCode - The service to check (e.g. 'templates', 'chatbots')
 * @param {number} [qty=1] - Number of units being consumed in this action
 * @returns {Function} Express middleware
 */
function requireUsageLimit(serviceCode, qty = 1) {
    return async function usageLimitMiddleware(req, res, next) {
        // Must be called after jwtAuth middleware
        if (!req.user) {
            return res.status(401).json({
                responseCode: '401',
                responseMessage: 'Authentication required',
                data: null
            });
        }

        // Super admins bypass all usage checks
        if (req.user.user_type === 'super_admin') {
            return next();
        }

        // Get the userid (client code) from JWT or request body
        const userid = req.user.client_id || req.body?.userid;

        if (!userid) {
            return res.status(200).json({
                responseCode: '03',
                responseMessage: 'No organization associated with your account.',
                data: null
            });
        }

        try {
            const result = await SubscriptionAddonService.checkServiceAccess(userid, serviceCode, qty);

            if (result.status === 'ALLOWED') {
                // Attach usage info to request for the controller to use
                req.usageCheck = result;
                return next();
            }

            if (result.status === 'EXCEEDED') {
                // POSTPAID MODEL: allow the action but flag as overage.
                // NOTE: autoRecordOverage is intentionally NOT called here.
                // It must be called by the controller AFTER the action succeeds,
                // so we never bill for failed or retried requests.
                req.usageCheck = { ...result, isOverage: true };
                return next();
            }

            if (result.status === 'NO_PLAN') {
                return res.status(200).json({
                    responseCode: '03',
                    responseMessage: result.message,
                    data: null
                });
            }

            // Unknown status — allow through to avoid blocking
            next();
        } catch (error) {
            console.error(`[requireUsageLimit] Error checking ${serviceCode} for ${userid}:`, error.message);
            // On error, allow through to avoid blocking legitimate users
            next();
        }
    };
}

module.exports = requireUsageLimit;
