/**
 * Subscription API Service
 * Handles fetching subscription data from the backend
 */

import { handleAuthError } from './authService';
import { getAuthItem } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * Fetch active subscription for a tenant
 * @param {number|string} tenantId - The ID of the tenant
 * @returns {Promise} - Active subscription data
 */
export const getActiveSubscription = async (tenantId) => {
    try {
        // Auto-resolve tenantId from stored business info if not passed
        let resolvedId = tenantId;
        if (!resolvedId) {
            const business = JSON.parse(getAuthItem('business') || 'null');
            resolvedId = business?.id;
        }

        if (!resolvedId) {
            console.warn('⚠️ getActiveSubscription: No tenant ID available.');
            return null;
        }

        const token = getAuthItem('accessToken');
        console.log(`🚀 Request: GET /subscriptions/tenants/${resolvedId}/active`);
        const response = await fetch(`${API_BASE_URL}/subscriptions/tenants/${resolvedId}/active`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log('📥 Response: /subscriptions/tenants/active', data);

        if (data.responseCode === '00') {
            return data;
        } else {
            console.warn('⚠️ No active subscription or API error:', data);
            return null;
        }
    } catch (error) {
        console.error('❌ Error fetching active subscription:', error);
        throw error;
    }
};

/**
 * Buy a subscription plan
 * @param {Object} planDetails - tenantId, planId, billingCycle
 */
export const buyPlan = async (planDetails) => {
    try {
        const token = getAuthItem("accessToken");
        console.log("🚀 Request: POST /subscriptions/buy-plan", planDetails);
        const response = await fetch(`${API_BASE_URL}/subscriptions/buy-plan`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(planDetails),
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log("📥 Response: /subscriptions/buy-plan", data);
        return data;
    } catch (error) {
        console.error("❌ Buy Plan Error:", error);
        throw error;
    }
};

/**
 * Buy an add-on feature (e.g. template footer customization)
 * @param {number|string} subscriptionId
 * @param {Object} addonDetails - tenantId, subscriptionId, productId, featureId, extraQty, startsAt, endsAt, redirectUrl
 */
export const buyAddonFeature = async (subscriptionId, addonDetails) => {
    try {
        const token = getAuthItem('accessToken');
        console.log(`🚀 Request: POST /subscriptions/${subscriptionId}/buy-addon-feature`, addonDetails);
        const response = await fetch(`${API_BASE_URL}/subscriptions/${subscriptionId}/buy-addon-feature`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(addonDetails),
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: /subscriptions/${subscriptionId}/buy-addon-feature`, data);
        return data;
    } catch (error) {
        console.error('❌ Buy Addon Feature Error:', error);
        throw error;
    }
};

/**
 * Buy an add-on module separately
 * @param {number|string} subscriptionId - The ID of the subscription
 * @param {Object} addonDetails - tenantId, productId, moduleId, addonName, extraQty, amount, currencyCode, startsAt, endsAt
 */
export const buyAddonModule = async (subscriptionId, addonDetails) => {
    try {
        const token = getAuthItem("accessToken");
        console.log(`🚀 Request: POST /subscriptions/${subscriptionId}/buy-addon-module`, addonDetails);
        const response = await fetch(`${API_BASE_URL}/subscriptions/${subscriptionId}/buy-addon-module`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(addonDetails),
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: /subscriptions/${subscriptionId}/buy-addon-module`, data);
        return data;
    } catch (error) {
        console.error("❌ Buy Addon Error:", error);
        throw error;
    }
};

/**
 * Fetch subscription plans with pricing breakdown (discount, tax, total).
 * GET /pricing/getSubscriptionPlans?countryCode=IN
 * @param {string} [countryCode]
 * @returns {Promise<{ responseCode: string, data: Array }>}
 */
export const getSubscriptionPlans = async (countryCode = 'IN') => {
    try {
        const code = String(countryCode || 'IN').toUpperCase();
        console.log(`🚀 Request: GET /pricing/getSubscriptionPlans?countryCode=${code}`);
        const response = await fetch(
            `${API_BASE_URL}/pricing/getSubscriptionPlans?countryCode=${encodeURIComponent(code)}`,
            {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            },
        );

        const data = await response.json();
        console.log('📥 Response: /pricing/getSubscriptionPlans', data);

        if (!response.ok || data.responseCode !== '00') {
            throw new Error(data?.responseMessage || 'Failed to load subscription pricing.');
        }

        return data;
    } catch (error) {
        console.error('❌ Error fetching subscription plans pricing:', error);
        throw error;
    }
};

/**
 * Fetch all available subscription plans
 * @returns {Promise} - List of plans
 */
export const getPlans = async () => {
    try {
        const token = getAuthItem("accessToken");
        console.log("🚀 Request: GET /catalog/getAllPlans");
        const response = await fetch(`${API_BASE_URL}/catalog/getAllPlans`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log("📥 Response: /catalog/getAllPlans", data);
        return data;
    } catch (error) {
        console.error("❌ Error fetching plans:", error);
        throw error;
    }
};

/**
 * Fetch all available modules and features
 * @returns {Promise} - List of modules and their features
 */
export const getModulesAndFeatures = async () => {
    try {
        const token = getAuthItem("accessToken");
        console.log("🚀 Request: GET /addons/modules-features");
        const response = await fetch(`${API_BASE_URL}/addons/modules-features`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log("📥 Response: /addons/modules-features", data);
        return data;
    } catch (error) {
        console.error("❌ Error fetching modules and features:", error);
        throw error;
    }
};

/**
 * Fetch add-on modules not already included in a tenant's subscription plan.
 * GET /addons/subscriptions/:subscriptionId/modules
 * @param {number|string} subscriptionId
 * @returns {Promise<{ responseCode: string, data: Array }>}
 */
export const getAddonModulesBySubscription = async (subscriptionId) => {
    try {
        const token = getAuthItem('accessToken');
        console.log(`🚀 Request: GET /addons/subscriptions/${subscriptionId}/modules`);
        const response = await fetch(
            `${API_BASE_URL}/addons/subscriptions/${subscriptionId}/modules`,
            {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            },
        );

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: /addons/subscriptions/${subscriptionId}/modules`, data);
        return data;
    } catch (error) {
        console.error('❌ Error fetching subscription addon modules:', error);
        throw error;
    }
};

export default {
    getActiveSubscription,
    buyPlan,
    buyAddonFeature,
    buyAddonModule,
    getPlans,
    getSubscriptionPlans,
    getModulesAndFeatures,
    getAddonModulesBySubscription,
};
