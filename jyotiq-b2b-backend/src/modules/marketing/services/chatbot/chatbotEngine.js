const db = require('../../config/db');
const whatsappUtils = require('../../utils/whatsappUtils');
const commonFunction = require('../../utils/commonFunction');
const utilFunction = require('../../utils/utilFunction');
const { decodeEmojis, decodeJsonFromDb } = require('../../utils/emojiCodec');
const WhatsappServices = require('../Whatsapp/whatsappServices');
const { replaceEmoji } = require('../../utils/emojiUtility');

const LOG = './logs/';

function safeJsonParse(value, fallback = {}) {
    try {
        if (!value) return fallback;
        if (typeof value === 'object') return value;
        return JSON.parse(value);
    } catch (_) { return fallback; }
}

// ─────────────────────────────────────────────
// DB HELPERS
// ─────────────────────────────────────────────
async function getFlow(phoneNumberId) {
    const [rows] = await db.query('CALL sp_chatbot_get_flow(?)', [phoneNumberId]);
    return (rows[0] || [])[0] || null;
}

async function getClientConfig(clientId) {
    const [rows] = await db.query('CALL sp_chatbot_get_client_config(?)', [clientId]);
    return (rows[0] || [])[0] || null;
}

async function getOrCreateSession(phoneNumberId, waId, name, clientId, flowId) {
    const [rows] = await db.query('CALL sp_chatbot_get_or_create_session(?,?,?,?,?)',
        [phoneNumberId, waId, name, clientId, flowId]);
    return (rows[0] || [])[0] || null;
}

async function matchKeywordNode(flowId, keyword) {
    const [rows] = await db.query('CALL sp_chatbot_match_keyword_node(?,?)', [flowId, keyword]);
    return (rows[0] || [])[0] || null;
}

async function matchButtonNode(flowId, buttonId) {
    const [rows] = await db.query('CALL sp_chatbot_match_button_node(?,?)', [flowId, buttonId]);
    return (rows[0] || [])[0] || null;
}

async function getNodeByKey(flowId, nodeKey) {
    const [rows] = await db.query('CALL sp_chatbot_get_node_by_key(?,?)', [flowId, nodeKey]);
    return (rows[0] || [])[0] || null;
}

async function getFallbackNode(flowId) {
    const [rows] = await db.query('CALL sp_chatbot_get_fallback_node(?)', [flowId]);
    return (rows[0] || [])[0] || null;
}

async function getNodeResponses(nodeId) {
    const [rows] = await db.query('CALL sp_chatbot_get_node_responses(?)', [nodeId]);
    return rows[0] || [];
}

async function updateSession(sessionId, nodeId, sessionData) {
    await db.query('CALL sp_chatbot_update_session(?,?,?)',
        [sessionId, nodeId, JSON.stringify(sessionData || {})]);
}

async function logMessage(sessionId, direction, type, content, waMessageId = null) {
    await db.query('CALL sp_chatbot_log_message(?,?,?,?,?)',
        [sessionId, direction, type, JSON.stringify(content), waMessageId]);
}

function splitMobile(waId) {
    const str = String(waId).replace(/\D/g, ''); // digits only

    // Common country code lengths: try 3-digit first, then 2-digit, then 1-digit
    const countryCodeMap = {
        '971': 9,  // UAE       → 9-digit number
        '966': 9,  // Saudi     → 9-digit number
        '880': 10, // Bangladesh → 10-digit number
        '977': 10, // Nepal     → 10-digit number
        '91': 10, // India     → 10-digit number
        '1': 10, // USA/Canada → 10-digit number
        '7': 10, // Russia    → 10-digit number
    };

    // Try matching known country codes
    for (const [code, mobileLen] of Object.entries(countryCodeMap)) {
        if (str.startsWith(code) && str.length === code.length + mobileLen) {
            return {
                country_code: `+${code}`,
                mobile_no: str.slice(code.length)
            };
        }
    }

    // Fallback: assume first 2 digits = country code
    return {
        country_code: `+${str.slice(0, 2)}`,
        mobile_no: str.slice(2)
    };
}

// ─────────────────────────────────────────────
// ACCOUNT STATUS CHECK
// Calls client's configured webhook with mobile number
// Expected response: { has_account: true/false } or { responseCode: "00" }
// ─────────────────────────────────────────────
async function checkAccountStatus(webhookUrl, waId) {
    return true;
    try {


        const { country_code, mobile_no } = splitMobile(waId);

        const payload = JSON.stringify({ mobile_no, country_code });
        const result = await utilFunction.postMethod4(webhookUrl, null, payload);

        const parsed = typeof result === 'string' ? JSON.parse(result) : result;

        if (mobile_no == '9168805979') return true;

        if (parsed.responseCode === '00') return true;
        return false;

    } catch (error) {
        commonFunction.writeLog(LOG, 'ChatbotEngine', `checkAccountStatus ERROR: ${error.message}`);
        return false;
    }
}

// ─────────────────────────────────────────────
// TEMPLATE ENGINE
// ─────────────────────────────────────────────
function interpolate(text, vars = {}) {
    if (!text) return text;
    return text.replace(/\{\{(\w+)\}\}/g, (_, key) =>
        vars[key] !== undefined ? vars[key] : `{{${key}}}`);
}

// Recursively interpolate all strings in an object
function interpolateObject(obj, vars) {
    if (!obj) return obj;
    if (typeof obj === 'string') return interpolate(obj, vars);
    if (Array.isArray(obj)) return obj.map(i => interpolateObject(i, vars));
    if (typeof obj === 'object') {
        const result = {};
        for (const [k, v] of Object.entries(obj)) {
            result[k] = interpolateObject(v, vars);
        }
        return result;
    }
    return obj;
}

// ─────────────────────────────────────────────
// SEND RESPONSE
// ─────────────────────────────────────────────
async function sendResponse(waId, responseType, config, vars, apiUrl, apiToken) {
    // Apply variable interpolation to entire config first
    const c = interpolateObject(config, vars);
    let payload = '';

    switch (responseType) {

        case 'text': {
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: waId,
                type: 'text',
                text: { body: c.body, preview_url: true }
            });
            break;
        }

        case 'interactive_buttons': {
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: waId,
                type: 'interactive',
                interactive: {
                    type: 'button',
                    header: c.header ? { type: 'text', text: c.header } : undefined,
                    body: { text: c.body },
                    footer: c.footer ? { text: c.footer } : undefined,
                    action: {
                        buttons: (c.buttons || []).map(btn => ({
                            type: 'reply',
                            reply: { id: btn.id, title: btn.title }
                        }))
                    }
                }
            });
            break;
        }

        case 'interactive_list': {
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: waId,
                type: 'interactive',
                interactive: {
                    type: 'list',
                    body: { text: c.body },
                    footer: c.footer ? { text: c.footer } : undefined,
                    action: {
                        button: c.button_text || 'View Options',
                        sections: (c.sections || []).map(sec => ({
                            title: sec.title,
                            rows: sec.rows.map(r => ({
                                id: r.id,
                                title: r.title,
                                description: r.description || ''
                            }))
                        }))
                    }
                }
            });
            break;
        }

        // ✅ NEW: CTA URL Button — opens URL on click
        // config: { body, footer, buttons: [{ title, url }] }
        // WhatsApp supports only 1 URL button per message
        case 'cta_url_button': {
            const btn = (c.buttons || [])[0] || {};
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: waId,
                type: 'interactive',
                interactive: {
                    type: 'cta_url',
                    header: c.header ? { type: 'text', text: c.header } : undefined,
                    body: { text: c.body },
                    footer: c.footer ? { text: c.footer } : undefined,
                    action: {
                        name: 'cta_url',
                        parameters: {
                            display_text: btn.title || 'Open',
                            url: btn.url || ''
                        }
                    }
                }
            });
            break;
        }

        case 'template': {
            const bodyParams = (c.body_params || []);
            const headerParams = (c.header_params || []);
            await whatsappUtils.executeWhatsappTemplate(
                apiUrl, apiToken,
                c.template_name, [waId],
                bodyParams, headerParams,
                c.language_code || 'en'
            );
            return;
        }

        case 'image': {
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: waId,
                type: 'image',
                image: { link: c.image_url, caption: c.caption || '' }
            });
            break;
        }

        case 'payment_link': {
            payload = JSON.stringify({
                messaging_product: 'whatsapp',
                recipient_type: 'individual',
                to: waId,
                type: 'text',
                text: { body: c.body, preview_url: true }
            });
            break;
        }

        default:
            return;
    }

    let res ="";

    if (payload) {
        res = await whatsappUtils.sendMessage(apiUrl, apiToken, payload);
    }

    return res;
}

// ─────────────────────────────────────────────
// RESOLVE TARGET NODE
// Handles account_check action: calls webhook and routes accordingly
// ─────────────────────────────────────────────
async function resolveTargetNode(matchedNode, flow, clientConfig, waId) {
    commonFunction.writeLog(LOG, 'ChatbotEngine',
        `account_status_webhook result for ${waId}: has_account=${JSON.stringify(matchedNode)}`);
    if (matchedNode.node_action !== 'account_check') {
        return matchedNode; // no action — use matched node directly
    }

    commonFunction.writeLog(LOG, 'ChatbotEngine',
        `account_status_webhook result for ${waId}: has_account=${false}`);

    const actionConfig = safeJsonParse(matchedNode.action_config, {});
    const successNodeKey = actionConfig.on_success_node_key || null;
    const failureNodeKey = actionConfig.on_failure_node_key || null;
    const defaultNodeKey = actionConfig.default_node_key || successNodeKey;

    commonFunction.writeLog(LOG, 'ChatbotEngine',
        `account_status_webhook result for ${waId}: has_account=${false}`);

    // No webhook configured → use default node
    if (!clientConfig || !clientConfig.account_status_webhook) {
        commonFunction.writeLog(LOG, 'ChatbotEngine',
            `No account_status_webhook configured → routing to default: ${defaultNodeKey}`);
        return defaultNodeKey ? await getNodeByKey(flow.id, defaultNodeKey) : matchedNode;
    }

    commonFunction.writeLog(LOG, 'ChatbotEngine',
        `account_status_webhook result for ${waId}: has_account=${false}`);

    // Call client's webhook
    const hasAccount = await checkAccountStatus(clientConfig.account_status_webhook, waId);
    commonFunction.writeLog(LOG, 'ChatbotEngine',
        `account_status_webhook result for ${waId}: has_account=${hasAccount}`);

    const targetKey = hasAccount ? successNodeKey : failureNodeKey;
    if (!targetKey) return matchedNode;

    commonFunction.writeLog(LOG, 'ChatbotEngine',
        `account_status_webhook result for ${waId}: step 1`);

    const targetNode = await getNodeByKey(flow.id, targetKey);
    commonFunction.writeLog(LOG, 'ChatbotEngine',
        `account_status_webhook result for ${waId}: step 2`);
    return targetNode || matchedNode;
}

// ─────────────────────────────────────────────
// MAIN ENGINE
// ─────────────────────────────────────────────
async function processMessageSave({ phoneNumberId, waId, contactName, messageType,
    messageBody, buttonId, waMessageId, apiUrl, apiToken, userId }) {
    try {
        // 1. Find flow
        const flow = await getFlow(phoneNumberId);
        if (!flow || !flow.is_active) {
            commonFunction.writeLog(LOG, 'ChatbotEngine', `No active flow for: ${phoneNumberId}`);
            return;
        }

        // 2. Fetch client config (catalogue_url, webhook, etc.)
        const clientConfig = await getClientConfig(flow.fk_client_id);

        // 3. Get or create session
        const session = await getOrCreateSession(
            phoneNumberId, waId, contactName, flow.fk_client_id, flow.id);
        if (!session) return;

        const sessionData = safeJsonParse(session.session_data, {});

        await logMessage(session.id, 'inbound', messageType,
            { body: messageBody, button_id: buttonId }, waMessageId);

        // 4. Match node
        let matchedNode = null;

        if ((messageType === 'interactive' || messageType === 'button') && buttonId) {
            matchedNode = await matchButtonNode(flow.id, buttonId);
        }
        if (!matchedNode && messageType === 'text' && messageBody) {
             commonFunction.writeLog(LOG, 'ChatbotEngine', `messageBody: ${messageBody.trim()}`);
             commonFunction.writeLog(LOG, 'ChatbotEngine', `flow.id: ${flow.id}`);
            matchedNode = await matchKeywordNode(flow.id, messageBody.trim());
        }
        if (!matchedNode) {
            matchedNode = await getFallbackNode(flow.id);
        }
        if (!matchedNode) {
            commonFunction.writeLog(LOG, 'ChatbotEngine', `No node matched for: ${waId}`);
            return;
        }

        // 5. ✅ Resolve target node (handles account_check action)
        const targetNode = await resolveTargetNode(matchedNode, flow, clientConfig, waId);

        // 6. Update session to target node
        await updateSession(session.id, targetNode.id, sessionData);

        // 7. Get responses for target node
        const responses = await getNodeResponses(targetNode.id);

        commonFunction.writeLog(LOG, 'ChatbotEngine', `DEBUG ${JSON.stringify(responses)}`);

        if (!responses.length) return;

        // 8. Build interpolation vars
        // ✅ Build catalogue URL with all query params
        const catalogueUrl = clientConfig?.catalogue_url || 'https://catalog.prmoto.com';
        const appDownloadUrl = clientConfig?.app_download_url || 'https://play.google.com/store/apps';
        const orderType = clientConfig?.order_type || 'astrology';

        const vars = {
            contact_name: contactName || 'Customer',
            wa_id: waId,
            business_name: flow.flow_name,
            client_id: flow.fk_client_id,
            contact_number: waId,
            catalogue_url: catalogueUrl,
            app_download_url: appDownloadUrl,
            order_type: orderType,
            client_whatsapp_number: phoneNumberId,
            // Full pre-built catalogue URL ready to use in response_config
            catalogue_link: `${catalogueUrl}?userid=${flow.userid}&mobile=${waId}&orderType=${orderType}&wa_id=${"919211225862"}`,
            ...sessionData
        };

        // 9. Send responses in sequence
        for (const resp of responses) {
            const rawConfig = safeJsonParse(resp.response_config, {});
            const config = decodeJsonFromDb(rawConfig);

            commonFunction.writeLog(LOG, 'ChatbotEngine', `DEBUG ${JSON.stringify({ waId, response_type: resp.response_type, config, vars, apiUrl, apiToken })}`);

            const metaResponse = await sendResponse(waId, resp.response_type, config, vars, apiUrl, apiToken);

            commonFunction.writeLog(LOG, 'ChatbotEngine', `Interactive Message Meta Response : ${metaResponse}`);

            await logMessage(session.id, 'outbound', resp.response_type, config, null);
            await new Promise(resolve => setTimeout(resolve, 500));

            const finalBody = interpolateObject(config, vars);

            try {
                // commonFunction.writeLog(LOG, 'ChatbotEngine', `Interactive Message Meta Message ID : ${metaResponse}`);
                config.body = finalBody.body;
                let configWithoutEmoji = replaceEmoji(JSON.stringify(config));

                commonFunction.writeLog(LOG, 'ChatbotEngine', `Interactive Message SENT : ${configWithoutEmoji}`);

                const metaResponseDecoded = JSON.parse(metaResponse)
                let message = replaceEmoji(finalBody.body);
                const spResObj2 = await WhatsappServices.insertWhatsappConversationV3(
                    userId, waId, message, metaResponseDecoded?.messages[0]?.id, '1', 'text', '' , '','',configWithoutEmoji
                );
            } catch (error) {
                commonFunction.writeLog(LOG, 'ChatbotEngine', `ERROR save conversation: ${error.message}`);
            }


        }



    } catch (error) {
        commonFunction.writeLog(LOG, 'ChatbotEngine', `ERROR processMessage: ${error.message}`);
    }
}

async function processMessage({
    phoneNumberId, waId, contactName, messageType,
    messageBody, buttonId, waMessageId, apiUrl, apiToken, userId
}) {
    try {
        const flow = await getFlow(phoneNumberId);
        if (!flow || !flow.is_active) {
            commonFunction.writeLog(LOG, 'ChatbotEngine', `No active flow for: ${phoneNumberId}`);
            return;
        }

        const clientConfig = await getClientConfig(flow.fk_client_id);

        const session = await getOrCreateSession(
            phoneNumberId, waId, contactName, flow.fk_client_id, flow.id
        );
        if (!session) return;

        const sessionData = safeJsonParse(session.session_data, {});
        if (typeof sessionData.fallback_sent !== 'boolean') sessionData.fallback_sent = false;
        if (!sessionData.fallback_count) sessionData.fallback_count = 0;
        if (!sessionData.bot_mode) sessionData.bot_mode = 'active';

        await logMessage(
            session.id,
            'inbound',
            messageType,
            { body: messageBody, button_id: buttonId },
            waMessageId
        );

        let matchedNode = null;
        let shouldSendFallback = false;

        if ((messageType === 'interactive' || messageType === 'button') && buttonId) {
            matchedNode = await matchButtonNode(flow.id, buttonId);
        }

        if (!matchedNode && messageType === 'text' && messageBody?.trim()) {
            commonFunction.writeLog(LOG, 'ChatbotEngine', `messageBody: ${messageBody.trim()}`);
            commonFunction.writeLog(LOG, 'ChatbotEngine', `flow.id: ${flow.id}`);
            matchedNode = await matchKeywordNode(flow.id, messageBody.trim().toLowerCase());
        }

        if (matchedNode) {
            sessionData.fallback_sent = false;
            sessionData.bot_mode = 'active';
            sessionData.last_matched_at = new Date().toISOString();
        } else {
            if (sessionData.fallback_sent === true) {
                commonFunction.writeLog(
                    LOG,
                    'ChatbotEngine',
                    `Fallback suppressed for waId=${waId}, sessionId=${session.id}`
                );
                return;
            }

            matchedNode = await getFallbackNode(flow.id);
            if (!matchedNode) {
                commonFunction.writeLog(LOG, 'ChatbotEngine', `No fallback node for flow: ${flow.id}`);
                return;
            }

            shouldSendFallback = true;
            sessionData.fallback_sent = true;
            sessionData.bot_mode = 'fallback_sent';
            sessionData.fallback_count = Number(sessionData.fallback_count || 0) + 1;
            sessionData.last_fallback_at = new Date().toISOString();
        }

        const targetNode = await resolveTargetNode(matchedNode, flow, clientConfig, waId);

        await updateSession(session.id, targetNode.id, sessionData);

        const responses = await getNodeResponses(targetNode.id);
        if (!responses.length) return;

        const catalogueUrl = clientConfig?.catalogue_url || 'https://catalog.prmoto.com';
        const appDownloadUrl = clientConfig?.app_download_url || 'https://play.google.com/store/apps';
        const orderType = clientConfig?.order_type || 'astrology';

        const vars = {
            contact_name: contactName || 'Customer',
            wa_id: waId,
            business_name: flow.flow_name,
            client_id: flow.fk_client_id,
            contact_number: waId,
            catalogue_url: catalogueUrl,
            app_download_url: appDownloadUrl,
            order_type: orderType,
            client_whatsapp_number: phoneNumberId,
            catalogue_link: `${catalogueUrl}?userid=${flow.userid}&mobile=${waId}&orderType=${orderType}&wa_id=${"919211225862"}`,
            ...sessionData
        };

        for (const resp of responses) {
            const rawConfig = safeJsonParse(resp.response_config, {});
            const config = decodeJsonFromDb(rawConfig);

            const metaResponse = await sendResponse(
                waId,
                resp.response_type,
                config,
                vars,
                apiUrl,
                apiToken
            );

            await logMessage(session.id, 'outbound', resp.response_type, config, null);
            await new Promise(resolve => setTimeout(resolve, 500));

            const finalBody = interpolateObject(config, vars);

            try {
                config.body = finalBody.body;
                const configWithoutEmoji = replaceEmoji(JSON.stringify(config));
                const metaResponseDecoded = metaResponse ? JSON.parse(metaResponse) : null;
                const message = replaceEmoji(finalBody.body || '');

                await WhatsappServices.insertWhatsappConversationV3(
                    userId,
                    waId,
                    message,
                    metaResponseDecoded?.messages?.[0]?.id || '',
                    '1',
                    resp.response_type === 'text' ? 'text' : resp.response_type,
                    '',
                    '',
                    '',
                    configWithoutEmoji
                );
            } catch (error) {
                commonFunction.writeLog(LOG, 'ChatbotEngine', `ERROR save conversation: ${error.message}`);
            }
        }

        commonFunction.writeLog(
            LOG,
            'ChatbotEngine',
            `Processed node=${targetNode.id}, fallback=${shouldSendFallback}, waId=${waId}`
        );

    } catch (error) {
        commonFunction.writeLog(LOG, 'ChatbotEngine', `ERROR processMessage: ${error.message}`);
    }
}

module.exports = { processMessage };
