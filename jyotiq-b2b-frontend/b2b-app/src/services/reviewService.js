/**
 * Review API Service
 * Handles review listing, deletion, and status updates
 */

import { handleAuthError } from "./authService";
import { getAuthItem } from "../utils/authSessionStorage.js";
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * Fetch all reviews for a tenant
 * @param {number|string} tenantId
 */
export const getReviews = async (tenantId) => {
  try {
    const token = getAuthItem("accessToken");
    console.log(`🚀 Request: GET /reviews?tenantId=${tenantId}`);
    const response = await fetch(
      `${API_BASE_URL}/reviews?tenantId=${tenantId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (handleAuthError(response)) return;

    const data = await response.json();
    console.log("📥 Response: /reviews", data);
    return data;
  } catch (error) {
    console.error("❌ Get Reviews Error:", error);
    throw error;
  }
};

/**
 * Delete a review
 * @param {number|string} reviewId
 */
export const deleteReview = async (reviewId) => {
  try {
    const token = getAuthItem("accessToken");
    console.log(`🚀 Request: DELETE /reviews/${reviewId}`);
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (handleAuthError(response)) return;

    const data = await response.json();
    console.log(`📥 Response: DELETE /reviews/${reviewId}`, data);
    return data;
  } catch (error) {
    console.error("❌ Delete Review Error:", error);
    throw error;
  }
};

/**
 * Update review status (e.g. APPROVED, REJECTED)
 * @param {number|string} reviewId
 * @param {string} status
 */
export const updateReviewStatus = async (reviewId, status) => {
  try {
    const token = getAuthItem("accessToken");
    const body = { reviewStatus: status };
    console.log(`🚀 Request: POST /reviews/${reviewId}/status`, body);
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}/status`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (handleAuthError(response)) return;

    const data = await response.json();
    console.log(`📥 Response: POST /reviews/${reviewId}/status`, data);
    return data;
  } catch (error) {
    console.error("❌ Update Review Status Error:", error);
    throw error;
  }
};

/**
 * Submit a new review
 * @param {Object} reviewData
 */
export const createReview = async (reviewData) => {
  try {
    const token = getAuthItem("accessToken");
    console.log("🚀 Request: POST /reviews", reviewData);
    const response = await fetch(`${API_BASE_URL}/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(reviewData),
    });

    if (token && handleAuthError(response)) return;

    const data = await response.json();
    console.log("📥 Response: POST /reviews", data);
    return data;
  } catch (error) {
    console.error("❌ Create Review Error:", error);
    throw error;
  }
};

/**
 * Send a review request to a client
 * @param {Object} requestData { mobileNumber, sessionName, feedbackLink, tenantId }
 */
export const requestReview = async (requestData) => {
  try {
    const token = getAuthItem("accessToken");
    console.log("🚀 Request: POST /reviews/request-review", requestData);
    const response = await fetch(`${API_BASE_URL}/reviews/request-review`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(requestData),
    });

    if (handleAuthError(response)) return;

    const data = await response.json();
    console.log("📥 Response: POST /reviews/request-review", data);
    return data;
  } catch (error) {
    console.error("❌ Request Review Error:", error);
    throw error;
  }
};

export default {
  getReviews,
  deleteReview,
  updateReviewStatus,
  createReview,
  requestReview,
};
