/**
 * SubscriptionAddonService — Add-On layer on top of the EXISTING subscription system
 *
 * This does NOT manage plans or subscriptions — your existing stored procedures
 * (sp_anlook_pricing_check_subscription, sp_anlook_pricing_get_subscription_details, etc.)
 * handle all of that.
 *
 * This service ONLY handles:
 *   - Looking up per-service free limits for the user's current plan
 *   - Tracking usage counts per service per billing cycle
 *   - Add-on pricing with bulk discounts
 *   - Add-on purchases and usage extensions
 *   - Access checks (within limit vs exceeded)
 */

const db = require('../../config/db');
const EntitlementServices = require('./entitlementServices');

const SubscriptionAddonService = {

    // =========================================================================
    // Get User's Current Plan (via existing SP system)
    // =========================================================================

    /**
     * Get the user's current plan name from the existing subscription system
     * Uses your existing SP: sp_anlook_pricing_get_subscription_details
     * Falls back to rbac_clients.subscription_tier for newly registered users
     * @param {string} userid - Client code e.g. 'A1001'
     * @returns {Promise<Object|null>} { planName, isActive, ... } or null
     */
    async getUserPlanInfo(userid) {
        try {
            // Step 1: Check rbac_clients.subscription_tier FIRST.
            // This is the source of truth — free-tier users skip the SP entirely
            // so that auto-trial Premium subscriptions don't override free limits.
            const [rows] = await db.query(
                `SELECT c.subscription_tier FROM rbac_clients c WHERE c.client_code = ? LIMIT 1`,
                [userid]
            );

            const tierMap = {
                'free': 'free',
                'basic': 'Basic',
                'standard': 'Standard',
                'premium': 'Premium',
                'advance': 'Advance',
                'advance_monthly': 'Advance',
                'advance_yearly': 'Advance'
            };

            const rbacTier = rows.length > 0 ? (rows[0].subscription_tier || 'free').toLowerCase() : 'free';
            const rbacPlanName = tierMap[rbacTier] || 'free';

            // Free-tier users: return immediately without consulting SP
            if (rbacTier === 'free') {
                return { planName: 'free', isActive: true, startDate: null, source: 'rbac' };
            }

            // Step 2: Paid tiers — try the SP for richer billing details
            try {
                const checkResult = await EntitlementServices.checkSubscription(userid);
                if (checkResult && checkResult.length > 0 && checkResult[0].Id === 'Y') {
                    const details = await EntitlementServices.getSubscriptionDetails(userid);
                    if (details && details.length > 0) {
                        const sub = details[0];

                        // If subscription is expired, fall back to rbac tier
                        const expiryDate = sub.end_date || sub.billing_cycle_end || sub.expiry_date || sub.expired_on;
                        if (expiryDate && new Date(expiryDate) < new Date()) {
                            console.log(`[SubscriptionAddonService] SP subscription expired for ${userid}, using rbac tier: ${rbacPlanName}`);
                        } else {
                            // Normalize legacy SP plan names → addon_service_limits plan_name
                            const spPlanNormMap = {
                                'premium plan': 'Premium', 'standard plan': 'Standard',
                                'basic plan': 'Basic', 'trial plan': 'free', 'trial': 'free',
                                'free plan': 'free', 'premium': 'Premium', 'standard': 'Standard',
                                'basic': 'Basic', 'free': 'free',
                                'advance': 'Advance', 'advance plan': 'Advance',
                                'advance monthly': 'Advance', 'advance yearly': 'Advance',
                            };
                            const rawPlan = (sub.plan_name || sub.fk_plan_id || '').toString().toLowerCase().trim();
                            const normalizedPlan = spPlanNormMap[rawPlan] || rbacPlanName;

                            return {
                                planName: normalizedPlan,
                                planId: sub.plan_id || sub.id,
                                isActive: true,
                                startDate: sub.start_date || sub.billing_cycle_start || sub.created_at,
                                endDate: expiryDate,
                                source: 'sp',
                                rawData: sub
                            };
                        }
                    }
                }
            } catch (spError) {
                // SP doesn't exist in this environment — fall through to rbac
            }

            // Step 3: Final fallback — use rbac tier directly
            if (rows.length === 0) {
                return { planName: 'free', isActive: true, startDate: null, source: 'default' };
            }
            return { planName: rbacPlanName, isActive: true, startDate: null, source: 'rbac_fallback', tier: rbacTier };
        } catch (error) {
            console.error(`[SubscriptionAddonService.getUserPlanInfo] Error for ${userid}:`, error.message);
            return null;
        }
    },

    // =========================================================================
    // Service Limits (linked to existing plan names)
    // =========================================================================

    /**
     * Get the free limit for a specific service under the user's current plan
     * @param {string} planName - e.g. 'Basic', 'Standard', 'Premium'
     * @param {string} serviceCode - e.g. 'templates'
     * @returns {Promise<Object>} { freeLimit, isUnlimited, serviceLabel }
     */
    async getServiceLimit(planName, serviceCode) {
        const [rows] = await db.query(
            `SELECT free_limit, service_label FROM addon_service_limits
             WHERE plan_name = ? AND service_code = ?`,
            [planName, serviceCode]
        );

        if (rows.length === 0) {
            return { freeLimit: 0, isUnlimited: false, serviceLabel: serviceCode };
        }

        return {
            freeLimit: rows[0].free_limit,
            isUnlimited: rows[0].free_limit === -1,
            serviceLabel: rows[0].service_label
        };
    },

    /**
     * Get all service limits for a plan
     * @param {string} planName
     * @returns {Promise<Array>}
     */
    async getAllServiceLimits(planName) {
        const [rows] = await db.query(
            `SELECT service_code, service_label, free_limit FROM addon_service_limits
             WHERE plan_name = ?`,
            [planName]
        );

        return rows.map(r => ({
            serviceCode: r.service_code,
            serviceLabel: r.service_label,
            freeLimit: r.free_limit,
            isUnlimited: r.free_limit === -1
        }));
    },

    /**
     * Get all configured service limits grouped by plan (for pricing page display)
     * @returns {Promise<Object>} { Basic: [...], Standard: [...], Premium: [...] }
     */
    async getAllPlansServiceLimits() {
        const [rows] = await db.query(
            `SELECT plan_name, service_code, service_label, free_limit
             FROM addon_service_limits
             ORDER BY plan_name, service_code`
        );

        const grouped = {};
        for (const row of rows) {
            if (!grouped[row.plan_name]) grouped[row.plan_name] = [];
            grouped[row.plan_name].push({
                serviceCode: row.service_code,
                serviceLabel: row.service_label,
                freeLimit: row.free_limit,
                isUnlimited: row.free_limit === -1
            });
        }
        return grouped;
    },

    // =========================================================================
    // Usage Tracking
    // =========================================================================

    /**
     * Get the billing cycle start date for the user
     * Falls back to 1st of current month if subscription dates aren't available
     * @param {Object|null} planInfo - from getUserPlanInfo()
     * @returns {string} Date string YYYY-MM-DD
     */
    _getBillingCycleStart(planInfo) {
        if (planInfo && planInfo.startDate) {
            // Use the subscription start date (local timezone)
            const d = new Date(planInfo.startDate);
            if (!isNaN(d.getTime())) {
                const year = d.getFullYear();
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            }
        }
        // Fallback: 1st of current month (local timezone, not UTC)
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}-01`;
    },

    /**
     * Get current usage count for a specific service
     * @param {string} userid
     * @param {string} serviceCode
     * @returns {Promise<Object>}
     */
    async getServiceUsage(userid, serviceCode) {
        const planInfo = await this.getUserPlanInfo(userid);

        if (!planInfo) {
            return {
                usedCount: 0, addonCount: 0, freeLimit: 0,
                isUnlimited: false, hasSubscription: false
            };
        }

        const billingStart = this._getBillingCycleStart(planInfo);
        const limit = await this.getServiceLimit(planInfo.planName, serviceCode);

        // Get current usage
        const [usageRows] = await db.query(
            `SELECT used_count, addon_count FROM addon_user_usage
             WHERE userid = ? AND service_code = ? AND billing_cycle_start = ?`,
            [userid, serviceCode, billingStart]
        );

        const usedCount = usageRows.length > 0 ? usageRows[0].used_count : 0;
        const addonCount = usageRows.length > 0 ? usageRows[0].addon_count : 0;

        return {
            usedCount,
            addonCount,
            freeLimit: limit.freeLimit,
            isUnlimited: limit.isUnlimited,
            serviceLabel: limit.serviceLabel,
            hasSubscription: true,
            planName: planInfo.planName,
            billingCycleStart: billingStart
        };
    },

    /**
     * Core access check — determines if user can use a service or needs add-ons
     * @param {string} userid
     * @param {string} serviceCode
     * @param {number} requestedQty
     * @returns {Promise<Object>}
     */
    async checkServiceAccess(userid, serviceCode, requestedQty = 1) {
        const usage = await this.getServiceUsage(userid, serviceCode);

        // No active subscription
        if (!usage.hasSubscription) {
            return {
                status: 'NO_PLAN',
                message: 'No active subscription found. Please subscribe to a plan.',
                service: serviceCode
            };
        }

        // Unlimited — always allow
        if (usage.isUnlimited) {
            return {
                status: 'ALLOWED',
                message: 'Access granted (unlimited)',
                service: serviceCode,
                serviceLabel: usage.serviceLabel,
                currentUsage: usage.usedCount,
                freeLimit: -1,
                isUnlimited: true,
                planName: usage.planName
            };
        }

        // Total allowed = free limit + purchased add-ons
        const totalAllowed = usage.freeLimit + usage.addonCount;
        const remainingAfter = totalAllowed - (usage.usedCount + requestedQty);

        // Within limit
        if (remainingAfter >= 0) {
            return {
                status: 'ALLOWED',
                message: 'Access granted',
                service: serviceCode,
                serviceLabel: usage.serviceLabel,
                currentUsage: usage.usedCount,
                freeLimit: usage.freeLimit,
                addonUnits: usage.addonCount,
                totalAllowed,
                remainingUnits: remainingAfter,
                isUnlimited: false,
                planName: usage.planName
            };
        }

        // Exceeded — calculate add-on needs
        const addonUnitsNeeded = (usage.usedCount + requestedQty) - totalAllowed;
        const addonPricing = await this.getAddonPricing(serviceCode, addonUnitsNeeded);
        const bulkOptions = await this.getBulkPricingOptions(serviceCode);
        const upgradeOptions = await this.getUpgradeOptions(usage.planName, serviceCode);

        return {
            status: 'EXCEEDED',
            message: `You've used all your free ${usage.serviceLabel}. Buy add-ons or upgrade your plan.`,
            service: serviceCode,
            serviceLabel: usage.serviceLabel,
            currentUsage: usage.usedCount,
            freeLimit: usage.freeLimit,
            addonUnits: usage.addonCount,
            totalAllowed,
            requestedQty,
            addonRequired: addonUnitsNeeded,
            planName: usage.planName,
            addonPricing: {
                unitPrice: addonPricing.unitPrice,
                totalCost: addonPricing.totalCost,
                currency: addonPricing.currency,
                pricingType: addonPricing.pricingType,
                bulkOptions
            },
            upgradeOptions
        };
    },

    /**
     * Increment usage count after a successful action
     * @param {string} userid
     * @param {string} serviceCode
     * @param {number} qty
     */
    async incrementUsage(userid, serviceCode, qty = 1) {
        const planInfo = await this.getUserPlanInfo(userid);
        if (!planInfo) {
            throw new Error('No active subscription found');
        }

        const billingStart = this._getBillingCycleStart(planInfo);

        await db.query(
            `INSERT INTO addon_user_usage
             (userid, service_code, used_count, addon_count, billing_cycle_start)
             VALUES (?, ?, ?, 0, ?)
             ON DUPLICATE KEY UPDATE
             used_count = used_count + ?,
             updated_at = NOW()`,
            [userid, serviceCode, qty, billingStart, qty]
        );
    },

    /**
     * Decrement usage for a service — called when Meta rejects a template.
     * Prevents used_count going below 0.
     * Also removes the most recent unsettled overage charge for this service+cycle
     * so the user isn't billed for a rejected submission.
     * @param {string} userid
     * @param {string} serviceCode - e.g. 'templates'
     * @param {number} qty - how many units to reverse (default 1)
     */
    async decrementUsage(userid, serviceCode, qty = 1) {
        try {
            const planInfo = await this.getUserPlanInfo(userid);
            if (!planInfo) return; // No plan = nothing to decrement

            const billingStart = this._getBillingCycleStart(planInfo);

            // Decrement usage count, floor at 0
            await db.query(
                `UPDATE addon_user_usage
                 SET used_count = GREATEST(0, used_count - ?),
                     updated_at = NOW()
                 WHERE userid = ? AND service_code = ? AND billing_cycle_start = ?`,
                [qty, userid, serviceCode, billingStart]
            );

            // Remove the most recent unsettled overage charge for this cycle
            // (if the user went over the limit and now the template is rejected, reverse the charge)
            await db.query(
                `DELETE FROM addon_overage_charges
                 WHERE userid = ? AND service_code = ? AND billing_cycle_start = ?
                   AND is_settled = 0
                 ORDER BY created_at DESC
                 LIMIT ?`,
                [userid, serviceCode, billingStart, qty]
            );

            console.log(`[SubscriptionAddonService.decrementUsage] Reversed ${qty} unit(s) for ${userid}/${serviceCode}`);
        } catch (error) {
            console.error(`[SubscriptionAddonService.decrementUsage] Error for ${userid}:`, error.message);
        }
    },


    // =========================================================================
    // Add-On Pricing
    // =========================================================================

    /**
     * Calculate add-on price for a given quantity using tiered pricing
     * @param {string} serviceCode
     * @param {number} qty
     * @returns {Promise<Object>}
     */
    async getAddonPricing(serviceCode, qty) {
        const [tiers] = await db.query(
            `SELECT pricing_type, min_qty, max_qty, unit_price, currency
             FROM addon_pricing_tiers
             WHERE service_code = ? AND is_active = 1
             ORDER BY min_qty ASC`,
            [serviceCode]
        );

        if (tiers.length === 0) {
            return { unitPrice: 0, totalCost: 0, currency: 'INR', pricingType: 'U' };
        }

        // Find the matching tier for the total quantity
        let matchedTier = tiers[tiers.length - 1]; // default to highest tier
        for (const tier of tiers) {
            if (qty >= tier.min_qty && (tier.max_qty === null || qty <= tier.max_qty)) {
                matchedTier = tier;
                break;
            }
        }

        return {
            unitPrice: parseFloat(matchedTier.unit_price),
            totalCost: parseFloat((matchedTier.unit_price * qty).toFixed(2)),
            currency: matchedTier.currency,
            pricingType: matchedTier.pricing_type
        };
    },

    /**
     * Get all bulk pricing tier options for display
     * @param {string} serviceCode
     * @returns {Promise<Array>}
     */
    async getBulkPricingOptions(serviceCode) {
        const [tiers] = await db.query(
            `SELECT min_qty, max_qty, unit_price, currency
             FROM addon_pricing_tiers
             WHERE service_code = ? AND is_active = 1
             ORDER BY min_qty ASC`,
            [serviceCode]
        );

        return tiers.map(tier => ({
            minQty: tier.min_qty,
            maxQty: tier.max_qty,
            unitPrice: parseFloat(tier.unit_price),
            currency: tier.currency,
            label: tier.max_qty
                ? `${tier.min_qty}-${tier.max_qty} units`
                : `${tier.min_qty}+ units`
        }));
    },

    /**
     * Get upgrade options — plans with higher free limits than the current plan
     * @param {string} currentPlanName
     * @param {string} serviceCode
     * @returns {Promise<Array>}
     */
    async getUpgradeOptions(currentPlanName, serviceCode) {
        // Get the current plan's free limit
        const currentLimit = await this.getServiceLimit(currentPlanName, serviceCode);

        // Get all plans' limits for this service
        const [rows] = await db.query(
            `SELECT plan_name, free_limit, service_label
             FROM addon_service_limits
             WHERE service_code = ? AND plan_name != ?
             ORDER BY free_limit DESC`,
            [serviceCode, currentPlanName]
        );

        // Only show plans with higher limits
        return rows
            .filter(r => r.free_limit === -1 || r.free_limit > currentLimit.freeLimit)
            .map(r => ({
                planName: r.plan_name,
                freeLimit: r.free_limit,
                isUnlimited: r.free_limit === -1
            }));
    },

    // =========================================================================
    // Add-On Purchases
    // =========================================================================

    /**
     * Purchase add-on units for a service
     * @param {string} userid
     * @param {string} serviceCode
     * @param {number} qty
     * @returns {Promise<Object>}
     */
    async purchaseAddon(userid, serviceCode, qty) {
        const planInfo = await this.getUserPlanInfo(userid);
        if (!planInfo) {
            throw new Error('No active subscription found. Please subscribe to a plan first.');
        }

        const pricing = await this.getAddonPricing(serviceCode, qty);
        const billingStart = this._getBillingCycleStart(planInfo);

        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();

            // Create purchase record
            const [purchaseResult] = await conn.query(
                `INSERT INTO addon_purchases
                 (userid, service_code, quantity, unit_price, total_amount, currency, status)
                 VALUES (?, ?, ?, ?, ?, ?, 'completed')`,
                [userid, serviceCode, qty, pricing.unitPrice, pricing.totalCost, pricing.currency]
            );

            // Extend the addon allowance for this billing cycle
            await conn.query(
                `INSERT INTO addon_user_usage
                 (userid, service_code, used_count, addon_count, billing_cycle_start)
                 VALUES (?, ?, 0, ?, ?)
                 ON DUPLICATE KEY UPDATE
                 addon_count = addon_count + ?,
                 updated_at = NOW()`,
                [userid, serviceCode, qty, billingStart, qty]
            );

            await conn.commit();

            return {
                purchaseId: purchaseResult.insertId,
                userid,
                serviceCode,
                quantity: qty,
                unitPrice: pricing.unitPrice,
                totalAmount: pricing.totalCost,
                currency: pricing.currency,
                status: 'completed'
            };
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    },

    /**
     * Get add-on purchase history
     * @param {string} userid
     * @returns {Promise<Array>}
     */
    async getAddonPurchaseHistory(userid) {
        const [rows] = await db.query(
            `SELECT id, service_code, quantity, unit_price,
                    total_amount, currency, status, payment_ref, created_at
             FROM addon_purchases
             WHERE userid = ?
             ORDER BY created_at DESC`,
            [userid]
        );
        return rows;
    },

    /**
     * Get full usage summary across all services for a user
     * @param {string} userid
     * @returns {Promise<Object>}
     */
    async getUserUsageSummary(userid) {
        const planInfo = await this.getUserPlanInfo(userid);

        if (!planInfo) {
            return { plan: null, services: [] };
        }

        const billingStart = this._getBillingCycleStart(planInfo);
        const limits = await this.getAllServiceLimits(planInfo.planName);

        // Get all usage records for this billing cycle
        const [usageRows] = await db.query(
            `SELECT service_code, used_count, addon_count
             FROM addon_user_usage
             WHERE userid = ? AND billing_cycle_start = ?`,
            [userid, billingStart]
        );

        const usageMap = {};
        for (const u of usageRows) {
            usageMap[u.service_code] = { usedCount: u.used_count, addonCount: u.addon_count };
        }

        const services = limits.map(lim => {
            const usage = usageMap[lim.serviceCode] || { usedCount: 0, addonCount: 0 };
            const totalAllowed = lim.isUnlimited ? -1 : lim.freeLimit + usage.addonCount;
            const remaining = lim.isUnlimited ? -1 : Math.max(0, totalAllowed - usage.usedCount);

            return {
                serviceCode: lim.serviceCode,
                serviceLabel: lim.serviceLabel,
                freeLimit: lim.freeLimit,
                isUnlimited: lim.isUnlimited,
                addonUnits: usage.addonCount,
                totalAllowed,
                usedCount: usage.usedCount,
                remaining,
                usagePercent: lim.isUnlimited ? 0 : (totalAllowed > 0
                    ? Math.round((usage.usedCount / totalAllowed) * 100)
                    : 0)
            };
        });

        return {
            plan: {
                planName: planInfo.planName,
                billingCycleStart: billingStart
            },
            services
        };
    },

    // =========================================================================
    // Postpaid Auto-Billing
    // =========================================================================

    /**
     * Auto-record an overage charge for postpaid billing.
     * Accumulates into ONE row per (userid, service_code, billing_cycle_start)
     * so the invoice stays clean — one line item per service per month.
     *
     * @param {string} userid
     * @param {string} serviceCode
     * @param {number} overageQty - how many units over the limit this action caused
     * @returns {Promise<Object>} the charge record
     */
    async autoRecordOverage(userid, serviceCode, overageQty = 1) {
        const planInfo = await this.getUserPlanInfo(userid);
        const billingStart = this._getBillingCycleStart(planInfo);

        // Get unit price for this overage quantity
        const pricing = await this.getAddonPricing(serviceCode, overageQty);
        const unitPrice = pricing.unitPrice;

        // Check if there's already an open postpaid_pending row for this cycle
        const [existing] = await db.query(
            `SELECT id, quantity, total_amount, unit_price
             FROM addon_purchases
             WHERE userid = ? AND service_code = ? AND billing_cycle_start = ? AND status = 'postpaid_pending'
             LIMIT 1`,
            [userid, serviceCode, billingStart]
        );

        if (existing.length > 0) {
            // Accumulate — recalculate total based on new cumulative quantity
            const newQty = existing[0].quantity + overageQty;
            // Re-price based on new total overage quantity (bulk tier may change)
            const newPricing = await this.getAddonPricing(serviceCode, newQty);
            const newTotal = parseFloat((newPricing.unitPrice * newQty).toFixed(2));

            await db.query(
                `UPDATE addon_purchases
                 SET quantity = ?, unit_price = ?, total_amount = ?, updated_at = NOW()
                 WHERE id = ?`,
                [newQty, newPricing.unitPrice, newTotal, existing[0].id]
            );

            return {
                id: existing[0].id,
                userid, serviceCode,
                quantity: newQty,
                unitPrice: newPricing.unitPrice,
                totalAmount: newTotal,
                currency: pricing.currency,
                billingCycleStart: billingStart,
                status: 'postpaid_pending',
                isAccumulated: true
            };
        } else {
            // First overage this cycle — insert new row
            const totalCost = parseFloat((unitPrice * overageQty).toFixed(2));

            const [result] = await db.query(
                `INSERT INTO addon_purchases
                 (userid, service_code, quantity, unit_price, total_amount, currency, status, billing_cycle_start)
                 VALUES (?, ?, ?, ?, ?, ?, 'postpaid_pending', ?)`,
                [userid, serviceCode, overageQty, unitPrice, totalCost, pricing.currency, billingStart]
            );

            return {
                id: result.insertId,
                userid, serviceCode,
                quantity: overageQty,
                unitPrice,
                totalAmount: totalCost,
                currency: pricing.currency,
                billingCycleStart: billingStart,
                status: 'postpaid_pending',
                isAccumulated: false
            };
        }
    },

    /**
     * Get all outstanding postpaid charges for a user (their current bill)
     * @param {string} userid
     * @param {string|null} billingCycleStart - filter by cycle (YYYY-MM-DD), null = all pending
     * @returns {Promise<Object>}
     */
    async getOutstandingBill(userid, billingCycleStart = null) {
        let query = `
            SELECT id, service_code, quantity, unit_price, total_amount,
                   currency, status, DATE_FORMAT(billing_cycle_start, '%Y-%m-%d') as billing_cycle_start, created_at, updated_at
            FROM addon_purchases
            WHERE userid = ? AND status = 'postpaid_pending'`;
        const params = [userid];

        if (billingCycleStart) {
            query += ` AND billing_cycle_start = ?`;
            params.push(billingCycleStart);
        }

        query += ` ORDER BY billing_cycle_start DESC, service_code ASC`;

        const [rows] = await db.query(query, params);

        const totalAmount = rows.reduce((sum, r) => sum + parseFloat(r.total_amount), 0);
        const currency = rows.length > 0 ? rows[0].currency : 'INR';

        return {
            userid,
            outstandingCharges: rows.map(r => ({
                id: r.id,
                serviceCode: r.service_code,
                quantity: r.quantity,
                unitPrice: parseFloat(r.unit_price),
                totalAmount: parseFloat(r.total_amount),
                currency: r.currency,
                billingCycleStart: r.billing_cycle_start,
                createdAt: r.created_at,
                updatedAt: r.updated_at
            })),
            totalOutstanding: parseFloat(totalAmount.toFixed(2)),
            currency,
            chargeCount: rows.length
        };
    },

    /**
     * Settle (mark as paid) all postpaid_pending charges for a user.
     * Called after payment is collected (webhook, manual, etc.)
     * @param {string} userid
     * @param {string} billingCycleStart - YYYY-MM-DD
     * @param {string|null} paymentRef - reference from payment gateway
     * @returns {Promise<Object>}
     */
    async settleBill(userid, billingCycleStart, paymentRef = null) {
        const [result] = await db.query(
            `UPDATE addon_purchases
             SET status = 'completed', payment_ref = ?, updated_at = NOW()
             WHERE userid = ? AND billing_cycle_start = ? AND status = 'postpaid_pending'`,
            [paymentRef, userid, billingCycleStart]
        );

        return {
            userid,
            billingCycleStart,
            rowsSettled: result.affectedRows,
            paymentRef,
            settledAt: new Date().toISOString()
        };
    }
};

module.exports = SubscriptionAddonService;

