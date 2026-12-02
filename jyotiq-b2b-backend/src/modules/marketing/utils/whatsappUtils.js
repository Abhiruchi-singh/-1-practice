/**
 * WhatsappUtils - NodeJS conversion of WhatsappUtils.cs
 * Contains utility functions for WhatsApp Business API integration
 * including template execution, message sending, and interactive messages
 */

const utilFunction = require('./utilFunction');
const commonFunction = require('./commonFunction');

// Default log location
const LOG_LOCATION = './logs/';

/**
 * Execute WhatsApp template message
 * @param {string} url - WhatsApp API URL
 * @param {string} token - Bearer token
 * @param {string} templateName - Template name
 * @param {Array<string>} contacts - Contact phone numbers
 * @param {Array<string>} parameters - Body parameters
 * @param {Array<string>} headerParameter - Header parameters
 * @param {string} languageCode - Language code (e.g., 'en')
 * @returns {Promise<string>} - API response
 */
async function executeWhatsappTemplate(url, token, templateName, contacts, parameters, headerParameter, languageCode) {
    const components = [];
    const parameters2 = [];
    const headerParameters2 = [];

    // Build body parameters
    for (const e of parameters) {
        parameters2.push({
            type: 'text',
            text: e
        });
    }

    // Build header parameters
    for (const e of headerParameter) {
        if (e.includes('.png')) {
            headerParameters2.push({
                type: 'image',
                image: {
                    link: e
                }
            });
        } else if (/^[0-9]/.test(e)) {
            headerParameters2.push({
                type: 'video',
                video: {
                    id: e
                }
            });
        } else {
            headerParameters2.push({
                type: 'text',
                text: e
            });
        }
    }

    if (headerParameters2.length > 0) {
        components.push({
            parameters: headerParameters2,
            type: 'header'
        });
    }

    if (parameters2.length > 0) {
        components.push({
            parameters: parameters2,
            type: 'body'
        });
    }

    const contactFiltered = contacts.map(cont => cont.replace(/ /g, ''));

    const req = {
        messaging_product: 'whatsapp',
        type: 'template',
        template: {
            components: components,
            language: {
                code: languageCode
            },
            name: templateName
        },
        to: contactFiltered
    };

    const payload = JSON.stringify(req, null, 2);
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `NEW REQUEST <................>\n${payload}`);

    return utilFunction.postMethod4(url, token, payload);
}

/**
 * Execute WhatsApp template message v1 (with format parameter)
 * @param {string} url - WhatsApp API URL
 * @param {string} token - Bearer token
 * @param {string} templateName - Template name
 * @param {Array<string>} contacts - Contact phone numbers
 * @param {Array<string>} parameters - Body parameters
 * @param {Array<string>} headerParameter - Header parameters
 * @param {string} languageCode - Language code
 * @param {string} format - Format type ('video', 'document', etc.)
 * @returns {Promise<string>} - API response
 */
async function executeWhatsappTemplateV1(url, token, templateName, contacts, parameters, headerParameter, languageCode, format, buttonParameters = []) {
    const components = [];
    const parameters2 = [];
    const headerParameters2 = [];

    // Build body parameters
    for (const e of parameters) {
        parameters2.push({
            type: 'text',
            text: e
        });
    }

    // Build header parameters
    for (const e of headerParameter) {
        if (e.includes('.png') || e.includes(".jpg")) {
            headerParameters2.push({
                type: 'image',
                image: {
                    link: e
                }
            });
        } else if (format === 'video') {
            headerParameters2.push({
                type: 'video',
                video: {
                    id: e
                }
            });
        } else if (format === 'document') {
            headerParameters2.push({
                type: 'document',
                document: {
                    id: e
                }
            });
        } else if (/^[0-9]/.test(e)) {
            headerParameters2.push({
                type: 'video',
                video: {
                    id: e
                }
            });
        } else {
            headerParameters2.push({
                type: 'text',
                text: e
            });
        }
    }

    if (headerParameters2.length > 0) {
        components.push({
            parameters: headerParameters2,
            type: 'header'
        });
    }

    if (parameters2.length > 0) {
        components.push({
            parameters: parameters2,
            type: 'body'
        });
    }

    // BUTTON PARAMETERS
    for (const button of buttonParameters) {

        const buttonComponent = {
            type: "button",
            sub_type: button.sub_type,
            index: String(button.index),
            parameters: []
        };

        for (const param of button.parameters) {

            buttonComponent.parameters.push({
                type: "text",
                text: param
            });

        }

        components.push(buttonComponent);
    }

    const contactFiltered = contacts.map(cont => cont.replace(/ /g, ''));

    const req = {
        messaging_product: 'whatsapp',
        type: 'template',
        template: {
            components: components,
            language: {
                code: languageCode
            },
            name: templateName
        },
        to: contactFiltered
    };

    const payload = JSON.stringify(req, null, 2);
    commonFunction.writeLog(LOG_LOCATION, 'Utility', `NEW REQUEST <................>\n${payload}`);

    return utilFunction.postMethod4(url, token, payload);
}

/**
 * Check if string contains only digits
 * @param {string} input - Input string
 * @returns {boolean} - True if contains only digits
 */
function containOnlyDigits(input) {
    return /^\d+$/.test(input);
}

/**
 * Create WhatsApp template
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} payload - Template payload
 * @returns {Promise<string>} - API response
 */
async function createWhatsappTemplate(url, token, payload) {
    return utilFunction.postMethod4(url, token, payload);
}

/**
 * Create WhatsApp image template (step 1)
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @returns {Promise<string>} - API response
 */
async function createWhatsappImageTemplate1(url, token) {
    return utilFunction.postMethod4(url, token, '');
}

/**
 * Create WhatsApp image template (step 2 - binary upload)
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} image - Image URL
 * @param {string} contentType - Content type (default: 'image/png')
 * @returns {Promise<string>} - API response
 */
async function createWhatsappImageTemplate2(url, token, image, contentType = 'image/png') {
    return utilFunction.postMethodBinary(url, token, image, contentType);
}

/**
 * Upload media to WhatsApp
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} image - Media URL
 * @param {string} mediaType - Media type ('video' or 'document')
 * @returns {Promise<Object>} - Media upload response
 */
async function uploadMediaAsync(url, token, image, mediaType = 'video') {
    const apiResponse = await utilFunction.postMethodFormDataFileUpload(url, token, image, mediaType);

    try {
        return JSON.parse(apiResponse);
    } catch (error) {
        return { error: apiResponse };
    }
}

/**
 * Edit WhatsApp template
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} payload - Template payload
 * @returns {Promise<string>} - API response
 */
async function editWhatsappTemplate(url, token, payload) {
    return utilFunction.postMethod4(url, token, payload);
}

/**
 * Send WhatsApp message
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @param {string} payload - Message payload
 * @returns {Promise<string>} - API response
 */
async function sendMessage(url, token, payload) {
    return utilFunction.postMethod4(url, token, payload);
}

/**
 * Remove emojis from string
 * @param {string} input - Input string
 * @returns {string} - String without emojis
 */
function removeEmojis(input) {
    if (!input) return input;

    // Remove emoji characters using regex
    return input.replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '');
}

/**
 * Format address from WhatsApp order address form values
 * @param {Object} addressJsonDecoded - Address object with values
 * @returns {string} - Formatted address string
 */
function formatAddress(addressJsonDecoded) {
    let addressString = '';

    if (addressJsonDecoded.values) {
        if (addressJsonDecoded.values.building_name) {
            addressString += ` ${addressJsonDecoded.values.building_name},`;
        }
        if (addressJsonDecoded.values.address) {
            addressString += ` ${addressJsonDecoded.values.address},`;
        }
        if (addressJsonDecoded.values.landmark_area) {
            addressString += ` ${addressJsonDecoded.values.landmark_area},`;
        }
        if (addressJsonDecoded.values.city) {
            addressString += ` ${addressJsonDecoded.values.city},`;
        }
        if (addressJsonDecoded.values.state) {
            addressString += ` ${addressJsonDecoded.values.state}`;
        }
        if (addressJsonDecoded.values.in_pin_code) {
            addressString += ` ${addressJsonDecoded.values.in_pin_code}`;
        }
    }

    return addressString;
}

/**
 * Get WhatsApp templates
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @returns {Promise<string>} - API response
 */
async function whatsappTemplates(url, token) {
    return utilFunction.getMethodWithToken(url, token);
}

/**
 * Get particular WhatsApp template
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @returns {Promise<string>} - API response
 */
async function whatsappPerticularTemplates(url, token) {
    return utilFunction.getMethodWithToken(url, token);
}

/**
 * Delete WhatsApp template
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @returns {Promise<string>} - API response
 */
async function whatsappDeleteTemplate(url, token) {
    return utilFunction.deleteMethod(url, token);
}

/**
 * Create template payloads for various WhatsApp interactive messages
 * @param {string} templateId - Template identifier
 * @param {Array<string>} vars - Variables for the template
 * @returns {string} - JSON payload string
 */
function createTemplatePayLoads(templateId, vars) {
    let payload = '';

    switch (templateId) {
        case 'catelog_shoot':
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'catalog_message',
                    body: {
                        text: vars[1]
                    },
                    action: {
                        name: 'catalog_message'
                    },
                    footer: {
                        text: 'Best grocery deals on WhatsApp!'
                    }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;

        case 'business_services_options': {
            const orderTypes = vars[1];
            const reqButtons = [];

            if (orderTypes.includes('new_order')) {
                reqButtons.push({ type: 'reply', reply: { id: 'new-order', title: 'Place New Order' } });
            }
            if (orderTypes.includes('last_order')) {
                reqButtons.push({ type: 'reply', reply: { id: 'last-order', title: 'Last Order Details' } });
            }
            if (orderTypes.includes('table_reservation')) {
                reqButtons.push({ type: 'reply', reply: { id: 'table-reservation', title: 'Table Reservation' } });
            }
            if (orderTypes.includes('feedback.')) {
                reqButtons.push({ type: 'reply', reply: { id: 'feedback', title: 'Feedback' } });
            }

            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'button',
                    body: { text: vars[2] },
                    action: { buttons: reqButtons }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;
        }

        case 'business_services_options_2': {
            const orderTypes = vars[1];
            const reqButtons = [];

            if (orderTypes.includes('new_appointment')) {
                reqButtons.push({ type: 'reply', reply: { id: 'new-appointment', title: 'New Appointment' } });
            }
            if (orderTypes.includes('last_appointment')) {
                reqButtons.push({ type: 'reply', reply: { id: 'last-appointment', title: 'Last Appointment' } });
            }
            if (orderTypes.includes('call_now')) {
                reqButtons.push({ type: 'reply', reply: { id: 'call-now', title: 'Call Now' } });
            }

            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'button',
                    body: { text: vars[2] },
                    action: { buttons: reqButtons }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;
        }

        case 'order_type_options': {
            const orderTypes = vars[1];
            const reqButtons = [];

            if (orderTypes.includes('home_delivery')) {
                reqButtons.push({ type: 'reply', reply: { id: 'home-delivery-selection', title: 'Home Delivery' } });
            }
            if (orderTypes.includes('dinning')) {
                reqButtons.push({ type: 'reply', reply: { id: 'dining-selection', title: 'Dining' } });
            }
            if (orderTypes.includes('takeway')) {
                reqButtons.push({ type: 'reply', reply: { id: 'takeway-selection', title: 'Takeway' } });
            }

            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'button',
                    body: { text: 'Please Select Your Prefrence' },
                    action: { buttons: reqButtons }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;
        }

        case 'order_type_options_v3': {
            const orderTypes = vars[1];
            const reqButtons = [];

            if (orderTypes.includes('home_delivery')) {
                reqButtons.push({ type: 'reply', reply: { id: 'home-delivery-selection-v3', title: 'Home Delivery' } });
            }
            if (orderTypes.includes('dinning')) {
                reqButtons.push({ type: 'reply', reply: { id: 'dining-selection-v3', title: 'Dining' } });
            }
            if (orderTypes.includes('takeway')) {
                reqButtons.push({ type: 'reply', reply: { id: 'takeway-selection-v3', title: 'Takeway' } });
            }
            if (orderTypes.includes('car_order')) {
                reqButtons.push({ type: 'reply', reply: { id: 'car-order-selection-v3', title: 'Order In Car' } });
            }

            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'button',
                    body: { text: vars[2] },
                    action: { buttons: reqButtons }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;
        }

        case 'order_type_options_2': {
            const orderTypes = vars[1];
            const reqButtons = [];

            if (orderTypes.includes('home_delivery')) {
                reqButtons.push({ type: 'reply', reply: { id: 'home-delivery-selection', title: 'Home Delivery' } });
            }
            if (orderTypes.includes('dinning')) {
                reqButtons.push({ type: 'reply', reply: { id: 'dining-selection', title: 'Dining' } });
            }
            if (orderTypes.includes('takeway')) {
                reqButtons.push({ type: 'reply', reply: { id: 'takeway-selection', title: 'Takeaway' } });
            }

            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'button',
                    body: { text: vars[2] },
                    action: { buttons: reqButtons }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;
        }

        case 'payment_mode_selection_options': {
            const orderTypes = vars[1];
            const reqButtons = [];

            if (orderTypes.includes('upi')) {
                reqButtons.push({ type: 'reply', reply: { id: 'upi-payment-mode-selection', title: 'UPI' } });
            }
            if (orderTypes.includes('card')) {
                reqButtons.push({ type: 'reply', reply: { id: 'card-payment-mode-selection', title: 'CARD' } });
            }
            if (orderTypes.includes('cash')) {
                reqButtons.push({ type: 'reply', reply: { id: 'cash-payment-mode-selection', title: 'CASH' } });
            }

            const message = `Hello ${vars[2]}, \nThank you for choosing our services! Please let us know your preferred payment mode to proceed with your order. \nKindly choose the prefered payment option.Let us know if you have any questions! \nThank you. 😊`;

            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'button',
                    body: { text: message },
                    action: { buttons: reqButtons }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;
        }

        case 'message_shoot':
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                text: {
                    body: vars[1],
                    preview_url: true
                },
                to: vars[0],
                type: 'text'
            });
            break;

        case 'dinning_order_accepted': {
            const reqButtons = [
                { type: 'reply', reply: { id: 'order-again', title: 'Add Items' } },
                { type: 'reply', reply: { id: 'process-billing', title: 'Process Bill' } }
            ];

            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'button',
                    body: { text: vars[1] },
                    action: { buttons: reqButtons }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;
        }

        case 'customize_your_test': {
            const spiceSection = {
                title: 'Spicy',
                rows: [
                    { id: 'less_spicy', title: 'Less Spicy', description: 'Very little spice, gentle and easygoing.' },
                    { id: 'medium_spicy', title: 'Medium Spicy', description: 'A balanced spice with a slight kick.' },
                    { id: 'more_spicy', title: 'More Spicy', description: 'Bold heat that adds a noticeable punch.' },
                    { id: 'hot_spicy', title: 'Hot', description: 'Strong spicy that brings serious warmth.' }
                ]
            };

            const sweetsSection = {
                title: 'Sweet',
                rows: [
                    { id: 'less_sweet', title: 'Barely Sweet', description: 'Just a hint of sweetness, subtle and light.' },
                    { id: 'medium_sweet', title: 'Mildly Sweet', description: 'Gentle sweetness, enough to be noticed.' },
                    { id: 'more_sweet', title: 'Very Sweet', description: 'Bold sweetness for those with a sweet tooth.' }
                ]
            };

            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'list',
                    body: { text: vars[1] },
                    action: {
                        button: 'Customize',
                        sections: [spiceSection, sweetsSection]
                    }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;
        }

        case 'address_form':
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'address_message',
                    body: { text: vars[1] },
                    action: {
                        name: 'address_message',
                        parameters: {
                            country: vars[2],
                            values: {
                                name: '',
                                phone_number: vars[0]
                            }
                        }
                    }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;

        case 'order_tracking_options':
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'button',
                    body: { text: vars[1] },
                    action: {
                        buttons: [
                            { type: 'reply', reply: { id: 'delivery-picked-button', title: 'Picked' } },
                            { type: 'reply', reply: { id: 'delivery-delivered-button', title: 'Delivered' } },
                            { type: 'reply', reply: { id: 'delivery-not-delivered-button', title: 'Not Delivered' } }
                        ]
                    }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;

        case 'order_flow_send':
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'flow',
                    body: { text: vars[1] },
                    action: {
                        name: 'flow',
                        parameters: {
                            flow_message_version: vars[12],
                            flow_token: vars[2],
                            flow_id: vars[3],
                            flow_cta: vars[4],
                            flow_action: vars[5],
                            flow_action_payload: {
                                screen: vars[6],
                                data: {
                                    subtotal: vars[7],
                                    delivery_fee: vars[8],
                                    other_fee: vars[9],
                                    taxes: vars[10],
                                    total: vars[11]
                                }
                            }
                        }
                    }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;

        case 'address_flow_send':
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                interactive: {
                    type: 'flow',
                    body: { text: vars[1] },
                    action: {
                        name: 'flow',
                        parameters: {
                            flow_message_version: vars[7],
                            flow_token: vars[2],
                            flow_id: vars[3],
                            flow_cta: vars[4],
                            flow_action: vars[5],
                            flow_action_payload: {
                                screen: vars[6]
                            }
                        }
                    }
                },
                to: vars[0],
                type: 'interactive'
            });
            break;

        default:
            payload = '';
    }

    return payload;
}

/**
 * Generic WhatsApp Graph API GET request
 * @param {string} url - API URL
 * @param {string} token - Bearer token
 * @returns {Promise<string>} - API response
 */
async function whatsappApiGet(url, token) {
    return utilFunction.getMethodWithToken(url, token);
}

module.exports = {
    executeWhatsappTemplate,
    executeWhatsappTemplateV1,
    containOnlyDigits,
    createWhatsappTemplate,
    createWhatsappImageTemplate1,
    createWhatsappImageTemplate2,
    uploadMediaAsync,
    editWhatsappTemplate,
    sendMessage,
    removeEmojis,
    formatAddress,
    whatsappTemplates,
    whatsappPerticularTemplates,
    whatsappDeleteTemplate,
    createTemplatePayLoads,
    whatsappApiGet
};
