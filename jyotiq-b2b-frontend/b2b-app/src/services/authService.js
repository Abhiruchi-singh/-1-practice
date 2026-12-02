/**
 * Auth API Service
 * Handles authentication related API calls
 */

import {
    clearAuthSession,
    getAuthItem,
    removeAuthItem,
    setAuthItem,
} from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * Handle authentication errors (e.g. 401 Unauthorized)
 * @param {Response} response 
 * @returns {boolean} - true if error handled
 */
export const handleAuthError = (response) => {
    if (response.status === 401) {
        console.warn("⚠️ Session expired, redirecting to login...");
        clearAuthSession();
        window.location.href = "/login";
        return true;
    }
    return false;
};

/**
 * Login user
 * @param {Object} credentials - email, password
 * @returns {Promise} - Login response data
 */
export const login = async (credentials) => {
    try {
        // Clear stale data immediately before fetching fresh session
        removeAuthItem('entitlements');
        removeAuthItem('subscriptionStatus');
        removeAuthItem('business');
        removeAuthItem('karmeq_id');

        console.log("🚀 Request: POST /auth/login", credentials);
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(credentials),
        });

        const data = await response.json();
        console.log("📥 Response: /auth/login", data);
        
        if (data.responseCode === "00") {
            await finishLogin(data.data);
            return data;
        } else {
            throw apiError(data, "Login failed");
        }
    } catch (error) {
        console.error("❌ Login Error:", error);
        throw error;
    }
};

/**
 * Stores the session and loads business + entitlements.
 * Shared by password login and "Continue with Finance" (same response shape).
 * @param {Object} loginData - data.data from /auth/login or /auth/core/exchange
 */
const finishLogin = async (loginData) => {
            const token = loginData.accessToken;
            setAuthItem("accessToken", token);
            setAuthItem("user", JSON.stringify(loginData.user));
            
            // Store karmeq_id for Booking module if present
            if (loginData.user?.karmeq_id) {
                setAuthItem("karmeq_id", loginData.user.karmeq_id);
            }

            // Chain fetches: Tenant -> Entitlements
            try {
                // 1. Fetch Tenant/Business details
                console.log("🚀 Request: GET /tenants/my");
                const tenantResponse = await fetch(`${API_BASE_URL}/tenants/my`, {
                    method: "GET",
                    headers: { "Authorization": `Bearer ${token}` },
                });
                const tenantData = await tenantResponse.json();
                console.log("📥 Response: /tenants/my", tenantData);
                
                if (tenantData.responseCode === "00" && tenantData.data) {
                    const businessInfo = Array.isArray(tenantData.data) ? tenantData.data[0] : tenantData.data;
                    
                    if (businessInfo && businessInfo.id) {
                        setAuthItem("business", JSON.stringify(businessInfo));
                        
                        // 2. Fetch Effective Entitlements using the Tenant ID
                        console.log(`🚀 Request: GET /entitlements/tenants/${businessInfo.id}/effective`);
                        const entResponse = await fetch(`${API_BASE_URL}/entitlements/tenants/${businessInfo.id}/effective`, {
                            method: "GET",
                            headers: { "Authorization": `Bearer ${token}` },
                        });
                        const entData = await entResponse.json();
                        console.log("📥 Response: /entitlements/effective", entData);
                        
                        if (entData.responseCode === "00") {
                            setAuthItem("entitlements", JSON.stringify(entData.data.entitlements || []));
                        } else if (entData.responseCode === "04") {
                            setAuthItem("entitlements", JSON.stringify([]));
                            setAuthItem("subscriptionStatus", "INACTIVE");
                        }
                    } else {
                        console.warn("⚠️ No valid business ID found in tenant response.");
                    }
                }
            } catch (postLoginError) {
                console.error("⚠️ Failed to sync login info:", postLoginError);
            }
};

/**
 * "Continue with Finance / Pandit Sathi": starts sign-in through Core's central login.
 * If the person is already signed in to Finance, Core sends them straight back, signed in.
 * @param {string} [to] - Grovit path to land on afterwards
 */
export const financeLoginUrl = (to) => {
    const params = new URLSearchParams();
    if (to) params.set("to", to);
    const query = params.toString();
    return `${API_BASE_URL}/auth/core/start${query ? `?${query}` : ""}`;
};

/** responseCode the backend sends when an email belongs to a Finance / Pandit Sathi account. */
export const FINANCE_LOGIN_REQUIRED = "CS";
const FINANCE_LOGIN_MESSAGE =
    "This email uses your Finance / Pandit Sathi login. Use \"Business Login\".";

/** Error for a non-"00" response, keeping responseCode so callers can react to "CS". */
const apiError = (data, fallback) => {
    const financeLinked = data?.responseCode === FINANCE_LOGIN_REQUIRED;
    const error = new Error(financeLinked ? FINANCE_LOGIN_MESSAGE : (data?.responseMessage || fallback));
    error.responseCode = data?.responseCode;
    error.financeLoginRequired = financeLinked;
    return error;
};

/**
 * Trades the one-time ticket from /auth/finance/callback for a normal Grovit session.
 * @param {string} ticket
 * @returns {Promise<{redirectTo: string}>}
 */
export const exchangeFinanceTicket = async (ticket) => {
    removeAuthItem('entitlements');
    removeAuthItem('subscriptionStatus');
    removeAuthItem('business');
    removeAuthItem('karmeq_id');

    const response = await fetch(`${API_BASE_URL}/auth/core/exchange`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket }),
    });
    const data = await response.json();
    if (data.responseCode !== "00") {
        throw new Error("Sign-in link expired. Please try again.");
    }
    await finishLogin(data.data);
    return { redirectTo: data.data.redirectTo };
};

/**
 * Register user
 * @param {Object} userData - fullName, email, mobile, password
 * @returns {Promise} - Registration response data
 */
export const register = async (userData) => {
    try {
        console.log("🚀 Request: POST /auth/register", userData);
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(userData),
        });

        const data = await response.json();
        console.log("📥 Response: /auth/register", data);
        
        if (data.responseCode === "00") {
            return data;
        } else {
            throw apiError(data, "Registration failed");
        }
    } catch (error) {
        console.error("❌ Registration Error:", error);
        throw error;
    }
};

/**
 * Get current user profile
 * @returns {Promise} - Profile data
 */
export const getProfile = async () => {
    try {
        const token = getAuthItem("accessToken");
        console.log("🚀 Request: GET /auth/me");
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (handleAuthError(response)) return;

        const data = await response.json();
        console.log("📥 Response: /auth/me", data);
        return data;
    } catch (error) {
        console.error("❌ Get Profile Error:", error);
        throw error;
    }
};

/**
 * Logout user
 */
export const logout = async () => {
    // A session started through Finance / Pandit Sathi also signs out of Core (and so of every app):
    // the backend returns coreLogoutUrl, which comes back to /login afterwards.
    let coreLogoutUrl;
    try {
        const token = getAuthItem("accessToken");
        const response = await fetch(`${API_BASE_URL}/auth/logout`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({}),
        });
        const data = await response.json().catch(() => null);
        coreLogoutUrl = data?.data?.coreLogoutUrl;
    } catch (error) {
        console.error("❌ Logout Error:", error);
    } finally {
        clearAuthSession();
        window.location.href = coreLogoutUrl || "/login";
    }
};

/**
 * Initiate Forgot Password (send OTP)
 * @param {Object} emailData - { email }
 */
export const forgotPassword = async (emailData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(emailData),
        });

        const data = await response.json();
        if (data.responseCode === "00") return data;
        throw apiError(data, "Failed to send OTP.");
    } catch (error) {
        console.error("❌ Forgot Password Error:", error);
        throw error;
    }
};

/**
 * Verify Forgot Password OTP
 * @param {Object} verifyData - { email, otp }
 */
export const verifyForgotPasswordOtp = async (verifyData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/verify-forgot-password-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(verifyData),
        });

        const data = await response.json();
        if (data.responseCode === "00") return data;
        throw new Error(data.responseMessage || "Invalid OTP.");
    } catch (error) {
        console.error("❌ Verify OTP Error:", error);
        throw error;
    }
};

/**
 * Reset Password
 * @param {Object} resetData - { email, otp, newPassword }
 */
export const resetPassword = async (resetData) => {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(resetData),
        });

        const data = await response.json();
        if (data.responseCode === "00") return data;
        throw new Error(data.responseMessage || "Failed to reset password.");
    } catch (error) {
        console.error("❌ Reset Password Error:", error);
        throw error;
    }
};

export default {
    login,
    register,
    getProfile,
    logout,
    forgotPassword,
    verifyForgotPasswordOtp,
    resetPassword,
    handleAuthError,
    financeLoginUrl,
    exchangeFinanceTicket
};
