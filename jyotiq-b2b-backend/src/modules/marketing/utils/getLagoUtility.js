/**
 * GetLagoUtility - NodeJS conversion of GetLagoUtility.cs
 * Contains utility functions for GetLago API integration
 * (subscriptions, encryption/decryption, hash key operations)
 */

const axios = require('axios');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const commonFunction = require('./commonFunction');

// Default log location
const LOG_LOCATION = './logs/';

// Secret key for AES encryption (16 bytes)
const SECRET_KEY = Buffer.from([
    0x01, 0x23, 0x45, 0x67, 0x89, 0xAB, 0xCD, 0xEF,
    0xFE, 0xDC, 0xBA, 0x98, 0x76, 0x54, 0x32, 0x10
]);

// API endpoints
const LAGO_API_URL = 'https://api2.shreedevs.com/api/v1/subscriptions';
const LAGO_AUTH_TOKEN = 'b8357fee-c5e6-442a-bb29-a1e701bc7e3c';

/**
 * Assign a plan to a customer
 * @param {string} custId - Customer ID
 * @param {string} planCode - Plan code
 * @param {string} subId - Subscription ID
 * @param {string} subName - Subscription name
 * @param {string} billingTime - Billing time
 * @returns {Promise<string>} - Response string
 */
async function assignPlanToCustomer(custId, planCode, subId, subName, billingTime) {
    const apiRequest = {
        subscription: {
            external_customer_id: custId,
            plan_code: planCode,
            external_id: subId,
            name: subName,
            subscription_at: new Date().toISOString(),
            billing_time: billingTime
        }
    };

    return postMethod4(LAGO_API_URL, LAGO_AUTH_TOKEN, JSON.stringify(apiRequest));
}

/**
 * POST request with Basic Auth
 * @param {string} url - API URL
 * @param {string} basicAuth - Basic auth token
 * @param {string} jsonPayload - JSON payload string
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethod(url, basicAuth, jsonPayload) {
    try {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (basicAuth && basicAuth !== '') {
            headers['Authorization'] = `Basic ${basicAuth}`;
        }

        const response = await axios.post(url, JSON.parse(jsonPayload), { headers });
        return JSON.stringify(response.data);
    } catch (error) {
        return 'N';
    }
}

/**
 * POST request with Basic Auth v2
 * @param {string} url - API URL
 * @param {string} basicAuth - Basic auth token
 * @param {string} jsonPayload - JSON payload string
 * @returns {Promise<string>} - Response string or error message
 */
async function postMethod2(url, basicAuth, jsonPayload) {
    commonFunction.writeLog(LOG_LOCATION, 'PAYNNOW_SERVER', `PostMethod2 <................>\n${jsonPayload}`);

    try {
        const response = await axios.post(url, JSON.parse(jsonPayload), {
            headers: {
                'Content-Type': 'application/json; charset=UTF-8',
                'Authorization': `Basic ${basicAuth}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'PAYNNOW_SERVER', `PostMethod2 <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        return error.message;
    }
}

/**
 * POST request with app-id and api-key headers
 * @param {string} url - API URL
 * @param {Array<string>} headers - Array with [app-id, api-key]
 * @param {string} jsonPayload - JSON payload string
 * @returns {Promise<string>} - Response string or error message
 */
async function postMethod3(url, headersArray, jsonPayload) {
    commonFunction.writeLog(LOG_LOCATION, 'PAYNNOW_SERVER', `PostMethod3 <................>\n${jsonPayload}`);

    try {
        const response = await axios.post(url, JSON.parse(jsonPayload), {
            headers: {
                'Content-Type': 'application/json; charset=UTF-8',
                'app-id': headersArray[0],
                'api-key': headersArray[1]
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'PAYNNOW_SERVER', `PostMethod3 <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        return error.message;
    }
}

/**
 * POST request with Bearer token
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} jsonPayload - JSON payload string
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethod4(url, token, jsonPayload) {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethod4 <................>\n${jsonPayload}`);

    try {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (token && token !== '') {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await axios.post(url, JSON.parse(jsonPayload), { headers });
        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethod4 <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethod4 Exception <................>\n${error.toString()}`);
        return 'N';
    }
}

/**
 * GET request
 * @param {string} url - API URL
 * @returns {Promise<string>} - Response string or error message
 */
async function getMethod(url) {
    try {
        const response = await axios.get(url, {
            headers: {
                'Content-Type': 'application/json; charset=UTF-8'
            }
        });
        return JSON.stringify(response.data);
    } catch (error) {
        return error.message;
    }
}

/**
 * POST request with multipart form data (RunPaisa API)
 * @param {string} url - API URL
 * @param {string} basicAuth - Basic auth (not used)
 * @param {object} formData - Form data object
 * @returns {Promise<string>} - Response string
 */
async function postMethodMultipart(url, basicAuth, formData) {
    try {
        const params = new URLSearchParams();
        params.append('beneficiaryName', formData.beneficiaryName);
        params.append('orderId', formData.orderId);
        params.append('amount', formData.amount);
        params.append('beneficiaryAccountNumber', formData.beneficiaryAccountNumber);
        params.append('beneficiaryIfscCode', formData.beneficiaryIfscCode);
        params.append('paymentMode', formData.paymentMode);
        params.append('callbackurl', formData.callbackurl);

        const response = await axios.post(url, params.toString(), {
            headers: {
                'Content-Type': 'multipart/form-data',
                'client_id': '1234567890',
                'token': '4dlGs6hSf0ZaviFDJWBkP2rtnKoI9mQCHjMxqRcyX5Tw3b2NgVe3pzO1Y8EU7LA1677087110',
                'Cookie': 'ci_session=e1f3iha44f50icebtb7kvbhds9ajn8s2'
            }
        });

        return typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    } catch (error) {
        console.error('Error:', error.message);
        return '';
    }
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {Array<string>} - Array of validation error messages
 */
function validatePassword(password) {
    const messages = [];

    if (!/[a-z]/.test(password)) {
        messages.push('Password must contain at least one lowercase letter.');
    }

    if (!/[A-Z]/.test(password)) {
        messages.push('Password must contain at least one uppercase letter.');
    }

    if (!/\d/.test(password)) {
        messages.push('Password must contain at least one digit.');
    }

    if (!/[^a-zA-Z0-9]/.test(password)) {
        messages.push('Password must contain at least one special character.');
    }

    if (password.length < 8) {
        messages.push('Password must have a minimum length of 8 characters.');
    }

    return messages;
}

/**
 * AES Encryption
 * @param {string} plainText - Text to encrypt
 * @returns {string} - Base64 encoded encrypted string
 */
function encrypt(plainText) {
    try {
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv('aes-128-cbc', SECRET_KEY, iv);

        let encrypted = cipher.update(plainText, 'utf8');
        encrypted = Buffer.concat([encrypted, cipher.final()]);

        // Combine IV and encrypted data
        const combined = Buffer.concat([iv, encrypted]);
        return combined.toString('base64');
    } catch (error) {
        console.error('Encryption error:', error);
        return '';
    }
}

/**
 * AES Decryption
 * @param {string} cipherText - Base64 encoded encrypted string
 * @returns {string} - Decrypted text
 */
function decrypt(cipherText) {
    try {
        const cipherBytes = Buffer.from(cipherText, 'base64');

        // Extract IV (first 16 bytes) and encrypted data
        const iv = cipherBytes.slice(0, 16);
        const encryptedData = cipherBytes.slice(16);

        const decipher = crypto.createDecipheriv('aes-128-cbc', SECRET_KEY, iv);

        let decrypted = decipher.update(encryptedData);
        decrypted = Buffer.concat([decrypted, decipher.final()]);

        return decrypted.toString('utf8');
    } catch (error) {
        console.error('Decryption error:', error);
        return '';
    }
}

/**
 * Check if datetime is within 2 minutes (120 minutes actually based on code)
 * @param {string} dateTimeString - DateTime in format 'yyyy-MM-dd HH:mm:ss'
 * @returns {boolean} - True if within time limit
 */
function isWithin2Minutes(dateTimeString) {
    try {
        const inputDateTime = new Date(dateTimeString.replace(' ', 'T'));
        if (isNaN(inputDateTime.getTime())) {
            return false;
        }

        const now = new Date();
        const timeDifference = (now - inputDateTime) / 1000 / 60; // in minutes
        return timeDifference <= 120;
    } catch (error) {
        return false;
    }
}

/**
 * Decrypt hash key and validate
 * @param {string} cipherText - Encrypted hash key
 * @returns {object} - Decoded hash key object
 */
function decryptHashKey(cipherText) {
    const hashKeyDecoded = {
        user_code: '',
        user_device: '',
        user_key_msg: 'Invalid Hash Key',
        user_key_time: ''
    };

    const decryptedData = decrypt(cipherText);

    if (decryptedData.includes('|')) {
        const vars = decryptedData.split('|');
        const timeStamp = vars[1];

        if (isWithin2Minutes(timeStamp)) {
            hashKeyDecoded.user_key_msg = 'Y';
            hashKeyDecoded.user_code = vars[0];
            hashKeyDecoded.user_device = vars[2];
            hashKeyDecoded.user_key_time = vars[1];
            return hashKeyDecoded;
        } else {
            hashKeyDecoded.user_key_msg = 'Hash Key Expired';
            return hashKeyDecoded;
        }
    }

    return hashKeyDecoded;
}

/**
 * Decrypt hash key with extended info
 * @param {string} cipherText - Encrypted hash key
 * @returns {object} - Decoded hash key object with location data
 */
function decryptHashKey2(cipherText) {
    const hashKeyDecoded = {
        user_code: '',
        user_device: '',
        user_mac: '',
        user_ip: '',
        user_key_msg: 'Invalid Hash Key',
        user_key_time: '',
        latitude: '',
        longitude: '',
        location: ''
    };

    const decryptedData = decrypt(cipherText);

    if (decryptedData.includes('|')) {
        const vars = decryptedData.split('|');
        const timeStamp = vars[1];

        if (isWithin2Minutes(timeStamp)) {
            hashKeyDecoded.user_key_msg = 'Y';
            hashKeyDecoded.user_code = vars[0];
            hashKeyDecoded.user_device = vars[2];
            hashKeyDecoded.user_key_time = vars[1];
            hashKeyDecoded.latitude = vars[3] || '';
            hashKeyDecoded.longitude = vars[4] || '';
            hashKeyDecoded.user_ip = vars[5] || '';
            hashKeyDecoded.user_mac = vars[6] || '';
            hashKeyDecoded.location = vars[7] || '';
            return hashKeyDecoded;
        } else {
            hashKeyDecoded.user_key_msg = 'Hash Key Expired';
            return hashKeyDecoded;
        }
    }

    return hashKeyDecoded;
}

/**
 * Check hash key and return decoded data
 * @param {string} hashKey - Encrypted hash key
 * @param {string} functionName - Function name for tracking
 * @param {string} url - URL for tracking
 * @returns {object} - Decoded hash key object
 */
function hashKeyCheck(hashKey, functionName, url) {
    if (hashKey && hashKey.length > 0) {
        const decryptedData = decryptHashKey2(hashKey);
        if (decryptedData.user_key_msg === 'Y') {
            return decryptedData;
        }
    }
    return { user_key_msg: 'N' };
}

/**
 * Save base64 image to file
 * @param {string} base64 - Base64 encoded image
 * @param {string} imageName - File name (without extension)
 * @param {string} uploadPath - Upload directory path
 * @returns {boolean} - True if successful
 */
function loadBase64(base64, imageName, uploadPath) {
    try {
        const buffer = Buffer.from(base64, 'base64');
        const filePath = path.join(uploadPath, `${imageName}.jpeg`);

        // Ensure directory exists
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }

        fs.writeFileSync(filePath, buffer);
        return true;
    } catch (error) {
        console.error('Error saving base64 image:', error);
        return false;
    }
}

/**
 * Decrypt YesBank AEPS request
 * @param {string} cipherText - Encrypted request
 * @returns {string} - Decrypted JSON string
 */
function decryptYesBankAepsRequest(cipherText) {
    try {
        const decryptedData = decrypt(cipherText);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `decryptYesBankAepsRequest <................>\n${decryptedData}`);
        return decryptedData;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `Exception Block <................>\n${error.toString()}`);
        return '';
    }
}

/**
 * Decrypt YesBank AEPS request v2
 * @param {string} cipherText - Encrypted request
 * @returns {string} - Decrypted data
 */
function decryptYesBankAepsRequest2(cipherText) {
    return decrypt(cipherText);
}

/**
 * Get token details from encrypted data
 * @param {string} cipherText - Encrypted data
 * @returns {Array<string>} - Array of token details
 */
function getTokenDetailsFromEncryptedData(cipherText) {
    const decryptedData = decrypt(cipherText);
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `getTokenDetailsFromEncryptedData <................>\n${decryptedData}`);

    if (decryptedData.includes('|')) {
        const returnRes = decryptedData.split('|');
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `getTokenDetailsFromEncryptedData <................>\n${JSON.stringify(returnRes)}`);
        return returnRes;
    }

    return [];
}

module.exports = {
    assignPlanToCustomer,
    postMethod,
    postMethod2,
    postMethod3,
    postMethod4,
    getMethod,
    postMethodMultipart,
    validatePassword,
    encrypt,
    decrypt,
    isWithin2Minutes,
    decryptHashKey,
    decryptHashKey2,
    hashKeyCheck,
    loadBase64,
    decryptYesBankAepsRequest,
    decryptYesBankAepsRequest2,
    getTokenDetailsFromEncryptedData,
    LAGO_API_URL,
    LAGO_AUTH_TOKEN
};
