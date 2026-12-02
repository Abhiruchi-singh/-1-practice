/**
 * Entitlement Checking Middleware
 * Verifies that the authenticated user's organization has an active subscription
 * AND is entitled to access a specific module/feature.
 *
 * This works alongside requirePermission() for layered access control:
 *   - requirePermission() checks: "Does the user's ROLE allow this action?"
 *   - requireEntitlement() checks: "Does the org's PLAN include this feature?"
 *
 * Usage:
 *   router.post('/sendMessage', jwtAuth, requirePermission('whatsapp:create'), requireEntitlement('Whatsapp'), handler);
 *   router.post('/createOrder', jwtAuth, requirePermission('order:create'), requireEntitlement('Orders'), handler);
 *
 * Module names must match exactly what the stored procedure returns:
 *   Dashboard, Whatsapp, SMS, Email, FB, Orders, Analytics,
 *   Developers, Settings, Billing, Pos, Inventory, Support, PRStudio
 */

const EntitlementServices = require('../services/Pricing/entitlementServices');

/**
 * Creates a middleware that checks for a required module entitlement
 * @param {string} moduleName - The module name to check (e.g. 'Whatsapp', 'Orders')
 * @returns {Function} Express middleware
 */
function requireEntitlement(moduleName) {
    return async function entitlementMiddleware(req, res, next) {
        // Must be called after jwtAuth middleware
        if (!req.user) {
            return res.status(401).json({
                ResponseCode: '401',
                ResponseMessage: 'Authentication required',
                Response: null
            });
        }

        // Super admins bypass all entitlement checks
        if (req.user.user_type === 'super_admin') {
            return next();
        }

        // Get the client code (userid for the entitlement system)
        const clientCode = req.user.client_id || req.body?.userid;

        if (!clientCode) {
            return res.status(403).json({
                ResponseCode: '403',
                ResponseMessage: 'No organization associated with your account.',
                Response: null
            });
        }

        try {
            // Step 1: Check if subscription is active
            let subscription = await EntitlementServices.isSubscriptionActive(clientCode);

            // Step 2: If not active, auto-start a free trial plan
            if (!subscription.active) {
                console.log(`[requireEntitlement] No active subscription for clientCode="${clientCode}" — attempting to start trial plan`);
                try {
                    await EntitlementServices.startTrialPlan(clientCode);
                    // Re-check after trial activation
                    subscription = await EntitlementServices.isSubscriptionActive(clientCode);
                    console.log(`[requireEntitlement] Trial plan started for clientCode="${clientCode}", active now: ${subscription.active}`);
                } catch (trialError) {
                    console.warn(`[requireEntitlement] Could not start trial for clientCode="${clientCode}":`, trialError.message);
                }
            }

            // Step 3: If still not active after trial attempt → hard block
            if (!subscription.active) {
                return res.status(403).json({
                    ResponseCode: '403',
                    ResponseMessage: 'Your subscription has expired. Please renew your plan to continue using this feature.',
                    Response: null
                });
            }

            // Step 4: Check if the user's plan includes this module
            const hasAccess = await EntitlementServices.hasModuleAccess(clientCode, moduleName);

            if (!hasAccess) {
                return res.status(403).json({
                    ResponseCode: '403',
                    ResponseMessage: `Your current plan does not include the "${moduleName}" module. Please upgrade your plan.`,
                    Response: null
                });
            }

            // All checks passed — allow through
            next();
        } catch (error) {
            console.error(`[requireEntitlement] Error checking entitlement for ${clientCode}:`, error.message);
            // On error, allow through to avoid blocking legitimate users
            // due to transient DB issues
            next();
        }
    };
}

module.exports = requireEntitlement;
