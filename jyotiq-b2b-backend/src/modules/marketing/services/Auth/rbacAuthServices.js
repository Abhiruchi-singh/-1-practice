/**
 * RBAC Auth Services — Handles user registration, login, token generation,
 * permission lookup, staff management, and token lifecycle.
 */

const db = require('../../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const configKeys = require('../../config/configKeys');

const SALT_ROUNDS = 10;

const RbacAuthServices = {

    // =========================================================================
    // User Registration
    // =========================================================================

    /**
     * Register a new user (client owner or super admin)
     * @param {string} email
     * @param {string} password - Plain text, will be hashed
     * @param {string} userType - 'super_admin' | 'client' | 'client_staff'
     * @returns {Promise<Object>} Created user (without password_hash)
     */
    async register(email, password, userType) {
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
        const [result] = await db.query(
            'INSERT INTO rbac_users (email, password_hash, user_type) VALUES (?, ?, ?)',
            [email, passwordHash, userType]
        );
        return { id: result.insertId, email, userType };
    },

    /**
     * Create a client/organization entry
     * @param {number} ownerId - rbac_users.id of the owner
     * @param {string} clientCode - Business code e.g. 'A1001'
     * @param {string} organizationName
     * @returns {Promise<Object>} Created client
     */
    async createClient(ownerId, clientCode, organizationName) {
        const [result] = await db.query(
            'INSERT INTO rbac_clients (owner_id, client_code, organization_name) VALUES (?, ?, ?)',
            [ownerId, clientCode, organizationName]
        );
        return { id: result.insertId, clientCode, organizationName };
    },

    // =========================================================================
    // Login & Authentication
    // =========================================================================

    /**
     * Authenticate user by email + password
     * @param {string} email
     * @param {string} password
     * @returns {Promise<Object|null>} User object with role & permissions, or null
     */
    async login(email, password) {
        // 1. Find user
        const [users] = await db.query(
            'SELECT id, email, password_hash, user_type, is_active FROM rbac_users WHERE email = ?',
            [email]
        );
        if (!users.length) return null;

        const user = users[0];
        if (!user.is_active) return null;

        // 2. Verify password
        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) return null;

        // 3. Get role, client_id, permissions, and subscription_tier based on user_type
        let clientId = null;
        let clientCode = null;
        let roleName = null;
        let permissions = [];
        let subscriptionTier = 'free';

        if (user.user_type === 'super_admin') {
            roleName = 'Super Admin';
            permissions = await this.getPermissionsByRoleName('Super Admin');
            subscriptionTier = 'super_admin';
        } else if (user.user_type === 'client') {
            // Client owner — find their organization
            const [clients] = await db.query(
                'SELECT id, client_code, subscription_tier FROM rbac_clients WHERE owner_id = ? AND is_active = TRUE LIMIT 1',
                [user.id]
            );
            if (clients.length) {
                clientId = clients[0].id;
                clientCode = clients[0].client_code;
                subscriptionTier = clients[0].subscription_tier || 'free';
            }
            roleName = 'Client Owner';
            permissions = await this.getPermissionsByRoleName('Client Owner');
        } else if (user.user_type === 'client_staff') {
            // Staff — get role from client_staff table
            const [staffRows] = await db.query(
                `SELECT cs.client_id, c.client_code, c.subscription_tier, r.name AS role_name, cs.role_id
                 FROM rbac_client_staff cs
                 JOIN rbac_clients c ON cs.client_id = c.id
                 JOIN rbac_roles r ON cs.role_id = r.id
                 WHERE cs.user_id = ? AND cs.is_active = TRUE
                 LIMIT 1`,
                [user.id]
            );
            if (staffRows.length) {
                clientId = staffRows[0].client_id;
                clientCode = staffRows[0].client_code;
                subscriptionTier = staffRows[0].subscription_tier || 'free';
                roleName = staffRows[0].role_name;
                permissions = await this.getPermissionsByRoleId(staffRows[0].role_id);
            }
        }

        return {
            id: user.id,
            email: user.email,
            user_type: user.user_type,
            client_id: clientId,
            client_code: clientCode,
            role: roleName,
            permissions,
            subscription_tier: subscriptionTier
        };
    },

    // =========================================================================
    // Token Generation
    // =========================================================================

    /**
     * Generate a JWT access token
     * @param {Object} user - User object from login()
     * @returns {string} Signed JWT
     */
    generateAccessToken(user) {
        const payload = {
            sub: String(user.id),
            email: user.email,
            user_type: user.user_type,
            client_id: user.client_code || null,
            role: user.role,
            permissions: user.permissions,
            subscription_tier: user.subscription_tier || 'free'
        };
        return jwt.sign(payload, configKeys.JWT_SECRET, {
            expiresIn: configKeys.JWT_EXPIRY || '60m'
        });
    },

    /**
     * Generate a refresh token and store its hash in the database
     * @param {Object} user - User object from login()
     * @returns {Promise<string>} Signed refresh JWT
     */
    async generateRefreshToken(user) {
        const payload = { sub: String(user.id), type: 'refresh' };
        const token = jwt.sign(payload, configKeys.JWT_REFRESH_SECRET, {
            expiresIn: configKeys.JWT_REFRESH_EXPIRY || '7d'
        });

        // Store hash of the token in DB
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const decoded = jwt.decode(token);
        const expiresAt = new Date(decoded.exp * 1000);

        await db.query(
            'INSERT INTO rbac_refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
            [user.id, tokenHash, expiresAt]
        );

        return token;
    },

    /**
     * Verify and use a refresh token to get a new access token
     * @param {string} refreshToken
     * @returns {Promise<Object|null>} { accessToken, refreshToken } or null
     */
    async refreshAccessToken(refreshToken) {
        try {
            const decoded = jwt.verify(refreshToken, configKeys.JWT_REFRESH_SECRET);
            const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

            // Check token exists and is not revoked
            const [rows] = await db.query(
                'SELECT id FROM rbac_refresh_tokens WHERE token_hash = ? AND user_id = ? AND revoked_at IS NULL AND expires_at > NOW()',
                [tokenHash, decoded.sub]
            );
            if (!rows.length) return null;

            // Revoke the old refresh token (rotate)
            await db.query(
                'UPDATE rbac_refresh_tokens SET revoked_at = NOW() WHERE token_hash = ?',
                [tokenHash]
            );

            // Get fresh user data
            const [users] = await db.query(
                'SELECT id, email, user_type, is_active FROM rbac_users WHERE id = ? AND is_active = TRUE',
                [decoded.sub]
            );
            if (!users.length) return null;

            // Re-build user object with current permissions
            const user = users[0];
            let clientId = null;
            let clientCode = null;
            let roleName = null;
            let permissions = [];
            let subscriptionTier = 'free';

            if (user.user_type === 'super_admin') {
                roleName = 'Super Admin';
                permissions = await this.getPermissionsByRoleName('Super Admin');
                subscriptionTier = 'super_admin';
            } else if (user.user_type === 'client') {
                const [clients] = await db.query(
                    'SELECT id, client_code, subscription_tier FROM rbac_clients WHERE owner_id = ? AND is_active = TRUE LIMIT 1',
                    [user.id]
                );
                if (clients.length) {
                    clientId = clients[0].id;
                    clientCode = clients[0].client_code;
                    subscriptionTier = clients[0].subscription_tier || 'free';
                }
                roleName = 'Client Owner';
                permissions = await this.getPermissionsByRoleName('Client Owner');
            } else if (user.user_type === 'client_staff') {
                const [staffRows] = await db.query(
                    `SELECT cs.client_id, c.client_code, c.subscription_tier, r.name AS role_name, cs.role_id
                     FROM rbac_client_staff cs
                     JOIN rbac_clients c ON cs.client_id = c.id
                     JOIN rbac_roles r ON cs.role_id = r.id
                     WHERE cs.user_id = ? AND cs.is_active = TRUE
                     LIMIT 1`,
                    [user.id]
                );
                if (staffRows.length) {
                    clientId = staffRows[0].client_id;
                    clientCode = staffRows[0].client_code;
                    subscriptionTier = staffRows[0].subscription_tier || 'free';
                    roleName = staffRows[0].role_name;
                    permissions = await this.getPermissionsByRoleId(staffRows[0].role_id);
                }
            }

            const fullUser = { id: user.id, email: user.email, user_type: user.user_type, client_id: clientId, client_code: clientCode, role: roleName, permissions, subscription_tier: subscriptionTier };
            const newAccessToken = this.generateAccessToken(fullUser);
            const newRefreshToken = await this.generateRefreshToken(fullUser);

            return { accessToken: newAccessToken, refreshToken: newRefreshToken };
        } catch (err) {
            return null;
        }
    },

    /**
     * Revoke all refresh tokens for a user (logout from all devices)
     * @param {number} userId
     */
    async revokeAllRefreshTokens(userId) {
        await db.query(
            'UPDATE rbac_refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
            [userId]
        );
    },

    // =========================================================================
    // Permission Lookup
    // =========================================================================

    /**
     * Get permissions by role name (for global/system roles)
     * @param {string} roleName
     * @returns {Promise<string[]>} e.g. ['template:read', 'campaign:create']
     */
    async getPermissionsByRoleName(roleName) {
        const [rows] = await db.query(
            `SELECT CONCAT(p.resource, ':', p.action) AS permission
             FROM rbac_role_permissions rp
             JOIN rbac_permissions p ON rp.permission_id = p.id
             JOIN rbac_roles r ON rp.role_id = r.id
             WHERE r.name = ? AND r.client_id IS NULL`,
            [roleName]
        );
        return rows.map(r => r.permission);
    },

    /**
     * Get permissions by role ID (for client-specific or any role)
     * @param {number} roleId
     * @returns {Promise<string[]>} e.g. ['template:read', 'log:read']
     */
    async getPermissionsByRoleId(roleId) {
        const [rows] = await db.query(
            `SELECT CONCAT(p.resource, ':', p.action) AS permission
             FROM rbac_role_permissions rp
             JOIN rbac_permissions p ON rp.permission_id = p.id
             WHERE rp.role_id = ?`,
            [roleId]
        );
        return rows.map(r => r.permission);
    },

    // =========================================================================
    // Staff Management
    // =========================================================================

    /**
     * Add a staff member to a client's organization
     * @param {number} clientId - rbac_clients.id
     * @param {string} email
     * @param {string} password
     * @param {number} roleId - rbac_roles.id
     * @returns {Promise<Object>} Created staff user
     */
    async addStaffMember(clientId, email, password, roleId) {
        // 1. Create the user account
        const user = await this.register(email, password, 'client_staff');

        // 2. Link to client with role
        await db.query(
            'INSERT INTO rbac_client_staff (client_id, user_id, role_id, accepted_at) VALUES (?, ?, ?, NOW())',
            [clientId, user.id, roleId]
        );

        return { userId: user.id, email, clientId, roleId };
    },

    /**
     * Get all staff members for a client
     * @param {number} clientId - rbac_clients.id
     * @returns {Promise<Array>}
     */
    async getStaffMembers(clientId) {
        const [rows] = await db.query(
            `SELECT u.id, u.email, u.user_type, u.is_active AS user_active,
                    cs.is_active AS staff_active, cs.invited_at, cs.accepted_at,
                    r.id AS role_id, r.name AS role_name
             FROM rbac_client_staff cs
             JOIN rbac_users u ON cs.user_id = u.id
             JOIN rbac_roles r ON cs.role_id = r.id
             WHERE cs.client_id = ?
             ORDER BY cs.invited_at DESC`,
            [clientId]
        );
        return rows;
    },

    /**
     * Get client by client_code
     * @param {string} clientCode - e.g. 'A1001'
     * @returns {Promise<Object|null>}
     */
    async getClientByCode(clientCode) {
        const [rows] = await db.query(
            'SELECT id, client_code, owner_id, organization_name FROM rbac_clients WHERE client_code = ? AND is_active = TRUE',
            [clientCode]
        );
        return rows.length ? rows[0] : null;
    },

    /**
     * Get client by owner user ID
     * @param {number} ownerId
     * @returns {Promise<Object|null>}
     */
    async getClientByOwnerId(ownerId) {
        const [rows] = await db.query(
            'SELECT id, client_code, owner_id, organization_name FROM rbac_clients WHERE owner_id = ? AND is_active = TRUE',
            [ownerId]
        );
        return rows.length ? rows[0] : null;
    },

    /**
     * Get client for any user — works regardless of user_type or client_code format.
     * Tries owner lookup first, then staff lookup. Uses integer IDs only.
     * @param {number} userId - rbac_users.id
     * @returns {Promise<Object|null>}
     */
    async getClientForUser(userId) {
        // Try as owner first
        const [ownerRows] = await db.query(
            'SELECT id, client_code, owner_id, organization_name FROM rbac_clients WHERE owner_id = ? AND is_active = TRUE LIMIT 1',
            [userId]
        );
        if (ownerRows.length) return ownerRows[0];

        // Try as staff
        const [staffRows] = await db.query(
            `SELECT c.id, c.client_code, c.owner_id, c.organization_name
             FROM rbac_client_staff cs
             JOIN rbac_clients c ON cs.client_id = c.id
             WHERE cs.user_id = ? AND cs.is_active = TRUE AND c.is_active = TRUE
             LIMIT 1`,
            [userId]
        );
        return staffRows.length ? staffRows[0] : null;
    },

    /**
     * Generate a unique client code (A + 4 digits)
     * @returns {Promise<string>} e.g. 'A1057'
     */
    async generateClientCode() {
        const [rows] = await db.query(
            "SELECT client_code FROM rbac_clients ORDER BY id DESC LIMIT 1"
        );
        if (rows.length && rows[0].client_code) {
            const lastNum = parseInt(rows[0].client_code.replace(/\D/g, ''), 10);
            return 'A' + String(lastNum + 1).padStart(4, '0');
        }
        return 'A1001';
    },

    /**
     * Create a legacy user record in aks_user_login
     * This bridges RBAC users with the legacy pricing/subscription system
     * so that SPs like sp_anlook_start_trial_plan can find the user.
     * 
     * @param {string} clientCode - Business code e.g. 'A1001'
     * @param {string} email - User's email
     * @param {string} organizationName - Organization name
     * @returns {Promise<Object>} Created legacy user record
     */
    async createLegacyUserRecord(clientCode, email, organizationName) {
        const [result] = await db.query(
            `INSERT INTO aks_user_login (us_code, us_email, us_loginid, us_name, us_company, us_status, us_create_date, parent_account_id, us_type, country_code)
             VALUES (?, ?, ?, ?, ?, 1, CURDATE(), ?, 1, '91')`,
            [clientCode, email, email, organizationName || email.split('@')[0], organizationName || '', clientCode]
        );
        return { id: result.insertId, clientCode };
    },

    /**
     * Get all available roles (global + client-specific)
     * @param {number|null} clientId
     * @returns {Promise<Array>}
     */
    async getAvailableRoles(clientId) {
        const [rows] = await db.query(
            `SELECT id, name, description, is_system
             FROM rbac_roles
             WHERE is_active = TRUE AND (client_id IS NULL OR client_id = ?)
             ORDER BY is_system DESC, name ASC`,
            [clientId]
        );
        return rows;
    },

    // =========================================================================
    // SSO ↔ RBAC Sync
    // =========================================================================

    /**
     * Sync an SSO-authenticated user into the RBAC system.
     * Creates rbac_users + rbac_clients on first login, fetches existing on repeat.
     * Uses the LEGACY clientCode (parentAccountId) so the JWT client_id matches
     * what legacy SPs and requireSameTenant expect.
     *
     * @param {string} email - User's email from SSO profile
     * @param {string|null} mobile - User's mobile from SSO profile
     * @param {string|null} userName - User's display name from SSO profile
     * @param {string} legacyClientCode - The legacy userid/clientCode (e.g. parentAccountId from SSO)
     * @returns {Promise<Object>} Full RBAC user object with role + permissions
     */
    async ssoSyncUser(email, mobile, userName, legacyClientCode) {
        // 1. Check if user already exists in RBAC by email
        const [existingUsers] = await db.query(
            'SELECT id, email, mobile, user_type, is_active FROM rbac_users WHERE email = ?',
            [email]
        );

        let userId;

        if (existingUsers.length === 0) {
            // --- First SSO login: create new RBAC user ---

            // Create user (no password — SSO users authenticate externally)
            const [insertResult] = await db.query(
                'INSERT INTO rbac_users (email, mobile, password_hash, user_type) VALUES (?, ?, NULL, ?)',
                [email, mobile || null, 'client']
            );
            userId = insertResult.insertId;

            // Create organization using the LEGACY client code
            // This is critical — requireSameTenant compares JWT client_id with req.body.userid
            // Both must be the same legacy ID for tenant isolation to work
            const clientCode = legacyClientCode || await this.generateClientCode();
            const orgName = userName || email.split('@')[0];
            await this.createClient(userId, clientCode, orgName);

        } else {
            // --- Returning SSO user ---
            userId = existingUsers[0].id;

            // Update mobile if it was missing before
            if (mobile && !existingUsers[0].mobile) {
                await db.query('UPDATE rbac_users SET mobile = ? WHERE id = ?', [mobile, userId]);
            }

            // Fix client_code if it doesn't match the legacy code
            // (handles cases where client_code was previously set to SSO parentAccountId
            //  instead of the legacy userid like "A1001")
            if (legacyClientCode) {
                const [existingClients] = await db.query(
                    'SELECT id, client_code FROM rbac_clients WHERE owner_id = ? AND is_active = TRUE LIMIT 1',
                    [userId]
                );
                if (existingClients.length && existingClients[0].client_code !== legacyClientCode) {
                    await db.query(
                        'UPDATE rbac_clients SET client_code = ? WHERE id = ?',
                        [legacyClientCode, existingClients[0].id]
                    );
                }
            }
        }

        // 2. Build the full user object (same logic as login())
        const [users] = await db.query(
            'SELECT id, email, user_type, is_active FROM rbac_users WHERE id = ?',
            [userId]
        );
        const user = users[0];

        let clientId = null;
        let clientCode = null;
        let roleName = null;
        let permissions = [];
        let subscriptionTier = 'free';

        if (user.user_type === 'super_admin') {
            roleName = 'Super Admin';
            permissions = await this.getPermissionsByRoleName('Super Admin');
            subscriptionTier = 'super_admin';
        } else if (user.user_type === 'client') {
            const [clients] = await db.query(
                'SELECT id, client_code, subscription_tier FROM rbac_clients WHERE owner_id = ? AND is_active = TRUE LIMIT 1',
                [user.id]
            );
            if (clients.length) {
                clientId = clients[0].id;
                clientCode = clients[0].client_code;
                subscriptionTier = clients[0].subscription_tier || 'free';
            }
            roleName = 'Client Owner';
            permissions = await this.getPermissionsByRoleName('Client Owner');
        } else if (user.user_type === 'client_staff') {
            const [staffRows] = await db.query(
                `SELECT cs.client_id, c.client_code, c.subscription_tier, r.name AS role_name, cs.role_id
                 FROM rbac_client_staff cs
                 JOIN rbac_clients c ON cs.client_id = c.id
                 JOIN rbac_roles r ON cs.role_id = r.id
                 WHERE cs.user_id = ? AND cs.is_active = TRUE
                 LIMIT 1`,
                [user.id]
            );
            if (staffRows.length) {
                clientId = staffRows[0].client_id;
                clientCode = staffRows[0].client_code;
                subscriptionTier = staffRows[0].subscription_tier || 'free';
                roleName = staffRows[0].role_name;
                permissions = await this.getPermissionsByRoleId(staffRows[0].role_id);
            }
        }

        return {
            id: user.id,
            email: user.email,
            user_type: user.user_type,
            client_id: clientId,
            client_code: clientCode,
            role: roleName,
            permissions,
            subscription_tier: subscriptionTier
        };
    }
};

module.exports = RbacAuthServices;
