/**
 * SSOUtils - NodeJS conversion of SSOUtils.cs
 * Contains utility functions for Single Sign-On (SSO) operations
 * including user registration and authentication
 */

const axios = require('axios');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const commonFunction = require('./commonFunction');

// Default log location
const LOG_LOCATION = './logs/';

// SSO API configuration
const SSO_CONFIG = {
    API_URL: 'https://auth.prmoto.com/api/Auth/register2',
    BASIC_AUTH: 'QlVNUFBZX1NTT19TZ0xqdkFSSjVMYlg6dEdoQWxQSEVreDFNY0Jua3c0M3ZYVVhzNDRpNzQ0alFiYmpVMU9ESEI1U0lSdFNERllhWUYxeWVHRkpCWWxacQ=='
};

// Secret key for AES encryption (16 bytes)
const SECRET_KEY = Buffer.from([
    0x01, 0x23, 0x45, 0x67, 0x89, 0xAB, 0xCD, 0xEF,
    0xFE, 0xDC, 0xBA, 0x98, 0x76, 0x54, 0x32, 0x10
]);

/**
 * SSO User Registration
 * @param {string} firstName - User's first name
 * @param {string} lastName - User's last name
 * @param {string} password - User's password
 * @param {string} mobile - User's mobile number
 * @param {string} email - User's email (not used in current implementation)
 * @param {string} dob - Date of birth
 * @param {string} gender - Gender
 * @param {string} countryCode - Country code
 * @returns {Promise<Object>} - OAuth response object
 */
async function ssoRegistration(firstName, lastName, password, mobile, email, dob, gender, countryCode) {
    const apiRequest = {
        callback: '',
        country: countryCode,
        device: 'WEB',
        dob: dob,
        gender: gender,
        firstName: firstName,
        lastName: lastName,
        latitude: '',
        longitude: '',
        password: password,
        productId: '1',
        username: mobile
    };

    const payload = JSON.stringify(apiRequest);
    const res = await postMethod(SSO_CONFIG.API_URL, SSO_CONFIG.BASIC_AUTH, payload);

    try {
        return JSON.parse(res);
    } catch (error) {
        return { error: res };
    }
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
        if (error.response && error.response.status === 400) {
            return JSON.stringify(error.response.data);
        }
        return JSON.stringify({ Status: "02", Message: `API Error: ${error.message}` });
    }
}

/**
 * POST request with Bearer token
 * @param {string} url - API URL
 * @param {string} bearerToken - Bearer token
 * @param {string} jsonPayload - JSON payload string
 * @returns {Promise<string>} - Response string or error message
 */
async function postMethod1(url, bearerToken, jsonPayload) {
    commonFunction.writeLog(LOG_LOCATION, 'PAYNNOW_SERVER', `PostMethod1 <................>\n${jsonPayload}`);

    try {
        const response = await axios.post(url, JSON.parse(jsonPayload), {
            headers: {
                'Content-Type': 'application/json; charset=UTF-8',
                'Authorization': `Bearer ${bearerToken}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'PAYNNOW_SERVER', `PostMethod1 <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        return error.message;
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
        commonFunction.writeLog(LOG_LOCATION, 'PAYNNOW_SERVER', `PostMethod2 Exception <................>\n${error.toString()}`);
        return error.message;
    }
}

/**
 * POST request with app-id and api-key headers
 * @param {string} url - API URL
 * @param {Array<string>} headersArray - Array with [app-id, api-key]
 * @param {string} jsonPayload - JSON payload string
 * @returns {Promise<string>} - Response string or error message
 */
async function postMethod3(url, headersArray, jsonPayload) {
    commonFunction.writeLog(LOG_LOCATION, 'UTILITY', `PostMethod3 <................>\n${jsonPayload}`);

    try {
        const response = await axios.post(url, JSON.parse(jsonPayload), {
            headers: {
                'Content-Type': 'application/json; charset=UTF-8',
                'app-id': headersArray[0],
                'api-key': headersArray[1]
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'UTILITY', `PostMethod3 <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        return error.message;
    }
}

/**
 * POST request with Bearer token v4
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} jsonPayload - JSON payload string
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethod4(url, token, jsonPayload) {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethod4 REQUEST <................>\n${jsonPayload}`);

    try {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (token && token !== '') {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await axios.post(url, JSON.parse(jsonPayload), { headers });
        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethod4 RESPONSE <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethod4 EXCEPTION <................>\n${error.message}`);
        return 'N';
    }
}

/**
 * POST binary file data
 * @param {string} url - API URL
 * @param {string} token - OAuth token
 * @param {string} fileUrl - URL of file to upload
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethodBinary(url, token, fileUrl) {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodBinary REQUEST <................>\n${fileUrl}`);

    try {
        // Download file from URL
        const fileResponse = await axios.get(fileUrl, { responseType: 'arraybuffer' });
        const fileData = Buffer.from(fileResponse.data);

        const headers = {
            'Content-Type': 'image/png',
            'file_offset': '0'
        };

        if (token && token !== '') {
            headers['Authorization'] = `OAuth ${token}`;
        }

        const response = await axios.post(url, fileData, { headers });
        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodBinary RESPONSE <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodBinary EXCEPTION <................>\n${error.message}`);
        return 'N';
    }
}

/**
 * POST with form data (name field)
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} param - Value for 'name' field
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethodFormData(url, token, param) {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData REQUEST <................>\n${param}`);

    try {
        const form = new FormData();
        form.append('name', param);

        const response = await axios.post(url, form, {
            headers: {
                ...form.getHeaders(),
                'Authorization': `Bearer ${token}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData RESPONSE <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData EXCEPTION <................>\n${error.message}`);
        return 'N';
    }
}

/**
 * POST with form data (url field)
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} param - Value for 'url' field
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethodFormData2(url, token, param) {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData2 REQUEST <................>\n${param}`);

    try {
        const form = new FormData();
        form.append('url', param);

        const response = await axios.post(url, form, {
            headers: {
                ...form.getHeaders(),
                'Authorization': `Bearer ${token}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData2 RESPONSE <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData2 EXCEPTION <................>\n${error.message}`);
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
 * GET request with Bearer token
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function getMethodWithToken(url, token) {
    try {
        const headers = {
            'Content-Type': 'application/json; charset=UTF-8'
        };

        if (token && token !== '') {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await axios.get(url, { headers });
        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `GET METHOD RESPONSE <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `GET METHOD EXCEPTION <................>\n${error.message}`);
        return 'N';
    }
}

/**
 * DELETE request with Bearer token
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function deleteMethod(url, token) {
    try {
        const headers = {
            'Content-Type': 'application/json; charset=UTF-8'
        };

        if (token && token !== '') {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await axios.delete(url, { headers });
        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `DELETE METHOD RESPONSE <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `DELETE METHOD EXCEPTION <................>\n${error.message}`);
        return 'N';
    }
}

/**
 * POST multipart form data (RunPaisa API)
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
 * Check if datetime is within 2 minutes (120 seconds)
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
        const timeDifferenceSeconds = (now - inputDateTime) / 1000;

        commonFunction.writeLog(LOG_LOCATION, 'Utility', `Time Diff <................>\n${timeDifferenceSeconds}`);

        return timeDifferenceSeconds >= -120 && timeDifferenceSeconds <= 120;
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

module.exports = {
    ssoRegistration,
    postMethod,
    postMethod1,
    postMethod2,
    postMethod3,
    postMethod4,
    postMethodBinary,
    postMethodFormData,
    postMethodFormData2,
    postMethodMultipart,
    getMethod,
    getMethodWithToken,
    deleteMethod,
    encrypt,
    decrypt,
    isWithin2Minutes,
    decryptHashKey,
    decryptHashKey2,
    SSO_CONFIG
};
