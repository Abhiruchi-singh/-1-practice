const pricingRepository = require('./pricing.repository');
const subscriptionRepository = require('../subscription/subscription.repository');
const tenantRepository = require('../tenant/tenant.repository');
const razorpayService = require('../../integrations/payments/razorpay.service');
const invoiceService = require('../invoice/invoice.service');
const authRepository = require('../auth/auth.repository');
const env = require('../../config/env');

// ─────────────────────────────────────────────
// HELPER: Calculate overage cost for N units
// using tiered pricing
// ─────────────────────────────────────────────
const calculateOverageCost = (overageUnits, tiers) => {
    if (!overageUnits || overageUnits <= 0 || !tiers.length) {
        return { totalCost: 0, breakdown: [] };
    }

    let remaining = overageUnits;
    let totalCost = 0;
    const breakdown = [];

    for (const tier of tiers) {
        if (remaining <= 0) break;

        const tierCapacity = tier.tier_to !== null
            ? tier.tier_to - tier.tier_from + 1
            : Infinity;

        const unitsInTier = Math.min(remaining, tierCapacity);
        const cost = unitsInTier * Number(tier.price_per_unit);

        breakdown.push({
            tier_from: tier.tier_from,
            tier_to: tier.tier_to,
            units_in_tier: unitsInTier,
            price_per_unit: Number(tier.price_per_unit),
            cost,
            tier_label: tier.tier_to
                ? `${tier.tier_from}-${tier.tier_to} overage units`
                : `${tier.tier_from}+ overage units`,
        });

        totalCost += cost;
        remaining -= unitsInTier;
    }

    return { totalCost, breakdown };
};


const pricingService = {

    // ─────────────────────────────────────────────
    // checkServiceAccess
    // Used by other services before creating entities
    // Returns: { allowed, withinQuota, overageUnits, overageCost, breakdown }
    // ─────────────────────────────────────────────
    checkServiceAccess: async (tenantId, serviceCode, requestedQuantity = 1) => {
        const quota = await pricingRepository.getQuotaByService(tenantId, serviceCode);


        if (!quota) {
            const err = new Error(`No quota record found for service: ${serviceCode}`);
            err.statusCode = 403;
            throw err;
        }

        const effectiveLimit = quota.base_limit + quota.addon_limit;

        // -1 = unlimited
        if (effectiveLimit === -1) {
            return {
                allowed: true,
                withinQuota: true,
                overageUnits: 0,
                overageCost: 0,
                breakdown: [],
                quota,
            };
        }

        const currentUsage = quota.current_usage;
        const afterUsage = currentUsage + requestedQuantity;
        const overageUnits = Math.max(0, afterUsage - effectiveLimit);
        const withinQuota = overageUnits === 0;

        let overageCost = 0;
        let breakdown = [];

        if (overageUnits > 0) {
            const tiers = await pricingRepository.getOverageTiers(quota.plan_id, serviceCode);

            if (!tiers.length) {
                // No overage tiers defined — block access
                const err = new Error(
                    `Quota exceeded for ${serviceCode}. Limit: ${effectiveLimit}, Used: ${currentUsage}.`
                );
                err.statusCode = 402;
                err.data = { effectiveLimit, currentUsage, requestedQuantity };
                throw err;
            }

            // Calculate only the NEW overage units being added
            const previousOverage = Math.max(0, currentUsage - effectiveLimit);
            const newOverageUnits = overageUnits - previousOverage;
            ({ totalCost: overageCost, breakdown } = calculateOverageCost(newOverageUnits, tiers));
        }

        return {
            allowed: true,
            withinQuota,
            overageUnits,
            overageCost,
            breakdown,
            quota,
        };
    },


    // ─────────────────────────────────────────────
    // incrementUsage
    // Call AFTER entity is successfully created
    // ─────────────────────────────────────────────
    incrementUsage: async (tenantId, serviceCode, quantity = 1) => {
        const updatedQuota = await pricingRepository.incrementUsage(tenantId, serviceCode, quantity);

        if (!updatedQuota) {
            const err = new Error(`Failed to increment usage for ${serviceCode}`);
            err.statusCode = 500;
            throw err;
        }

        const effectiveLimit = updatedQuota.base_limit + updatedQuota.addon_limit;
        const overageUnits = Math.max(0, updatedQuota.current_usage - effectiveLimit);

        // Log overage if applicable
        if (overageUnits > 0 && effectiveLimit !== -1) {
            const tiers = await pricingRepository.getOverageTiers(updatedQuota.plan_id, serviceCode);
            const previousOverage = Math.max(0, (updatedQuota.current_usage - quantity) - effectiveLimit);
            const newOverageUnits = overageUnits - previousOverage;

            if (newOverageUnits > 0 && tiers.length) {
                const { totalCost, breakdown } = calculateOverageCost(newOverageUnits, tiers);
                const topTier = breakdown[breakdown.length - 1];

                await pricingRepository.logOverage({
                    tenantId,
                    serviceCode,
                    quantity: newOverageUnits,
                    unitPrice: topTier?.price_per_unit || 0,
                    totalCost,
                    tierLabel: topTier?.tier_label || null,
                    action: 'INCREMENT',
                });
            }
        }

        return updatedQuota;
    },


    // ─────────────────────────────────────────────
    // decrementUsage
    // Call on entity deletion / rollback
    // ─────────────────────────────────────────────
    decrementUsage: async (tenantId, serviceCode, quantity = 1) => {
        const updatedQuota = await pricingRepository.decrementUsage(tenantId, serviceCode, quantity);

        if (!updatedQuota) {
            const err = new Error(`Failed to decrement usage for ${serviceCode}`);
            err.statusCode = 500;
            throw err;
        }

        // Log reversal if the decremented units were in overage
        const effectiveLimit = updatedQuota.base_limit + updatedQuota.addon_limit;
        const prevUsage = updatedQuota.current_usage + quantity;
        const prevOverage = Math.max(0, prevUsage - effectiveLimit);
        const reversedOverage = Math.min(quantity, prevOverage);

        if (reversedOverage > 0 && effectiveLimit !== -1) {
            const tiers = await pricingRepository.getOverageTiers(updatedQuota.plan_id, serviceCode);
            if (tiers.length) {
                const { totalCost, breakdown } = calculateOverageCost(reversedOverage, tiers);
                const topTier = breakdown[breakdown.length - 1];

                await pricingRepository.logOverage({
                    tenantId,
                    serviceCode,
                    quantity: reversedOverage,
                    unitPrice: topTier?.price_per_unit || 0,
                    totalCost,
                    tierLabel: topTier?.tier_label || null,
                    action: 'DECREMENT',
                });
            }
        }

        return updatedQuota;
    },


    // ─────────────────────────────────────────────
    // getUsage
    // All entities + limits + current overage costs
    // ─────────────────────────────────────────────
    getUsage: async (tenantId) => {
        const { quotas, overageCosts } = await pricingRepository.getUsageSummary(tenantId);

        const costMap = {};
        for (const row of overageCosts) {
            costMap[row.service_code] = Number(row.accrued_cost) || 0;
        }

        const summary = quotas.map((q) => {
            const effectiveLimit = q.base_limit + q.addon_limit;
            const overageUnits = Math.max(0, q.current_usage - effectiveLimit);
            const accruedCost = costMap[q.service_code] || 0;

            return {
                service_code: q.service_code,
                plan_code: q.plan_code,
                base_limit: q.base_limit,
                addon_limit: q.addon_limit,
                effective_limit: effectiveLimit,
                current_usage: q.current_usage,
                remaining: effectiveLimit === -1 ? null : Math.max(0, effectiveLimit - q.current_usage),
                overage_units: overageUnits,
                accrued_overage_cost: accruedCost,
                billing_cycle_start: q.billing_cycle_start,
                billing_cycle_end: q.billing_cycle_end,
            };
        });

        const totalOverageCost = summary.reduce((sum, s) => sum + s.accrued_overage_cost, 0);

        return { summary, totalOverageCost };
    },


    // ─────────────────────────────────────────────
    // getLimits
    // Just the limits (no usage data)
    // ─────────────────────────────────────────────
    getLimits: async (tenantId) => {
        const quotas = await pricingRepository.getAllQuota(tenantId);

        return quotas.map((q) => ({
            service_code: q.service_code,
            base_limit: q.base_limit,
            addon_limit: q.addon_limit,
            effective_limit: q.base_limit + q.addon_limit,
        }));
    },

    getMonthlyOutStanding: async (tenantId) => {
        const overages = await pricingRepository.getOutStandingBilling(tenantId);

        let totalBillAmount = 0;

        overages.forEach(o => {
            totalBillAmount += Number(o.total_cost)
        });


        return { totalBillAmount, bill_items: overages };
    },


    // ─────────────────────────────────────────────
    // increaseAddonLimit
    // Called from addon purchase handler
    // ─────────────────────────────────────────────
    increaseAddonLimit: async (tenantId, serviceCode, extra) => {
        if (!extra || extra <= 0) {
            const err = new Error('extra must be a positive number.');
            err.statusCode = 400;
            throw err;
        }

        const result = await pricingRepository.increaseAddonLimit(tenantId, serviceCode, extra);

        if (!result.affected) {
            const err = new Error(`No active quota found for service: ${serviceCode}`);
            err.statusCode = 404;
            throw err;
        }

        return result.quota;
    },

    initializeTenantQuota: async (tenantId, planId) => {
        const quotas = await pricingRepository.initializeTenantQuota(tenantId, planId);

        return quotas;
    },

    getSubscriptionPlans: async (countryCode) => {
        const plans = await pricingRepository.getSubscriptionPlans(countryCode);
        return plans;
    },

    getSubscriptionPlanDetails: async (planId) => {
        const plan = await pricingRepository.getSubscriptionPlanDetails(planId);
        return plan;
    },
    getModuleAddonPricingById: async (subscriptionId, planId) => {
        const plan = await subscriptionRepository.getModuleAddonPricingById(subscriptionId, planId);
        return plan;
    },
    getFeatureAddonPricingById: async (subscriptionId, planId) => {
        const plan = await subscriptionRepository.getFeatureAddonPricingById(subscriptionId, planId);
        return plan;
    },

    getBillDetailsById: async (billId) => {
        const billRows = await pricingRepository.getBillDetailsById(billId);

        console.log(billRows);


        let bill = billRows[0]?.[0];
        let billItems = billRows[1];
        bill.bittItems = billItems
        return bill;
    },
    getOverageBillsByTenantId: async (billId) => {
        const billRows = await pricingRepository.getOverageBillsByTenantId(billId);
        return billRows;
    },

    addQuotaAddonByPackageId: async (tenantId, packageId) => {
        const billRows = await pricingRepository.addQuotaAddonByPackageId(tenantId, packageId);
        return billRows;
    },

    updateBillPaymentStatus: async (billId, status) => {
        const billRows = await pricingRepository.updateBillPaymentStatus(billId, status);

        await invoiceService.generateInvoice({
            tenantId: billRows.tenant_id,
            sourceType: 'BILL_PAYMENT',
            sourceId: billRows.id,
            createdBy: 1,
            sendEmail: true
        });


        return billRows;
    },

    billPyment: async (payload, currentUser, meta) => {
        // CORE-sourced tenants are billed by the Core platform; Grovit must never
        // take their money (same guard as the self-serve plan/addon buy paths).
        const tenantSource = await tenantRepository.getTenantSource(payload.tenantId);
        if (tenantSource === 'CORE') {
            const err = new Error('Billing for this account is managed on the Core platform. Payments are disabled in Grovit.');
            err.statusCode = 403;
            throw err;
        }

        const billRows = await pricingRepository.getBillDetailsById(payload.billId);
        let plan = billRows[0]?.[0];
        let billItems = billRows[1];
        plan.bittItems = billItems

        if (!plan) {
            throw new AppError('Bill not found.', 404, '04');
        }


        const amountInPaise = Math.round(Number(plan.total_amount) * 100);
        const receipt = `plan_${payload.tenantId}_${payload.billId}_${Date.now()}`;

        const order = await razorpayService.createOrder({
            amount: amountInPaise,
            currency: plan.currency_code || 'INR',
            receipt,
            notes: {
                tenantId: String(payload.tenantId),
                billId: String(payload.billId),
                billingCycle: plan.billing_cycle,
                createdBy: String(currentUser.userId),
                appName: 'GrovIT'
            }
        });

        // ✅ Save pending payment
        await subscriptionRepository.insertPendingPayment(
            {
                tenantId: payload.tenantId,
                razorpayOrderId: order.id,
                sourceType: 'BILL_PAYMENT',
                status: 'PENDING',
                metadata: {
                    ...plan,
                    tenantId: payload.tenantId,
                    billId: payload.billId,
                    billingCycle: plan.billing_cycle,
                    baseAmount: plan.total_amount,
                    currencyCode: plan.currency_code || 'INR',
                    createdBy: currentUser.userId,
                    isAdminInitiated: false
                }
            },
            meta
        );

        await authRepository.insertAuditLog({
            tenantId: payload.tenantId,
            userId: currentUser.userId,
            eventName: 'subscription.plan_purchase_pending',
            entityType: 'PENDING_PAYMENT',
            entityId: order.id,
            payloadJson: {
                razorpayOrderId: order.id,
                amount: order.amount,
                currency: order.currency,
                receipt,
                planId: plan.id
            },
            ipAddress: meta.ipAddress
        });

        const paymentUrl = `${env.razorpayIntegratedCheckoutUrl}?`
            + `name=${encodeURIComponent('Astroraaga AI Solutions')}`
            + `&email=${encodeURIComponent('info@astroraaga.com')}`
            + `&mobile=${encodeURIComponent('9168805979')}`
            + `&orderid=${encodeURIComponent(order.id)}`
            + `&amount=${encodeURIComponent(plan.total_amount)}`
            + `&currency=${encodeURIComponent('INR')}`
            + `&callback=${encodeURIComponent('https://grovit.ai/dashboard/dashboard-view')}`;

        return {
            tenantId: payload.tenantId,
            billId: payload.billId,
            billingCycle: plan.billing_cycle,
            amount: order.amount,
            currency: order.currency,
            razorpayOrderId: order.id,
            razorpayKey: env.razorpayKeyId,
            receipt: order.receipt,
            paymentUrl
        };
    },

    getModulesWithFeaturesAndPlans: async (query) => {
        const productId = query.productId ? Number(query.productId) : null;

        if (query.productId && Number.isNaN(productId)) {
            throw new AppError('Invalid productId.', 400, '01');
        }

        return pricingRepository.getModulesWithFeaturesAndPlans(productId);
    },


};

module.exports = pricingService;