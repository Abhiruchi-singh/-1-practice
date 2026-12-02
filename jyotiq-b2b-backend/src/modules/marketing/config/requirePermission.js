/**
 * Permission Checking Middleware
 * Verifies that the authenticated user has the required permission(s)
 * to access a specific endpoint.
 * 
 * Usage:
 *   router.post('/createTemplate', requirePermission('template:create'), handler);
 *   router.post('/manageAll', requirePermission('template:create', 'campaign:create'), handler);
 * 
 * Permission format: "resource:action"
 * Supports wildcards: "template:*" matches any template action
 */

/**
 * Creates a middleware that checks for required permissions
 * @param {...string} requiredPermissions - One or more 'resource:action' strings
 * @returns {Function} Express middleware
 */
function requirePermission(...requiredPermissions) {
    return function permissionMiddleware(req, res, next) {
        // Must be called after jwtAuth middleware
        if (!req.user) {
            return res.status(401).json({
                ResponseCode: '401',
                ResponseMessage: 'Authentication required',
                Response: null
            });
        }

        // Super admins bypass all permission checks
        if (req.user.user_type === 'super_admin') {
            return next();
        }

        const userPermissions = req.user.permissions || [];

        const hasAllPermissions = requiredPermissions.every(required => {
            const [requiredResource, requiredAction] = required.split(':');

            return userPermissions.some(userPerm => {
                const [userResource, userAction] = userPerm.split(':');

                // Exact match
                if (userPerm === required) return true;

                // Wildcard action match: user has "template:*", required "template:create"
                if (userResource === requiredResource && userAction === '*') return true;

                // Global wildcard: user has "*:*"
                if (userResource === '*' && userAction === '*') return true;

                return false;
            });
        });

        if (!hasAllPermissions) {
            return res.status(403).json({
                ResponseCode: '403',
                ResponseMessage: `Access denied. Required permission(s): ${requiredPermissions.join(', ')}`,
                Response: null
            });
        }

        next();
    };
}

module.exports = requirePermission;
