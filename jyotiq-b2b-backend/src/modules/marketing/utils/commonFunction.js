/**
 * CommonFunction - NodeJS conversion of CommonFunction.cs
 * Contains common utility functions for HTTP requests, encryption/decryption,
 * logging, and other helper methods.
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');
const querystring = require('querystring');

/**
 * Sends a POST request to get hash key
 * @param {string} hashKeyEncryptionUrl - The URL for hash key encryption
 * @param {string} hashValue - The hash value token
 * @returns {Promise<object>} - The response object
 */
async function getHashKey(hashKeyEncryptionUrl, hashValue) {
    try {
        const postData = querystring.stringify({ token: hashValue });
        const response = await axios.post(hashKeyEncryptionUrl, postData, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Sends a POST request for encryption
 * @param {string} encryptionPrivateUrl - The URL for encryption
 * @param {string} token - The token to encrypt
 * @returns {Promise<object>} - The response object
 */
async function encryption(encryptionPrivateUrl, token) {
    try {
        const postData = querystring.stringify({ token: token });
        const response = await axios.post(encryptionPrivateUrl, postData, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Sends a DMT (Direct Money Transfer) request
 * @param {string} url - The API URL
 * @param {string} encrypt - The encrypted request data
 * @param {string} auth - The authorization header value
 * @returns {Promise<object>} - The response object
 */
async function dmt(url, encrypt, auth) {
    try {
        const obj = { eReq: encrypt.trim() };
        const response = await axios.post(url, obj, {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'Auth': auth
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Sends a POST request for decryption
 * @param {string} decryptionPrivateUrl - The URL for decryption
 * @param {string} token - The token to decrypt
 * @returns {Promise<object>} - The response object
 */
async function decryption(decryptionPrivateUrl, token) {
    try {
        const postData = querystring.stringify({ token: token });
        const response = await axios.post(decryptionPrivateUrl, postData, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Generates a unique agent ID
 * @returns {string} - The generated agent ID
 */
function agentId() {
    const rand = Math.floor(Math.random() * 10000) + 1;
    const now = new Date();
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const milliseconds = now.getMilliseconds().toString().padStart(3, '0').substring(0, 2);
    return `${rand}${seconds}${milliseconds}`;
}

/**
 * Writes a log message to a file
 * @param {string} logLocation - The base directory for logs
 * @param {string} strFileName - The log file category name
 * @param {string} strMessage - The message to log
 * @returns {boolean} - True if successful, false otherwise
 */
function writeLog(logLocation, strFileName, strMessage) {
    try {
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-GB', { 
            day: '2-digit', 
            month: 'short', 
            year: 'numeric' 
        }).replace(/ /g, '-');
        
        const logDir = path.join(logLocation, strFileName);
        const logFilePath = path.join(logDir, `${dateStr}_LOG_${strFileName.toUpperCase()}.txt`);
        
        // Create directory if it doesn't exist
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true });
        }
        
        // Append to log file
        fs.appendFileSync(logFilePath, strMessage + '\n');
        return true;
    } catch (error) {
        console.error('Error writing log:', error);
        return false;
    }
}

/**
 * Sends a KYC encryption request (synchronous style)
 * @param {string} encryptionPrivateUrl - The URL for encryption
 * @param {string} pkey - The public key
 * @param {string} diiv - The IV value
 * @param {string} ddata - The data to encrypt
 * @param {string} token - The token
 * @returns {Promise<object>} - The response object
 */
async function kycEncryption(encryptionPrivateUrl, pkey, diiv, ddata, token) {
    try {
        const postData = querystring.stringify({
            pkey: pkey,
            diiv: diiv,
            ddata: ddata,
            token: token
        });
        const response = await axios.post(encryptionPrivateUrl, postData, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Sends a KYC decryption request
 * @param {string} decryptionPrivateUrl - The URL for decryption
 * @param {string} key - The decryption key
 * @param {string} iv - The IV value
 * @param {string} data - The data to decrypt
 * @returns {Promise<object>} - The response object
 */
async function kycDecryption(decryptionPrivateUrl, key, iv, data) {
    try {
        const postData = querystring.stringify({
            dkey: key,
            diiv: iv,
            ddata: data
        });
        const response = await axios.post(decryptionPrivateUrl, postData, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Sends a SOR (Statement of Record) request
 * @param {string} url - The API URL
 * @param {string} token - The token header
 * @param {string} key - The key header
 * @param {string} partner - The partner header
 * @param {string} iv - The IV header
 * @param {string} body - The request body
 * @returns {Promise<object>} - The response object
 */
async function sor(url, token, key, partner, iv, body) {
    try {
        const obj = { body: body };
        const response = await axios.post(url, obj, {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'token': token,
                'key': key,
                'partner': partner,
                'iv': iv
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Sends an AES conversion request for BBPS
 * @param {object} request - The request object
 * @param {string} url - The API URL
 * @returns {Promise<object>} - The response object
 */
async function aesConverterBbps(request, url) {
    try {
        const response = await axios.post(url, request, {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Generates a 6-digit random number
 * @returns {number} - A random number between 100000 and 999999
 */
function sixDigitGenerateRandomNo() {
    const min = 100000;
    const max = 999999;
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Sends a POST notification request
 * @param {string} url - The notification URL
 * @param {string} json - The JSON data as string
 * @returns {Promise<object>} - The response object
 */
async function postNotification(url, json) {
    try {
        const data = typeof json === 'string' ? JSON.parse(json) : json;
        const response = await axios.post(url, data, {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Sends a sightseen function request
 * @param {string} url - The API URL
 * @param {string} encrypt - The encrypted data
 * @param {object} auth - The auth object (currently unused)
 * @returns {Promise<object>} - The response object
 */
async function sightseenFunction(url, encrypt, auth) {
    try {
        const response = await axios.post(url, encrypt, {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

/**
 * Sends a hotel function request (synchronous style using await)
 * @param {string} url - The API URL
 * @param {string} encrypt - The encrypted data
 * @param {object} auth - The auth object (currently unused)
 * @returns {Promise<object>} - The response object
 */
async function hotelFunction(url, encrypt, auth) {
    try {
        const response = await axios.post(url, encrypt, {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
}

module.exports = {
    getHashKey,
    encryption,
    dmt,
    decryption,
    agentId,
    writeLog,
    kycEncryption,
    kycDecryption,
    sor,
    aesConverterBbps,
    sixDigitGenerateRandomNo,
    postNotification,
    sightseenFunction,
    hotelFunction
};
