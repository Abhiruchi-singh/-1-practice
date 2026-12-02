/**
 * AuthController — RBAC Authentication & User Management Endpoints
 * 
 * Public (no auth):
 *   POST /register       — Register new user + create organization
 *   POST /login          — Login, get access + refresh tokens
 *   POST /refresh-token  — Exchange refresh token for new access token
 *   POST /dev-token      — Login with full super-access (bypasses all RBAC + entitlement checks)
 * 
 * Protected (JWT required):
 *   POST /logout         — Revoke all refresh tokens
 *   GET  /me             — Get current user profile + permissions
 *   POST /add-staff      — Add staff member to organization
 *   GET  /staff          — List staff members
 *   GET  /roles          — List available roles
 */

const express = require('express');
const router = express.Router();
const RbacAuthServices = require('../services/Auth/rbacAuthServices');
const EntitlementServices = require('../services/Pricing/entitlementServices');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireEntitlement = require('../config/requireEntitlement');
const requireUsageLimit = require('../config/requireUsageLimit');
const SubscriptionAddonService = require('../services/Pricing/subscriptionAddonService');
const requestLogger = require('../config/requestLogger');

const CONTROLLER_NAME = 'MarketingAuthController';

// =========================================================================
// Public Endpoints (no authentication required)
// =========================================================================

/**
 * POST /register
 * Body: { email, password, organizationName }
 * Creates a new client (owner) user + organization
 */
router.post('/register', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Registration Failed', response: null };
    try {
        const { email, password, organizationName } = req.body;

        // Validation
        if (!email || !password) {
            response.responseMessage = 'Email and password are required';
            return res.status(400).json(response);
        }
        if (password.length < 8) {
            response.responseMessage = 'Password must be at least 8 characters';
            return res.status(400).json(response);
        }
        if (!organizationName) {
            response.responseMessage = 'Organization name is required';
            return res.status(400).json(response);
        }

        // 1. Create user
        const user = await RbacAuthServices.register(email, password, 'client');

        // 2. Generate client code
        const clientCode = await RbacAuthServices.generateClientCode();

        // 3. Create organization
        const client = await RbacAuthServices.createClient(user.id, clientCode, organizationName);

        // 4. Create legacy user record (bridges RBAC with legacy pricing system)
        try {
            await RbacAuthServices.createLegacyUserRecord(clientCode, email, organizationName);
        } catch (legacyError) {
            console.warn('[register] Could not create legacy user record for', clientCode, legacyError.message);
        }

        // 5. Auto-start trial subscription so entitlement checks pass for new accounts
        try {
            await EntitlementServices.startTrialPlan(clientCode);
        } catch (trialError) {
            console.warn('[register] Could not start trial plan for', clientCode, trialError.message);
        }

        // 5. Auto-login: generate tokens
        const fullUser = {
            id: user.id,
            email: user.email,
            user_type: 'client',
            client_id: client.id,
            client_code: clientCode,
            role: 'Client Owner',
            permissions: await RbacAuthServices.getPermissionsByRoleName('Client Owner')
        };

        const accessToken = RbacAuthServices.generateAccessToken(fullUser);
        const refreshToken = await RbacAuthServices.generateRefreshToken(fullUser);

        response.responseCode = '00';
        response.responseMessage = 'Registration Successful';
        response.response = {
            user: { id: user.id, email: user.email, userType: 'client', clientCode },
            accessToken,
            refreshToken
        };

        return res.status(201).json(response);
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            response.responseMessage = 'An account with this email already exists';
            return res.status(409).json(response);
        }
        requestLogger.logError(CONTROLLER_NAME, 'register', 0, '', error);
        response.responseMessage = 'Internal server error';
        return res.status(500).json(response);
    }
});

/**
 * POST /login
 * Body: { email, password }
 * Returns access token + refresh token
 */
router.post('/login', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Login Failed', response: null };
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            response.responseMessage = 'Email and password are required';
            return res.status(400).json(response);
        }

        const user = await RbacAuthServices.login(email, password);

        if (!user) {
            response.responseMessage = 'Invalid email or password';
            return res.status(401).json(response);
        }

        const accessToken = RbacAuthServices.generateAccessToken(user);
        const refreshToken = await RbacAuthServices.generateRefreshToken(user);

        response.responseCode = '00';
        response.responseMessage = 'Login Successful';
        response.response = {
            user: {
                id: user.id,
                email: user.email,
                userType: user.user_type,
                clientId: user.client_code,
                role: user.role,
                permissions: user.permissions,
                subscriptionTier: user.subscription_tier || 'free'
            },
            accessToken,
            refreshToken
        };

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'login', 0, '', error);
        console.error("Login Error:", error);
        response.responseMessage = 'Internal server error: ' + (error.message || String(error));
        return res.status(500).json(response);
    }
});

/**
 * POST /refresh-token
 * Body: { refreshToken }
 * Returns new access token + new refresh token (token rotation)
 */
router.post('/refresh-token', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Token Refresh Failed', response: null };
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            response.responseMessage = 'Refresh token is required';
            return res.status(400).json(response);
        }

        const tokens = await RbacAuthServices.refreshAccessToken(refreshToken);

        if (!tokens) {
            response.responseMessage = 'Invalid or expired refresh token. Please login again.';
            return res.status(401).json(response);
        }

        response.responseCode = '00';
        response.responseMessage = 'Token Refreshed Successfully';
        response.response = tokens;

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'refresh-token', 0, '', error);
        response.responseMessage = 'Internal server error';
        return res.status(500).json(response);
    }
});

// =========================================================================
// Protected Endpoints (JWT required)
// =========================================================================

/**
 * POST /logout
 * Revokes all refresh tokens for the authenticated user
 */
router.post('/logout', jwtAuth, async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Logout Failed', response: null };
    try {
        await RbacAuthServices.revokeAllRefreshTokens(parseInt(req.user.sub));

        response.responseCode = '00';
        response.responseMessage = 'Logged out successfully. All sessions revoked.';
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'logout', req.userId, '', error);
        response.responseMessage = 'Internal server error';
        return res.status(500).json(response);
    }
});

/**
 * GET /me
 * Returns the authenticated user's profile and permissions
 */
router.get('/me', jwtAuth, async (req, res) => {
    let response = { responseCode: '00', responseMessage: 'Profile Fetched', response: null };
    try {
        response.response = {
            id: req.user.sub,
            email: req.user.email,
            userType: req.user.user_type,
            clientId: req.user.client_id,
            role: req.user.role,
            permissions: req.user.permissions,
            subscriptionTier: req.user.subscription_tier || 'free'
        };
        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'me', req.userId, '', error);
        response.responseCode = '01';
        response.responseMessage = 'Failed to fetch profile';
        return res.status(500).json(response);
    }
});

/**
 * POST /add-staff
 * Body: { email, password, roleId }
 * Adds a new staff member to the authenticated user's organization
 * Requires: user:create permission + within usage limits
 */
router.post('/add-staff', jwtAuth, requirePermission('user:create'), requireUsageLimit('users'), async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Add Staff Failed', response: null };
    try {
        const { email, password, roleId } = req.body;

        if (!email || !password || !roleId) {
            response.responseMessage = 'email, password, and roleId are required';
            return res.status(400).json(response);
        }

        // Get the user's client/organization
        let client = null;
        if (req.user.user_type === 'client') {
            client = await RbacAuthServices.getClientByOwnerId(parseInt(req.user.sub));
        } else if (req.user.client_id) {
            client = await RbacAuthServices.getClientByCode(req.user.client_id);
        }
        // Fallback: resolve via DB relationship (handles stale JWT client_id)
        if (!client) {
            client = await RbacAuthServices.getClientForUser(parseInt(req.user.sub));
        }

        if (!client) {
            response.responseMessage = 'No organization found for your account';
            return res.status(400).json(response);
        }

        const staff = await RbacAuthServices.addStaffMember(client.id, email, password, roleId);

        response.responseCode = '00';
        response.responseMessage = 'Staff member added successfully';
        response.response = staff;

        // Track usage for postpaid billing (fire-and-forget)
        const clientCode = req.user?.client_id || client.client_code;
        SubscriptionAddonService.incrementUsage(clientCode, 'users')
            .catch(err => console.error('[add-staff] incrementUsage failed:', err.message));

        // Record overage charge ONLY after successful action (prevents billing for failed retries)
        if (req.usageCheck?.isOverage) {
            SubscriptionAddonService.autoRecordOverage(clientCode, 'users', 1)
                .catch(err => console.error('[add-staff] autoRecordOverage failed:', err.message));
            response.overageCharged = true;
            response.overageMessage = "You have exceeded your plan's user limit. The extra user has been added to your bill.";
        }

        return res.status(201).json(response);
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            response.responseMessage = 'A user with this email already exists';
            return res.status(409).json(response);
        }
        requestLogger.logError(CONTROLLER_NAME, 'add-staff', req.userId, '', error);
        response.responseMessage = 'Internal server error';
        return res.status(500).json(response);
    }
});

/**
 * GET /staff
 * Lists all staff members in the authenticated user's organization
 * Requires: user:read permission
 */
router.get('/staff', jwtAuth, requirePermission('user:read'), async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Staff Not Found', response: null };
    try {
        let client = null;
        if (req.user.user_type === 'client') {
            client = await RbacAuthServices.getClientByOwnerId(parseInt(req.user.sub));
        } else if (req.user.client_id) {
            client = await RbacAuthServices.getClientByCode(req.user.client_id);
        }
        // Fallback: resolve via DB relationship (handles stale JWT client_id)
        if (!client) {
            client = await RbacAuthServices.getClientForUser(parseInt(req.user.sub));
        }

        if (!client) {
            response.responseMessage = 'No organization found for your account';
            return res.status(400).json(response);
        }

        const staff = await RbacAuthServices.getStaffMembers(client.id);

        response.responseCode = '00';
        response.responseMessage = 'Staff Members Fetched';
        response.response = staff;

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'staff', req.userId, '', error);
        response.responseMessage = 'Internal server error';
        return res.status(500).json(response);
    }
});

/**
 * GET /roles
 * Lists all available roles for the authenticated user's organization
 */
router.get('/roles', jwtAuth, async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Roles Not Found', response: null };
    try {
        let clientId = null;
        if (req.user.user_type === 'client') {
            const client = await RbacAuthServices.getClientByOwnerId(parseInt(req.user.sub));
            clientId = client?.id || null;
        } else if (req.user.client_id) {
            const client = await RbacAuthServices.getClientByCode(req.user.client_id);
            clientId = client?.id || null;
        }
        // Fallback: resolve via DB relationship (handles stale JWT client_id)
        if (!clientId) {
            const client = await RbacAuthServices.getClientForUser(parseInt(req.user.sub));
            clientId = client?.id || null;
        }

        const roles = await RbacAuthServices.getAvailableRoles(clientId);

        response.responseCode = '00';
        response.responseMessage = 'Roles Fetched';
        response.response = roles;

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'roles', req.userId, '', error);
        response.responseMessage = 'Internal server error';
        return res.status(500).json(response);
    }
});

// =========================================================================
// Dev / Super-Access Token  (⚠️  DO NOT expose in production without IP restriction)
// =========================================================================

/**
 * POST /dev-token
 * Body: { username, password }   (username = email)
 *
 * Authenticates the user normally (password must be correct), then issues a
 * special JWT that carries:
 *   - user_type  : "super_admin"         → skips requirePermission checks
 *   - permissions: ["*:*"]               → matches every wildcard check
 *   - subscription_tier: "super_admin"   → passes requireEntitlement checks
 *   - client_id  : the user's real client code  → requireSameTenant still works
 *
 * Use this token in Postman / internal tooling where you need full access
 * without worrying about role/entitlement restrictions.
 */
router.post('/dev-token', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Authentication Failed', response: null };
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            response.responseMessage = 'username and password are required';
            return res.status(400).json(response);
        }

        // 1. Validate credentials exactly like /login does
        const user = await RbacAuthServices.login(username, password);

        if (!user) {
            response.responseMessage = 'Invalid username or password';
            return res.status(401).json(response);
        }

        // 2. Build a synthetic "super_admin" payload that bypasses every gate
        const superPayload = {
            id: user.id,
            email: user.email,
            user_type: 'super_admin',          // → requirePermission short-circuits for super_admin
            client_id: user.client_code || null, // keep real client so requireSameTenant works
            client_code: user.client_code || null,
            role: 'Super Admin',
            permissions: ['*:*'],              // → wildcard passes every requirePermission check
            subscription_tier: 'super_admin'   // → requireEntitlement passes for all features
        };

        // 3. Sign the token with a 2-day expiry (longer than normal for dev/testing convenience)
        const jwt = require('jsonwebtoken');
        const configKeys = require('../config/configKeys');
        const accessToken = jwt.sign(
            {
                sub: String(superPayload.id),
                email: superPayload.email,
                user_type: superPayload.user_type,
                client_id: superPayload.client_code || null,
                role: superPayload.role,
                permissions: superPayload.permissions,
                subscription_tier: superPayload.subscription_tier
            },
            configKeys.JWT_SECRET,
            { expiresIn: '2d' }
        );

        response.responseCode = '00';
        response.responseMessage = 'Full-access token issued successfully';
        response.response = {
            user: {
                id: user.id,
                email: user.email,
                userType: 'super_admin',
                clientId: user.client_code,
                role: 'Super Admin',
                permissions: ['*:*'],
                subscriptionTier: 'super_admin'
            },
            accessToken
            // No refresh token issued — use /login for long-lived sessions
        };

        return res.status(200).json(response);
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'dev-token', 0, '', error);
        console.error('[dev-token] Error:', error);
        response.responseMessage = 'Internal server error: ' + (error.message || String(error));
        return res.status(500).json(response);
    }
});

module.exports = router;

