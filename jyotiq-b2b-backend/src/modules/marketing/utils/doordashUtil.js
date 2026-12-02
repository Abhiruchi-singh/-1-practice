/**
 * DoordashUtil - NodeJS conversion of DoordashUtil.cs
 * Contains utility functions for Doordash API integration,
 * HTTP methods, JWT token generation, and various API calls.
 */

const axios = require('axios');
const jwt = require('jsonwebtoken');
const FormData = require('form-data');
const commonFunction = require('./commonFunction');

// Doordash API credentials (should be moved to environment variables in production)
const DOORDASH_CREDENTIALS = {
    developer_id: '80f343af-a7b3-4bf1-be24-0f10d6086d07',
    key_id: '931501aa-fcae-4134-9f4f-8916551eee9a',
    signing_secret: 'CcIgZYNt3s7zIlJzCRP4siTHoudthTZp8cZM0Z8BCMw'
};

// Default log location (configurable)
const LOG_LOCATION = './logs/';

/**
 * Generate a JWT token for Doordash API authentication
 * @returns {string} - JWT token or 'N' on error
 */
function generateToken() {
    try {
        // Decode the base64url signing secret
        const decodedSecret = Buffer.from(DOORDASH_CREDENTIALS.signing_secret, 'base64url');

        const header = {
            alg: 'HS256',
            typ: 'JWT',
            'dd-ver': 'DD-JWT-V1'
        };

        const payload = {
            iss: DOORDASH_CREDENTIALS.developer_id,
            aud: 'doordash',
            kid: DOORDASH_CREDENTIALS.key_id,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + 300 // expires in 5 minutes
        };

        const token = jwt.sign(payload, decodedSecret, {
            algorithm: 'HS256',
            header: header
        });

        return token;
    } catch (error) {
        console.error('Error generating token:', error);
        return 'N';
    }
}

/**
 * POST request with Basic Auth
 * @param {string} url - The API URL
 * @param {string} basicAuth - Basic auth string (base64 encoded)
 * @param {string} jsonPayload - JSON payload as string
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
        console.error('PostMethod error:', error.message);
        return 'N';
    }
}

/**
 * POST request with Bearer token auth
 * @param {string} url - The API URL
 * @param {string} bearerToken - Bearer token
 * @param {string} jsonPayload - JSON payload as string
 * @returns {Promise<string>} - Response string
 */
async function postMethod1(url, bearerToken, jsonPayload) {
    commonFunction.writeLog(LOG_LOCATION, 'PAYNOW_SERVER', `PostMethod1 <................>\n${jsonPayload}`);

    try {
        const response = await axios.post(url, JSON.parse(jsonPayload), {
            headers: {
                'Content-Type': 'application/json; charset=UTF-8',
                'Authorization': `Bearer ${bearerToken}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'PAYNOW_SERVER', `PostMethod1 Response <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        if (error.response && error.response.status === 400) {
            const responseString = JSON.stringify(error.response.data);
            commonFunction.writeLog(LOG_LOCATION, 'DOORDASH_SERVER', `Bad Request Response <................>\n${responseString}`);
            return responseString;
        }
        commonFunction.writeLog(LOG_LOCATION, 'RAZORPAY_SERVER', `WebException <................>\n${error.message}`);
        return `WebException: ${error.message}`;
    }
}

/**
 * Fetch a quote from Doordash API
 * @param {string} url - The API URL
 * @param {string} externalDeliveryId - External delivery ID
 * @param {string} pickupAddress - Pickup address
 * @param {string} pickupBusinessName - Pickup business name
 * @param {string} pickupPhoneNumber - Pickup phone number
 * @param {string} pickupExternalBusinessId - Pickup external business ID
 * @param {string} pickupExternalStoreId - Pickup external store ID
 * @param {string} dropoffAddress - Dropoff address
 * @returns {Promise<string>} - Response string
 */
async function fetchQuote(url, externalDeliveryId, pickupAddress, pickupBusinessName,
    pickupPhoneNumber, pickupExternalBusinessId, pickupExternalStoreId, dropoffAddress) {

    const token = generateToken();

    const createQuoteRequest = {
        external_delivery_id: externalDeliveryId,
        locale: 'en-US',
        order_fulfillment_method: 'standard',
        origin_facility_id: 'MERCHANTA-CA-1',
        pickup_address: pickupAddress,
        pickup_business_name: pickupBusinessName,
        pickup_phone_number: pickupPhoneNumber,
        pickup_instructions: 'Go to the bar for pick up.',
        pickup_reference_tag: 'Order number 61',
        pickup_external_business_id: pickupExternalBusinessId,
        pickup_external_store_id: pickupExternalStoreId,
        pickup_verification_metadata: {
            verification_type: 'SCAN_BARCODE',
            verification_code: '12345',
            verification_format: 'CODE_39'
        },
        dropoff_address: dropoffAddress,
        dropoff_business_name: 'The Avery Condominium',
        dropoff_location: {
            lat: 123.1312343,
            lng: -37.2144343
        },
        dropoff_phone_number: '+16505555555',
        dropoff_instructions: 'Enter gate code 1234 on the callbox.',
        dropoff_contact_given_name: 'John',
        dropoff_contact_family_name: 'Doe',
        dropoff_contact_send_notifications: true,
        dropoff_options: {
            signature: 'required',
            id_verification: 'required',
            proof_of_delivery: 'photo_required'
        },
        dropoff_address_components: {
            street_address: '901 Market Street',
            sub_premise: 'Apt. 121',
            city: 'San Francisco',
            state: 'CA',
            zip_code: 94103,
            country: 'US'
        },
        dropoff_pin_code_verification_metadata: {
            pin_code_type: 'customer_phone_number',
            pin_code_value: '1234'
        },
        shopping_options: {
            payment_method: 'red_card',
            payment_barcode: '12345',
            payment_gift_cards: ['123443434', '123443435'],
            ready_for_pickup_by: new Date().toISOString(),
            dropoff_contact_loyalty_number: '1234-5678-9876-5432-1'
        },
        order_value: 1999,
        items: [
            {
                name: 'Mega Bean and Cheese Burrito',
                description: 'Mega Burrito contains the biggest beans of the land with extra cheese.',
                quantity: 2,
                external_id: '123-123443434b',
                external_instance_id: 12,
                volume: 5.3,
                weight: 2.8,
                length: 2.8,
                width: 2.8,
                height: 2.8,
                price: 1000,
                barcode: 12342830041,
                adjustment_details: {
                    addition_source: 'dasher'
                }
            }
        ],
        contactless_dropoff: false,
        action_if_undeliverable: 'return_to_pickup',
        tip: 599,
        order_contains: {
            alcohol: false,
            pharmacy_items: false,
            age_restricted_pharmacy_items: false,
            tobacco: false,
            hemp: false,
            otc: false
        },
        dasher_allowed_vehicles: ['car', 'bicycle', 'walking'],
        dropoff_requires_signature: false,
        dropoff_cash_on_delivery: 1999,
        order_route_items: ['check']
    };

    const payload = JSON.stringify(createQuoteRequest);
    return await postMethod1(url, token, payload);
}

/**
 * PUT request with Bearer token auth
 * @param {string} url - The API URL
 * @param {string} bearerToken - Bearer token
 * @param {string} jsonPayload - JSON payload as string
 * @returns {Promise<string>} - Response string
 */
async function putMethod(url, bearerToken, jsonPayload) {
    commonFunction.writeLog(LOG_LOCATION, 'DOORDASH_SERVER', `PutMethod <................>\n${jsonPayload}`);

    try {
        const response = await axios.put(url, JSON.parse(jsonPayload), {
            headers: {
                'Content-Type': 'application/json; charset=UTF-8',
                'Authorization': `Bearer ${bearerToken}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'DOORDASH_SERVER', `PutMethod Response <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        if (error.response && error.response.status === 400) {
            const responseString = JSON.stringify(error.response.data);
            commonFunction.writeLog(LOG_LOCATION, 'DOORDASH_SERVER', `Bad Request Response <................>\n${responseString}`);
            return responseString;
        }
        commonFunction.writeLog(LOG_LOCATION, 'DOORDASH_SERVER', `WebException <................>\n${error.message}`);
        return `WebException: ${error.message}`;
    }
}

/**
 * POST request with Basic Auth (different format)
 * @param {string} url - The API URL
 * @param {string} basicAuth - Basic auth string
 * @param {string} jsonPayload - JSON payload as string
 * @returns {Promise<string>} - Response string
 */
async function postMethod2(url, basicAuth, jsonPayload) {
    commonFunction.writeLog(LOG_LOCATION, 'PAYNOW_SERVER', `PostMethod2 <................>\n${jsonPayload}`);

    try {
        const response = await axios.post(url, JSON.parse(jsonPayload), {
            headers: {
                'Content-Type': 'application/json; charset=UTF-8',
                'Authorization': `Basic ${basicAuth}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'PAYNOW_SERVER', `PostMethod2 Response <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'PAYNOW_SERVER', `PostMethod2 Exception <................>\n${error.toString()}`);
        return error.message;
    }
}

/**
 * POST request with custom headers (app-id, api-key)
 * @param {string} url - The API URL
 * @param {Array<string>} headers - Array containing [appId, apiKey]
 * @param {string} jsonPayload - JSON payload as string
 * @returns {Promise<string>} - Response string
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
        commonFunction.writeLog(LOG_LOCATION, 'UTILITY', `PostMethod3 Response <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        return error.message;
    }
}

/**
 * POST request with Bearer token (similar to postMethod1)
 * @param {string} url - The API URL
 * @param {string} token - Bearer token
 * @param {string} jsonPayload - JSON payload as string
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
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethod4 EXCEPTION <................>\n${error.toString()}`);
        return 'N';
    }
}

/**
 * POST binary file data
 * @param {string} url - The API URL
 * @param {string} token - OAuth token
 * @param {string} fileUrl - URL of the file to upload
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethodBinary(url, token, fileUrl) {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodBinary REQUEST <................>\n${fileUrl}`);

    try {
        // Download the file first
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
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodBinary EXCEPTION <................>\n${error.toString()}`);
        return 'N';
    }
}

/**
 * POST request with form data (name field)
 * @param {string} url - The API URL
 * @param {string} token - Bearer token
 * @param {string} param - Value for the 'name' form field
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethodFormData(url, token, param) {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData REQUEST <................>\n${param}`);

    try {
        const formData = new FormData();
        formData.append('name', param);

        const response = await axios.post(url, formData, {
            headers: {
                ...formData.getHeaders(),
                'Authorization': `Bearer ${token}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData RESPONSE <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData EXCEPTION <................>\n${error.message}`);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData EXCEPTION <................>\n${error.toString()}`);
        return 'N';
    }
}

/**
 * POST request with form data (url field)
 * @param {string} url - The API URL
 * @param {string} token - Bearer token
 * @param {string} param - Value for the 'url' form field
 * @returns {Promise<string>} - Response string or 'N' on error
 */
async function postMethodFormData2(url, token, param) {
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData2 REQUEST <................>\n${param}`);

    try {
        const formData = new FormData();
        formData.append('url', param);

        const response = await axios.post(url, formData, {
            headers: {
                ...formData.getHeaders(),
                'Authorization': `Bearer ${token}`
            }
        });

        const responseString = JSON.stringify(response.data);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData2 RESPONSE <................>\n${responseString}`);
        return responseString;
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData2 EXCEPTION <................>\n${error.message}`);
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `PostMethodFormData2 EXCEPTION <................>\n${error.toString()}`);
        return 'N';
    }
}

/**
 * Simple GET request
 * @param {string} url - The API URL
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
 * @param {string} url - The API URL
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
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `GET METHOD EXCEPTION <................>\n${error.toString()}`);
        return 'N';
    }
}

/**
 * DELETE request with Bearer token
 * @param {string} url - The API URL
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
        commonFunction.writeLog(LOG_LOCATION, 'Utility', `DELETE METHOD EXCEPTION <................>\n${error.toString()}`);
        return 'N';
    }
}

/**
 * POST request with multipart form data for RunPaisa API
 * @param {string} url - The API URL
 * @param {string} basicAuth - Basic auth (unused in this implementation)
 * @param {object} formData - Form data object with beneficiary details
 * @returns {Promise<string>} - Response string
 */
async function postMethodMultipart(url, basicAuth, formDataObj) {
    try {
        const formData = new FormData();
        formData.append('beneficiaryName', formDataObj.beneficiaryName);
        formData.append('orderId', formDataObj.orderId);
        formData.append('amount', formDataObj.amount);
        formData.append('beneficiaryAccountNumber', formDataObj.beneficiaryAccountNumber);
        formData.append('beneficiaryIfscCode', formDataObj.beneficiaryIfscCode);
        formData.append('paymentMode', formDataObj.paymentMode);
        formData.append('callbackurl', formDataObj.callbackurl);

        const response = await axios.post(url, formData, {
            headers: {
                ...formData.getHeaders(),
                'client_id': '1234567890',
                'token': '4dlGs6hSf0ZaviFDJWBkP2rtnKoI9mQCHjMxqRcyX5Tw3b2NgVe3pzO1Y8EU7LA1677087110',
                'Cookie': 'ci_session=e1f3iha44f50icebtb7kvbhds9ajn8s2'
            },
            maxRedirects: 5
        });

        return JSON.stringify(response.data);
    } catch (error) {
        console.error('Error:', error.message);
        return '';
    }
}

module.exports = {
    generateToken,
    postMethod,
    postMethod1,
    postMethod2,
    postMethod3,
    postMethod4,
    putMethod,
    fetchQuote,
    postMethodBinary,
    postMethodFormData,
    postMethodFormData2,
    getMethod,
    getMethodWithToken,
    deleteMethod,
    postMethodMultipart,
    DOORDASH_CREDENTIALS
};
