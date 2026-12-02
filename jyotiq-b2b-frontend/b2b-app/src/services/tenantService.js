/**
 * Tenant API Service
 * Handles business/tenant related API calls
 */

import { handleAuthError } from './authService';
import { getAuthItem } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * Register a new tenant (onboarding)
 * @param {Object} tenantData - tenantCode, tenantName, legalName, email, mobile
 * @returns {Promise} - Onboarding response data
 */
export const onboarding = async (tenantData) => {
    try {
        const token = getAuthItem("accessToken");
        console.log('🚀 Request: POST /tenants', tenantData);
        const response = await fetch(`${API_BASE_URL}/tenants`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(tenantData),
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log('📥 Response: POST /tenants', data);
        
        if (data.responseCode === "00") {
            return data;
        } else {
            throw new Error(data.responseMessage || "Onboarding failed");
        }
    } catch (error) {
        console.error("❌ Onboarding Error:", error);
        throw error;
    }
};

/**
 * Get current business/tenant account details
 * @returns {Promise} - Business account details
 */
export const getBusinessAccount = async () => {
    try {
        const token = getAuthItem("accessToken");
        console.log('🚀 Request: GET /tenants/my');
        const response = await fetch(`${API_BASE_URL}/tenants/my`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log('📥 Response: GET /tenants/my', data);
        return data;
    } catch (error) {
        console.error("❌ Get Business Account Error:", error);
        throw error;
    }
};

/**
 * Get users associated with a tenant
 * @param {number|string} tenantId 
 */
export const getTenantUsers = async (tenantId) => {
    try {
        const token = getAuthItem("accessToken");
        console.log(`🚀 Request: GET /tenants/${tenantId}/users`);
        const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/users`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: GET /tenants/${tenantId}/users`, data);
        return data;
    } catch (error) {
        console.error("❌ Get Tenant Users Error:", error);
        throw error;
    }
};

/**
 * Assign a user to a tenant
 * @param {number|string} tenantId 
 * @param {Object} assignmentData - userId, memberCode, membershipStatus, isOwner
 */
export const assignUserToTenant = async (tenantId, assignmentData) => {
    try {
        const token = getAuthItem("accessToken");
        console.log(`🚀 Request: POST /tenants/${tenantId}/users`, assignmentData);
        const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/users`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(assignmentData),
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: POST /tenants/${tenantId}/users`, data);
        return data;
    } catch (error) {
        console.error("❌ Assign User Error:", error);
        throw error;
    }
};

/**
 * Get effective entitlements for a tenant (permissions)
 * @param {number|string} tenantId 
 * @returns {Promise} - List of modules and features enabled
 */
/**
 * Get full tenant profile details
 * GET /tenants/:tenantId/details
 * @param {number|string} tenantId
 */
export const getTenantDetails = async (tenantId) => {
    try {
        const token = getAuthItem("accessToken");
        console.log(`🚀 Request: GET /tenants/${tenantId}/details`);
        const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/details`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: GET /tenants/${tenantId}/details`, data);

        if (data.responseCode === "00") {
            return data;
        }
        throw new Error(data.responseMessage || "Failed to load tenant details");
    } catch (error) {
        console.error("❌ Get Tenant Details Error:", error);
        throw error;
    }
};

/**
 * Update tenant profile
 * POST /tenants/:tenantId/update
 * @param {number|string} tenantId
 * @param {Object} payload - tenant profile fields (camelCase)
 */
export const updateTenantDetails = async (tenantId, payload) => {
    try {
        const token = getAuthItem("accessToken");
        console.log(`🚀 Request: POST /tenants/${tenantId}/update`, payload);
        const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/update`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: POST /tenants/${tenantId}/update`, data);

        if (data.responseCode === "00") {
            return data;
        }
        throw new Error(data.responseMessage || "Failed to update tenant profile");
    } catch (error) {
        console.error("❌ Update Tenant Details Error:", error);
        throw error;
    }
};

export const getEffectiveEntitlements = async (tenantId) => {
    try {
        const token = getAuthItem("accessToken");
        console.log(`🚀 Request: GET /entitlements/tenants/${tenantId}/effective`);
        const response = await fetch(`${API_BASE_URL}/entitlements/tenants/${tenantId}/effective`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: GET /entitlements/tenants/${tenantId}/effective`, data);
        return data;
    } catch (error) {
        console.error("❌ Get Entitlements Error:", error);
        throw error;
    }
};

/**
 * Get tenant operational configuration / defaults
 * GET /tenants/:tenantId/configuration
 * @param {number|string} tenantId
 */
export const getTenantConfiguration = async (tenantId) => {
    try {
        const token = getAuthItem("accessToken");
        console.log(`🚀 Request: GET /tenants/${tenantId}/configuration`);
        const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/configuration`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: GET /tenants/${tenantId}/configuration`, data);

        if (data.responseCode === "00") {
            return data;
        }
        throw new Error(data.responseMessage || "Failed to load tenant configuration");
    } catch (error) {
        console.error("❌ Get Tenant Configuration Error:", error);
        throw error;
    }
};

/**
 * Update tenant operational configuration / defaults
 * POST /tenants/:tenantId/configuration
 * @param {number|string} tenantId
 * @param {Object} payload - configuration fields (camelCase)
 */
export const updateTenantConfiguration = async (tenantId, payload) => {
    try {
        const token = getAuthItem("accessToken");
        console.log(`🚀 Request: POST /tenants/${tenantId}/configuration`, payload);
        const response = await fetch(`${API_BASE_URL}/tenants/${tenantId}/configuration`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log(`📥 Response: POST /tenants/${tenantId}/configuration`, data);

        if (data.responseCode === "00") {
            return data;
        }
        throw new Error(data.responseMessage || "Failed to update tenant configuration");
    } catch (error) {
        console.error("❌ Update Tenant Configuration Error:", error);
        throw error;
    }
};

export default {
    onboarding,
    getBusinessAccount,
    getTenantDetails,
    updateTenantDetails,
    getTenantConfiguration,
    updateTenantConfiguration,
    getTenantUsers,
    assignUserToTenant,
    getEffectiveEntitlements
};
