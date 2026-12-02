/**
 * UtilFunction - NodeJS conversion of UtilFunction.cs
 * Contains comprehensive utility functions for SMS, Email, HTTP operations
 * and file uploads
 */

const axios = require('axios');
const FormData = require('form-data');
const commonFunction = require('./commonFunction');

// Default log location
const LOG_LOCATION = './logs/';

/**
 * SMS Payload structure
 * @typedef {Object} SmsPayload
 * @property {string} customerId
 * @property {Array<string>} destinationAddress
 * @property {string} message
 * @property {string} sourceAddress
 * @property {string} messageType
 * @property {string} dltTemplateId
 * @property {string} entityId
 */

/**
 * SMS Config structure
 * @typedef {Object} SmsConfig
 * @property {string} AIRTEL_SMS_URL
 * @property {string} AIRTEL_CUSTOMER_ID
 * @property {string} AIRTEL_ENTITY_ID
 * @property {string} AIRTEL_SOURCE_ADDRESS
 * @property {string} AIRTEL_MESSAGE_TYPE
 * @property {string} AIRTEL_BASIC_AUTH
 */

/**
 * Send SMS via Airtel
 * @param {string} mobile - Mobile number
 * @param {string} templateId - Template ID
 * @param {SmsConfig} smsConfig - SMS configuration
 * @param {Array<string>} vars - Variables to replace in template
 * @returns {Promise<string>} - Response string
 */
async function sendSMSAirtel(mobile, templateId, smsConfig, vars) {
    const text = getSMSFromTemplateId(templateId, vars);

    const payload = {
        customerId: smsConfig.AIRTEL_CUSTOMER_ID,
        destinationAddress: [mobile],
        message: text,
        sourceAddress: smsConfig.AIRTEL_SOURCE_ADDRESS,
        messageType: smsConfig.AIRTEL_MESSAGE_TYPE,
        dltTemplateId: templateId,
        entityId: smsConfig.AIRTEL_ENTITY_ID
    };

    return postMethod(smsConfig.AIRTEL_SMS_URL, smsConfig.AIRTEL_BASIC_AUTH, JSON.stringify(payload));
}

/**
 * Send Email via SendGrid
 * @param {string} url - SendGrid API URL
 * @param {string} token - API token
 * @param {string} emailId - Recipient email
 * @param {string} subject - Email subject
 * @param {string} content - Email content
 * @returns {Promise<string>} - Response string
 */
async function sendEmailSendGrid(url, token, emailId, subject, content) {
    const message = {
        personalizations: [
            {
                to: [{ email: emailId }]
            }
        ],
        from: {
            email: 'admin@bumppy.com'
        },
        subject: subject,
        content: [
            {
                type: 'text/plain',
                value: content
            }
        ]
    };

    return postMethod4(url, token, JSON.stringify(message));
}

/**
 * Get SMS message from template ID
 * @param {string} templateId - Template ID
 * @param {Array<string>} vars - Variables to insert
 * @returns {string} - Formatted SMS message
 */
function getSMSFromTemplateId(templateId, vars) {
    const templates = {
        '1107165400211367602': `Your confirmation code is: ${vars[0]} from ${vars[1]} -BUMPPY`,
        '1107161236177744110': `${vars[0]} is your One-Time-Password (OTP) to login at your BUMPPY account. It is valid for 10 mins. rgdr34jhgfdsa`,
        '1107159495741019024': `OTP: ${vars[0]} is your Bumppy app verification code`,
        '1107159482699172012': `Transfer Rs.${vars[0]} to ${vars[1]} from your Bumppy Wallet. Wallet txn ID: ${vars[2]}`,
        '1107159482703123910': `Received Rs.${vars[0]} from ${vars[1]} in your Bumppy Wallet. Wallet txn ID: ${vars[3]}`,
        '1107159482773942112': `Dear Customer , Thanks for Download Bumppy Media Mobile App . Please Enter the Re-feral Code and Earn Money`,
        '1107165702209392825': `Your confirmation code is: ${vars[0]} - BUMPPY -BUMPPY`,
        '1107159482650090105': `Dear user(${vars[0]}), thanks to Participate in Event Your Bumppy login Details are username:${vars[1]},password:${vars[2]}`,
        '1107166133166398730': `Dear ${vars[0]}, Your profile is now created on our system. Username : ${vars[1]}, password : ${vars[2]} & Tpin: ${vars[3]} Thanks ${vars[4]} - BUMPPY -BUMPPY`,
        '1107166133142676410': `Dear ${vars[0]}, Your wallet credited with amount ${vars[1]} Your current balance is ${vars[2]} Thanks ${vars[3]} - BUMPPY -BUMPPY`,
        '1107166133226099263': `Dear ${vars[0]}, Your TPIN is: ${vars[1]}. Please do not share with anyone. Thanks ${vars[2]} - BUMPPY -BUMPPY`,
        '1107166133181473067': `Dear ${vars[0]}, Your password is: ${vars[1]}. Please do not share with anyone. Thanks ${vars[2]} - BUMPPY -BUMPPY`,
        '1107166133234673914': `Dear ${vars[0]}, Your MPIN is: ${vars[1]}. Please do not share with anyone. Thanks ${vars[2]} - BUMPPY -BUMPPY`,
        '1107166133112378706': `Dear ${vars[0]}, You have requested for reset password and Reset Password is ${vars[1]} From ${vars[2]} - BUMPPY -BUMPPY`,
        '1107166133242891405': `Dear ${vars[0]}, Your Fund Request var for Rs. ${vars[1]} has been Approved. Thanks ${vars[2]} - BUMPPY -BUMPPY`,
        '1107166133266340459': `Dear ${vars[0]}, Your account has been credited with Rs. ${vars[1]}, Your current balance is Rs. ${vars[2]} Thanks ${vars[3]} - BUMPPY -BUMPPY`,
        '1107166133250199253': `Dear ${vars[0]}, Your Fund Request ${vars[1]} for ${vars[2]} has been Rejected. Thanks ${vars[3]} - BUMPPY -BUMPPY`,
        '1107166144595266880': `Dear ${vars[0]}, Your TPIN is: ${vars[1]}. Please do not share with anyone. Thanks ${vars[2]} -BUMPPY`,
        '1107168655942615418': `You need to call ${vars[0]}${vars[1]} Helpline ${vars[2]} for any query -BUMPPY`,
        '1107166144607585266': `Dear ${vars[0]}, Your Fund Request ${vars[1]} for Rs. ${vars[2]} has been Approved. Thanks ${vars[3]} -BUMPPY`,
        '1107166144582549655': `Dear ${vars[0]}, Your wallet credited with amount ${vars[1]} Your current balance is ${vars[2]} Thanks var -BUMPPY`,
        '1107166144624625413': `Dear ${vars[0]}, Your Password is ${vars[1]} User Id is ${vars[2]} T-pin is ${vars[3]}. Thanks for being our partner. ${vars[4]} -BUMPPY`,
        '1107166144602521243': `Dear ${vars[0]}, Your MPIN is: ${vars[1]}. Please do not share with anyone. Thanks ${vars[2]} -BUMPPY`,
        '1107166144586888884': `Dear ${vars[0]}, Your profile is now created on our system. Username : ${vars[1]}, password : ${vars[2]} & Tpin: ${vars[3]} Thanks ${vars[4]} -BUMPPY`,
        '1107166144591277231': `Dear ${vars[0]}, Your password is: ${vars[1]}. Please do not share with anyone. Thanks ${vars[2]} -BUMPPY`,
        '1107168863067748130': `Your Txn of Amt ${vars[0]} against ${vars[1]} dated ${vars[2]} at ${vars[3]} is successful with Agent (${vars[4]}). Check link for more details ${vars[5]}. -BUMPPY`,
        '1107169466578388879': `Load Request Approved from BUMPPY PAYMENTS for amount ${vars[0]} with REF No ${vars[1]} kindly check. -BUMPPY`,
        '1107169528426860733': `Thank you for being a valued member of our retail community. We appreciate your partnership! -BUMPPY`,
        '1107169528419931719': `We want to express our sincere thanks for choosing to work with us. Your loyalty is truly appreciated! -BUMPPY`,
        '1107169528431551648': `Your trust in us is what keeps us going. Thank you for being an essential part of our success. -BUMPPY`,
        '1107169528496743020': `Your success is our success. Thanks for choosing Bumppy Payments! -BUMPPY`,
        '1107169544788959119': `Ganesh Chaturthi kai es Pavitra avsar par Apko or Apke Parivar ko Bumppy Payments ki or se Hardik Shubhkamna! Ganpati Bappa Morya! Thanks for choosing Bumppy Payments! -BUMPPY`,
        '1107169544963232650': `good Afternoon from Bumpy Payments!  Hope your day is running smoothly, just like our payments! Thanks for choosing Bumppy Payments! - BUMPPY`,
        '1107169544959270431': `Good morning from Bumpy Payments!  May your day be filled with positivity and successful transactions! Thanks for choosing Bumppy Payments! - BUMPPY`,
        '1107169708837671375': `New Credit Request Received from ${vars[0]} for amount ${vars[1]} with REF No ${vars[2]} kindly check. -BUMPPY`,
        '1107169708852581255': `Credit Request Approved by Admin for amount ${vars[0]} with REF No ${vars[1]} kindly check. -BUMPPY`,
        '1107169708859732224': `Credit Request Rejected By Admin for amount ${vars[0]} with REF No ${vars[1]} kindly check. -BUMPPY`,
        '1107169708919661586': `Reminder , Kindly Reverse the Amount ${vars[0]} for Credit Request with REF no ${vars[1]} -BUMPPY`,
        '1107169959913780831': `Wishing you a Dhanteras full of joy, happiness, and the blessings of Lord Kubera. Have a prosperous year ahead. Thanks for choosing Bumppy Payments! - BUMPPY`,
        '1107169959919587158': `We hope you have a healthy, prosperous, and blessed Diwali. A very happy Diwali to you and your family from Bumppy Payments! Thanks for choosing Bumppy Payments! - BUMPPY`,
        '1107169959924413836': `May we all learn how to protect each other and share our sorrows to lessen them. Happy Govardhan Puja to you and your family from Bumppy Payments! Thanks for choosing Bumppy Payments!`,
        '1107169959930736041': `Happiness, good health, success, and prosperity is all that a sister wishes for her brother. May you all have a Happy Bhai Dooj from Bumppy Payments! Thanks for choosing Bumppy Payments! - BUMPPY`
    };

    return templates[templateId] || 'No Template';
}

/**
 * POST request with Basic Auth (handles error responses)
 * @param {string} url - API URL
 * @param {string} basicAuth - Basic auth token
 * @param {string} jsonPayload - JSON payload string
 * @returns {Promise<string>} - Response string
 */
async function postMethod(url, basicAuth, jsonPayload) {
    try {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (basicAuth && basicAuth !== '') {
            headers['Authorization'] = `Basic ${basicAuth}`;
        }

        const response = await axios.post(url, jsonPayload === '' ? '' : JSON.parse(jsonPayload), { headers });
        return JSON.stringify(response.data);
    } catch (error) {
        if (error.response && error.response.status === 400) {
            const responseString = JSON.stringify(error.response.data);
            commonFunction.writeLog(LOG_LOCATION, 'Utility', `Bad Request Response <................>\n${responseString}`);
            return responseString;
        }
        commonFunction.writeLog(LOG_LOCATION, 'RAZORPAY_SERVER', `WebException <................>\n${error.message}`);
        return `WebException: ${error.message}`;
    }
}

/**
 * POST request for OAuth token (grant_type=client_credentials)
 * @param {string} url - API URL
 * @param {string} basicAuth - Basic auth token
 * @returns {Promise<string>} - Response string or error message
 */
async function postMethod5(url, basicAuth) {
    try {
        const response = await axios.post(url, 'grant_type=client_credentials', {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': `Basic ${basicAuth}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'PAYNNOW_SERVER', `PostMethod5 <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'PAYNNOW_SERVER', `PostMethod5 Exception <................>\n${error.message}`);
        return error.message;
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
        const response = await axios.post(url, jsonPayload === '' ? '' : JSON.parse(jsonPayload), {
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
        const response = await axios.post(url, jsonPayload === '' ? '' : JSON.parse(jsonPayload), {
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
        const response = await axios.post(url, jsonPayload === '' ? '' : JSON.parse(jsonPayload), {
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
 * POST request with Bearer token v4 (handles 400 errors)
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} jsonPayload - JSON payload string
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethod4(url, token, jsonPayload) {
    commonFunction.writeLog(
        LOG_LOCATION,
        'Utility',
        `PostMethod4 REQUEST <................>\n${jsonPayload}`
    );

    try {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (token && token !== '') {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const payload = jsonPayload === '' ? '' : JSON.parse(jsonPayload);

        const response = await axios.post(url, payload, {
            headers,
            validateStatus: function (status) {
                return status >= 200 && status < 300;
            }
        });

        const responseString = JSON.stringify(response.data);

        commonFunction.writeLog(
            LOG_LOCATION,
            'Utility',
            `PostMethod4 RESPONSE <................>\n${responseString}`
        );

        return responseString;

    } catch (error) {
        if (error.response) {
            const statusCode = error.response.status;
            const responseString = JSON.stringify(error.response.data);

            commonFunction.writeLog(
                LOG_LOCATION,
                'Utility',
                `PostMethod4 ERROR RESPONSE [${statusCode}] <................>\n${responseString}`
            );

            if (statusCode === 400 || statusCode === 500) {
                return responseString;
            }

            return responseString;
        }

        if (error.request) {
            commonFunction.writeLog(
                LOG_LOCATION,
                'Utility',
                `PostMethod4 NO RESPONSE <................>\n${error.message}`
            );
            return JSON.stringify({
                error: {
                    message: 'No response received from server',
                    type: 'NETWORK_ERROR'
                }
            });
        }

        commonFunction.writeLog(
            LOG_LOCATION,
            'Utility',
            `PostMethod4 EXCEPTION <................>\n${error.message}`
        );

        return JSON.stringify({
            error: {
                message: error.message,
                type: 'REQUEST_EXCEPTION'
            }
        });
    }
}

/**
 * POST binary file data
 * @param {string} url - API URL
 * @param {string} token - OAuth token
 * @param {string} fileUrl - URL of file to upload
 * @param {string} contentType - Content type (default: 'image/png')
 * @returns {Promise<string>} - Response string
 */
async function postMethodBinary(url, token, fileUrl, contentType = 'image/png') {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodBinary REQUEST <................>\n${fileUrl}`);

    try {
        // Download file from URL
        const fileResponse = await axios.get(fileUrl, { responseType: 'arraybuffer' });
        const fileData = Buffer.from(fileResponse.data);

        const headers = {
            'Content-Type': contentType,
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
        if (error.response && error.response.status === 400) {
            const responseString = JSON.stringify(error.response.data);
            commonFunction.writeLog(LOG_LOCATION, 'Utility', `Bad Request Response <................>\n${responseString}`);
            return responseString;
        }
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodBinary EXCEPTION <................>\n${error.message}`);
        return 'N';
    }
}

/**
 * POST form data file upload (video/document)
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} fileUrl - URL of file to upload
 * @param {string} mediaType - Media type ('video' or 'document')
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethodFormDataFileUpload(url, token, fileUrl, mediaType = 'video') {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormDataFileUpload REQUEST <................>\n${fileUrl}`);

    try {
        // Download file from URL
        const fileResponse = await axios.get(fileUrl, { responseType: 'arraybuffer' });
        const fileData = Buffer.from(fileResponse.data);

        if (!fileData || fileData.length === 0) {
            throw new Error('Downloaded file is empty.');
        }

        const form = new FormData();
        form.append('messaging_product', 'whatsapp');

        if (mediaType === 'video') {
            form.append('type', 'video');
            form.append('file', fileData, {
                filename: 'video.mp4',
                contentType: 'video/mp4'
            });
        } else {
            form.append('type', 'document');
            form.append('file', fileData, {
                filename: 'document.pdf',
                contentType: 'application/pdf'
            });
        }

        const response = await axios.post(url, form, {
            headers: {
                ...form.getHeaders(),
                'Authorization': `Bearer ${token}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormDataFileUpload RESPONSE <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormDataFileUpload EXCEPTION <................>\n${error.message}`);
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

module.exports = {
    sendSMSAirtel,
    sendEmailSendGrid,
    getSMSFromTemplateId,
    postMethod,
    postMethod1,
    postMethod2,
    postMethod3,
    postMethod4,
    postMethod5,
    postMethodBinary,
    postMethodFormData,
    postMethodFormData2,
    postMethodFormDataFileUpload,
    getMethod,
    getMethodWithToken,
    deleteMethod
};
