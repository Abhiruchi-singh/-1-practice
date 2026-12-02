/**
 * AuthMiddleware - Mirrors C# [HttpPost] + JWT claims extraction
 * 
 * C# pattern in every controller endpoint:
 *   userId = User.FindFirstValue(ClaimTypes.NameIdentifier) == null ? 0 : Convert.ToInt64(...)
 *   var userName = User.Identity?.Name;
 * 
 * This middleware decodes the Basic auth header and calls the service's
 * authorization() method to extract userId/clientId, attaching them to req.
 * 
 * Sets on req:
 *   req.userId    - numeric user ID (default 0)
 *   req.userName  - user name string (default null)
 *   req.clientId  - client ID from auth response
 *   req.ipAddress - client IP address
 *   req.controllerName - name of the controller
 */

/**
 * Get client IP address from request
 * @param {object} req - Express request
 * @returns {string} IP address
 */
function getClientIp(req) {
    return req.headers['x-forwarded-for'] ||
        req.connection?.remoteAddress ||
        req.socket?.remoteAddress ||
        '127.0.0.1';
}

/**
 * Creates an auth middleware for a specific controller
 * @param {string} controllerName - e.g. 'WhatsappController'
 * @param {Function} authorizationFn - The service's authorization(authHeader, ip) function
 * @returns {Function} Express middleware
 */
function createAuthMiddleware(controllerName, authorizationFn) {
    return async function authMiddleware(req, res, next) {
        const ipAddress = getClientIp(req);
        req.ipAddress = ipAddress;
        req.controllerName = controllerName;
        req.userId = 0;
        req.userName = null;
        req.clientId = '';

        const authHeader = req.headers['authorization'] || '';

        // Require Basic auth header — reject if missing
        if (!authHeader.startsWith('Basic ')) {
            return res.status(200).json({
                ResponseCode: '401',
                ResponseMessage: 'UnAuthorized',
                Response: null
            });
        }

        try {
            const authObj = await authorizationFn(authHeader, ipAddress);

            // Reject if auth returns empty or 401
            if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
                const message = (authObj && authObj.length > 0 && authObj[0].Id)
                    ? authObj[0].Id.split('|')[1] || 'UnAuthorized'
                    : 'UnAuthorized';
                return res.status(200).json({
                    ResponseCode: '401',
                    ResponseMessage: message,
                    Response: null
                });
            }

            // Successful auth: extract clientId and userId
            if (authObj[0].Id) {
                const parts = authObj[0].Id.split('|');
                req.clientId = parts[2] || '';
                req.userId = parseInt(parts[2]) || 0;
                req.userName = parts[1] || null;
            }
        } catch (err) {
            return res.status(200).json({
                ResponseCode: '401',
                ResponseMessage: 'Authorization failed',
                Response: null
            });
        }

        next();
    };
}

module.exports = {
    createAuthMiddleware,
    getClientIp
};
