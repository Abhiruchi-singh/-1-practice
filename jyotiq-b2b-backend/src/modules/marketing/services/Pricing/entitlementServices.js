/**
 * EntitlementServices - Node.js conversion of EntitlementServices.cs
 * Contains subscription and entitlement business logic for plans, features, trials, and add-ons.
 * SP names mapped 1:1 from C# EntitlementServices.cs
 */

const db = require('../../config/db');

const EntitlementServices = {
    /**
     * Authorize client API request
     * SP: sp_api_client_authenticate
     */
    async authorization(authHeader, ip) {
        try {
            const base64Credentials = authHeader.replace('Basic ', '').trim();
            const decodedCredentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
            const [username, password] = decodedCredentials.split(':');

            const [rows] = await db.query(
                'CALL sp_api_client_authenticate(?, ?, ?)',
                [username, password, ip]
            );
            return rows[0] || [];
        } catch (error) {
            console.error(`[${new Date().toISOString()}] authorization error - IP: ${ip}`, error.message);
            return [{ Id: '401|UnAuthorized|' }];
        }
    },

    /**
     * Check subscription status
     * SP: sp_anlook_pricing_check_subscription
     */
    async checkSubscription(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_check_subscription(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get subscription details
     * SP: sp_anlook_pricing_get_subscription_details
     */
    async getSubscriptionDetails(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_subscription_details(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get user entitlement details
     * SP: sp_anlook_pricing_get_user_entitlement
     */
    async getEntitlementDetails(userid, moduleId) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_user_entitlement(?, ?)',
            [userid, moduleId]
        );
        return rows[0] || [];
    },

    /**
     * Get user entitlement details V2
     * SP: sp_anlook_pricing_get_user_entitlement_v2
     */
    async getEntitlementDetailsV2(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_user_entitlement_v2(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all modules
     * SP: sp_anlook_pricing_get_all_modules
     */
    async getAllModules(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_all_modules(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all services
     * SP: sp_anlook_pricing_get_all_services
     */
    async getAllServices(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_all_services(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Buy subscription plan
     * SP: sp_anlook_buy_subscription_plan
     */
    async buySubscriptionPlan(userid, planid) {
        const [rows] = await db.query(
            'CALL sp_anlook_buy_subscription_plan(?, ?)',
            [userid, planid]
        );
        return rows[0] || [];
    },

    /**
     * Buy add-ons
     * SP: sp_anlook_buy_add_on_module
     */
    async buyAddOns(userid, addOns) {
        const [rows] = await db.query(
            'CALL sp_anlook_buy_add_on_module(?, ?)',
            [userid, addOns]
        );
        return rows[0] || [];
    },

    /**
     * Upgrade subscription plan
     * SP: sp_anlook_upgrade_subscription_plan
     */
    async upgradeSubscriptionPlan(userid, planid) {
        const [rows] = await db.query(
            'CALL sp_anlook_upgrade_subscription_plan(?, ?)',
            [userid, planid]
        );
        return rows[0] || [];
    },

    /**
     * Start trial plan for a user
     * Direct implementation (replaces broken sp_anlook_start_trial_plan)
     * 
     * What it does:
     *   1. Finds the user in aks_user_login by us_code (client code)
     *   2. Checks if a trial already exists in aks_subscription
     *   3. If no trial exists, inserts a 7-day trial subscription
     * 
     * @param {string} userid - Client code e.g. 'A1001'
     * @returns {Promise<Object>} { Id: 'Y'|'N', Message: string }
     */
    async startTrialPlan(userid) {
        // Step 1: Find user in legacy table
        const [users] = await db.query(
            'SELECT pk_user_id, parent_account_id FROM aks_user_login WHERE us_code = ? LIMIT 1',
            [userid]
        );

        if (!users.length) {
            console.warn(`[startTrialPlan] User not found in aks_user_login for us_code="${userid}"`);
            return { Id: 'N', Message: 'User not found in legacy system' };
        }

        const pkUserId = users[0].pk_user_id;

        // Step 2: Check if trial already taken
        const [existing] = await db.query(
            'SELECT pk_subscription_id FROM aks_subscription WHERE fk_user_id = ? AND is_trial = 1 LIMIT 1',
            [pkUserId]
        );

        if (existing.length > 0) {
            console.log(`[startTrialPlan] Trial already exists for user ${userid}`);
            return { Id: 'N', Message: 'You have already taken a trial plan' };
        }

        // Step 3: Insert 7-day trial subscription
        const [result] = await db.query(
            `INSERT INTO aks_subscription (fk_user_id, start_date, end_date, fk_plan_id, is_active, purchased_on, expired_on, remaining_days, billing_cycle, is_trial)
             VALUES (?, NOW(), (NOW() + INTERVAL 1 WEEK), 3, 1, NOW(), (NOW() + INTERVAL 1 WEEK), 7, 'Weekly', 1)`,
            [pkUserId]
        );

        console.log(`[startTrialPlan] Trial activated for user ${userid}, subscription ID: ${result.insertId}`);
        return { Id: 'Y', Message: 'Trial plan activated' };
    },

    /**
     * Cancel subscription plan
     * SP: sp_anlook_cancel_subscription_plan
     */
    async cancelSubscriptionPlan(userid, reason) {
        const [rows] = await db.query(
            'CALL sp_anlook_cancel_subscription_plan(?, ?)',
            [userid, reason]
        );
        return rows[0] || [];
    },

    /**
     * Generate payment link
     * SP: sp_anlook_generate_payment_link_v1
     */
    async generatePayinLink(userid, refId, amount, purpose) {
        const [rows] = await db.query(
            'CALL sp_anlook_generate_payment_link_v1(?, ?, ?, ?)',
            [userid, refId, amount, purpose]
        );
        return rows[0] || [];
    },

    /**
     * Get pricing plan features
     * SP: sp_anlook_pricing_get_plan_features
     */
    async getPricingPlansFeatures(userid, planId) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_plan_features(?, ?)',
            [userid, planId]
        );
        return rows[0] || [];
    },

    /**
     * Get pricing plans
     * SP: sp_anlook_pricing_get_plans
     */
    async getPricingPlans(userid, countryCode) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_plans(?, ?)',
            [userid, countryCode]
        );
        return rows[0] || [];
    },

    /**
     * Get a la carte service items
     * SP: sp_anlook_pricing_get_add_on_services
     */
    async getAlaCarteServicesItems(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_pricing_get_add_on_services(?)',
            [userid]
        );
        return rows[0] || [];
    },

    /**
     * Get all user subscriptions
     * SP: sp_anlook_get_user_subscriptions
     */
    async getAllUserSubscriptions(userid) {
        const [rows] = await db.query(
            'CALL sp_anlook_get_user_subscriptions(?)',
            [userid]
        );
        return rows[0] || [];
    },

    // =========================================================================
    // RBAC Integration Helpers
    // =========================================================================

    /**
     * Check if a user's subscription is currently active
     * Used by requireEntitlement middleware
     * 
     * Checks in order:
     *   1. Legacy SP (sp_anlook_pricing_check_subscription) — for users with legacy pricing
     *   2. RBAC fallback (rbac_clients table) — for new RBAC users without legacy records
     * 
     * @param {string} userid - Client code e.g. 'A1001'
     * @returns {Promise<{active: boolean, hasRecord: boolean}>}
     */
    async isSubscriptionActive(userid) {
        // Step 1: Try legacy SP
        try {
            const [rows] = await db.query(
                'CALL sp_anlook_pricing_check_subscription(?)',
                [userid]
            );
            console.log(`[isSubscriptionActive] Legacy SP result for ${userid}:`, JSON.stringify(rows));
            let result;
            if (Array.isArray(rows[0])) {
                result = rows[0];
            } else {
                result = rows;
            }
            if (result.length > 0 && result[0].Id === 'Y') {
                return { active: true, hasRecord: true };
            }
        } catch (error) {
            console.warn(`[isSubscriptionActive] Legacy SP failed for ${userid}:`, error.message);
        }

        // Step 2: RBAC fallback — check rbac_clients table
        try {
            const [clients] = await db.query(
                'SELECT id, subscription_tier FROM rbac_clients WHERE client_code = ? AND is_active = TRUE LIMIT 1',
                [userid]
            );
            if (clients.length > 0) {
                const tier = clients[0].subscription_tier || 'free';
                console.log(`[isSubscriptionActive] RBAC fallback for ${userid}: tier="${tier}" — treating as active`);
                return { active: true, hasRecord: true, source: 'rbac' };
            }
        } catch (rbacError) {
            console.warn(`[isSubscriptionActive] RBAC fallback failed for ${userid}:`, rbacError.message);
        }

        return { active: false, hasRecord: false };
    },

    /**
     * Check if a user's plan includes a specific module
     * Used by requireEntitlement middleware
     * @param {string} userid - Client code e.g. 'A1001'
     * @param {string} moduleName - Module name e.g. 'Whatsapp', 'Orders'
     * @returns {Promise<boolean>} true if module is entitled
     */
    async hasModuleAccess(userid, moduleName) {
        // Step 1: Try legacy SP
        try {
            const [rows] = await db.query(
                'CALL sp_anlook_pricing_get_user_entitlement(?, ?)',
                [userid, '']
            );
            console.log(`[hasModuleAccess] Raw result for ${userid}/${moduleName}:`, JSON.stringify(rows).substring(0, 300));
            let entitlements;
            if (Array.isArray(rows[0])) {
                entitlements = rows[0];
            } else {
                entitlements = rows;
            }
            const module = entitlements.find(
                e => e.module_name && e.module_name.toLowerCase() === moduleName.toLowerCase()
            );
            if (module) {
                console.log(`[hasModuleAccess] Module "${moduleName}" found:`, JSON.stringify(module));
                if (module.status === 'Y') {
                    return true; // Legacy SP confirms access
                }
                // status is not 'Y' — fall through to RBAC fallback
            }
        } catch (error) {
            console.warn(`[hasModuleAccess] Legacy SP failed for ${userid}/${moduleName}:`, error.message);
        }

        // Step 2: RBAC fallback — if user has an active rbac_clients record,
        // grant access to all modules (free tier includes everything)
        try {
            const [clients] = await db.query(
                'SELECT id FROM rbac_clients WHERE client_code = ? AND is_active = TRUE LIMIT 1',
                [userid]
            );
            if (clients.length > 0) {
                console.log(`[hasModuleAccess] RBAC fallback: granting "${moduleName}" access for ${userid}`);
                return true;
            }
        } catch (rbacError) {
            console.warn(`[hasModuleAccess] RBAC fallback failed for ${userid}/${moduleName}:`, rbacError.message);
        }

        return false;
    }
};

module.exports = EntitlementServices;
