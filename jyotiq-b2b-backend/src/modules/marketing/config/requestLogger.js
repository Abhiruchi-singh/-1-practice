/**
 * RequestLogger - Replicates C# CommonFunction.WriteLog() format
 * 
 * C# entry log format:
 *   " Auth oAuth 1  User ID: {userId} {timestamp} IP: {ipAddress}  <................>\r\n{serializedRequest}"
 * 
 * C# error log format:
 *   " Auth oAuth 5  User ID: {userId} {timestamp} IP: {ipAddress}  <................>\r\n{serializedError}"
 */

const commonFunction = require('../utils/commonFunction');
const configKeys = require('./configKeys');

/**
 * Log an incoming request (mirrors C# "Auth oAuth 1" entry log)
 * @param {string} controllerName - e.g. 'WhatsappController'
 * @param {string} actionName - e.g. 'addWhatsappCredentials'
 * @param {number|string} userId - extracted from auth, default 0
 * @param {string} ipAddress - client IP
 * @param {object} requestBody - req.body to serialize
 */
function logRequest(controllerName, actionName, userId, ipAddress, requestBody) {
    const timestamp = new Date().toString();
    const serializedBody = safeStringify(requestBody);
    const message = ` ${actionName} ${timestamp} IP: ${ipAddress}  <................>\r\n${serializedBody}`;
    commonFunction.writeLog(configKeys.LogLocation, controllerName, message);
}

/**
 * Log an error (mirrors C# "Auth oAuth 5" catch log)
 * @param {string} controllerName - e.g. 'WhatsappController'
 * @param {string} actionName - e.g. 'addWhatsappCredentials'
 * @param {number|string} userId - extracted from auth, default 0
 * @param {string} ipAddress - client IP
 * @param {Error} error - the caught error
 */
function logError(controllerName, actionName, userId, ipAddress, error) {
    const timestamp = new Date().toString();
    const serializedError = safeStringify({
        message: error.message,
        stack: error.stack,
        name: error.name
    });
    const message = ` Auth oAuth 5  User ID: ${userId} ${timestamp} IP: ${ipAddress}  <................>\r\n${serializedError}`;
    commonFunction.writeLog(configKeys.LogLocation, controllerName, message);
}

/**
 * Safe JSON.stringify that won't throw
 */
function safeStringify(obj) {
    try {
        return JSON.stringify(obj);
    } catch (e) {
        return String(obj);
    }
}

module.exports = {
    logRequest,
    logError
};
