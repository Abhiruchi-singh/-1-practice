import { getAuthItem } from '../utils/authSessionStorage.js';
import { getContentApiBaseUrl } from '../config/apiEndpoints.js';

const API_BASE_URL = getContentApiBaseUrl();

const getTenantId = () => {
  try {
    const business = JSON.parse(getAuthItem('business') || 'null');
    return business?.id || 1;
  } catch {
    return 1;
  }
};

const contentService = {
  // Get all posts for a tenant
  getPosts: async (tenantId = getTenantId()) => {
    try {
      console.log(`🚀 Request: GET /posts?tenantId=${tenantId}`);
      const token = getAuthItem('accessToken');
      const response = await fetch(`${API_BASE_URL}/posts?tenantId=${tenantId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      console.log('📥 Response: /posts', data);
      return data;
    } catch (error) {
      console.error('[ContentService] getPosts Error:', error);
      throw error;
    }
  },

  // Get all categories for a tenant
  getCategories: async (tenantId = getTenantId()) => {
    try {
      console.log(`🚀 Request: GET /categories?tenantId=${tenantId}`);
      const token = getAuthItem('accessToken');
      const response = await fetch(`${API_BASE_URL}/categories?tenantId=${tenantId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      console.log('📥 Response: /categories', data);
      return data;
    } catch (error) {
      console.error('[ContentService] getCategories Error:', error);
      throw error;
    }
  },

  // Create a new category
  createCategory: async (categoryData) => {
    try {
      console.log('🚀 Request: POST /categories', categoryData);
      const token = getAuthItem('accessToken');
      const response = await fetch(`${API_BASE_URL}/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(categoryData)
      });
      const data = await response.json();
      console.log('📥 Response: /categories', data);
      return data;
    } catch (error) {
      console.error('[ContentService] createCategory Error:', error);
      throw error;
    }
  },

  // Create a new post
  createPost: async (postData) => {
    try {
      console.log('🚀 Request: POST /posts', postData);
      const token = getAuthItem('accessToken');
      const response = await fetch(`${API_BASE_URL}/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(postData)
      });
      const data = await response.json();
      console.log('📥 Response: /posts', data);
      return data;
    } catch (error) {
      console.error('[ContentService] createPost Error:', error);
      throw error;
    }
  },

  // ── GET post by slug ───────────────────────────────────────────────────────
  // GET /content/posts/slug/:slug
  getPostBySlug: async (slug) => {
    try {
       const token = getAuthItem('accessToken');
      console.log(`🚀 GET /posts/slug/${slug}`);
      const response = await fetch(`${API_BASE_URL}/posts/slug/${slug}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      console.log('📥 /posts/slug', data);
      return data;
    } catch (error) {
      console.error('[ContentService] getPostBySlug Error:', error);
      throw error;
    }
  },

  // ── UPDATE post by ID ──────────────────────────────────────────────────────
  // PUT /content/posts/:id
  updatePost: async (postId, postData) => {
    try {
       const token = getAuthItem('accessToken');
      console.log(`🚀 PUT /posts/${postId}`, postData);
      const response = await fetch(`${API_BASE_URL}/posts/${postId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(postData)
      });
      const data = await response.json();
      console.log('📥 /posts (update)', data);
      return data;
    } catch (error) {
      console.error('[ContentService] updatePost Error:', error);
      throw error;
    }
  },

  // Publish a post
  publishPost: async (postId) => {
    try {
      console.log(`🚀 Request: POST /posts/${postId}/publish`);
      const token = getAuthItem('accessToken');
      const response = await fetch(`${API_BASE_URL}/posts/${postId}/publish`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      console.log('📥 Response: /posts/publish', data);
      return data;
    } catch (error) {
      console.error('[ContentService] publishPost Error:', error);
      throw error;
    }
  },

  // Unpublish a post
  unpublishPost: async (postId) => {
    try {
      console.log(`🚀 Request: POST /posts/${postId}/unpublish`);
      const token = getAuthItem('accessToken');
      const response = await fetch(`${API_BASE_URL}/posts/${postId}/unpublish`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      console.log('📥 Response: /posts/unpublish', data);
      return data;
    } catch (error) {
      console.error('[ContentService] unpublishPost Error:', error);
      throw error;
    }
  }
};

export default contentService;

