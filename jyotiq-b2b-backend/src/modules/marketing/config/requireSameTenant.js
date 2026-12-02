/**
 * Tenant Isolation Middleware
 * Prevents cross-tenant data access by verifying that the authenticated
 * user belongs to the same organization as the resource being accessed.
 * 
 * How it works:
 *   - Compares req.user.client_id (from JWT) with req.body.userid (the tenant's client code)
 *   - Super admins bypass this check entirely
 *   - Client owners and staff can only access their own organization's data
 * 
 * Usage:
 *   router.use(jwtAuth);
 *   router.use(requireSameTenant);
 *   // All routes below will enforce tenant isolation
 * 
 * Or per-route:
 *   router.post('/getOrders', requireSameTenant, handler);
 */

/**
 * Middleware: Enforce tenant isolation
 * Compares JWT's client_id with the request body's userid field
 */
function requireSameTenant(req, res, next) {
    // Must be called after jwtAuth middleware
    if (!req.user) {
        return res.status(401).json({
            ResponseCode: '401',
            ResponseMessage: 'Authentication required',
            Response: null
        });
    }

    // Super admins can access any tenant's data
    if (req.user.user_type === 'super_admin') {
        return next();
    }

    // Extract the target tenant's client code from the request
    // Most existing endpoints use req.body.userid as the client identifier
    const targetClientCode = req.body?.userid || req.query?.userid || null;

    // If no userid in the request, allow (some endpoints don't require tenant context)
    if (!targetClientCode) {
        return next();
    }

    // Compare the authenticated user's client_id with the target
    const userClientId = req.user.client_id; // client_code from JWT, e.g. "A1001"

    if (!userClientId) {
        // User has no client association — deny access to tenant-specific resources
        return res.status(403).json({
            ResponseCode: '403',
            ResponseMessage: 'Access denied. Your account is not associated with any organization.',
            Response: null
        });
    }

    console.log("userClientId = "+userClientId);
    console.log("targetClientCode = "+targetClientCode);
    

    if (userClientId !== targetClientCode) {
        return res.status(403).json({
            ResponseCode: '403',
            ResponseMessage: 'Access denied. You cannot access resources from another organization.',
            Response: null
        });
    }

    next();
}

module.exports = requireSameTenant;
