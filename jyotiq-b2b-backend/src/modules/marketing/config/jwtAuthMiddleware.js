/**
 * JWT Authentication Middleware
 * Verifies Bearer JWT tokens and attaches decoded claims to req.user.
 * Also sets req.userId, req.userName, req.clientId for backward compatibility
 * with existing controller code.
 */

const jwt = require('jsonwebtoken');
const configKeys = require('./configKeys');

/**
 * Middleware: Verify JWT access token from Authorization header
 * Sets: req.user (full JWT payload), req.userId, req.userName, req.clientId, req.ipAddress
 */
function jwtAuth(req, res, next) {
    const authHeader = req.headers['authorization'] || '';

    if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            ResponseCode: '401',
            ResponseMessage: 'Missing or invalid Authorization header. Expected: Bearer <token>',
            Response: null
        });
    }

    const token = authHeader.slice(7); // Remove 'Bearer '

    try {
        const decoded = jwt.verify(token, configKeys.JWT_SECRET);

        // Attach full JWT payload
        req.user = decoded;

        // Backward compatibility with existing controller code
        req.userId = parseInt(decoded.sub) || 0;
        req.userName = decoded.email || null;
        req.clientId = decoded.client_id || '';
        req.subscriptionTier = decoded.subscription_tier || 'free';
        req.ipAddress = getClientIp(req);

        next();
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({
                ResponseCode: '401',
                ResponseMessage: 'Token expired. Please refresh your token.',
                Response: null
            });
        }
        return res.status(401).json({
            ResponseCode: '401',
            ResponseMessage: 'Invalid token',
            Response: null
        });
    }
}

/**
 * Get client IP address from request
 */
function getClientIp(req) {
    return req.headers['x-forwarded-for'] ||
        req.connection?.remoteAddress ||
        req.socket?.remoteAddress ||
        '127.0.0.1';
}

module.exports = jwtAuth;
