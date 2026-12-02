const express = require('express');
const router = express.Router();
const ChatbotServices = require('../services/chatbot/chatbotServices');
const { getClientIp } = require('../config/authMiddleware');
const jwtAuth = require('../config/jwtAuthMiddleware');
const requirePermission = require('../config/requirePermission');
const requireSameTenant = require('../config/requireSameTenant');
const requestLogger = require('../config/requestLogger');
const { encodeEmojis, encodeJsonForDb, decodeEmojis, decodeJsonFromDb } = require('../utils/emojiCodec');

const CONTROLLER_NAME = 'MarketingChatbotController';

// router.use(createAuthMiddleware(CONTROLLER_NAME, ChatbotServices.authorization));

// ══════════════════════════════════════════════════════
// FLOWS
// ══════════════════════════════════════════════════════

/**
 * POST /createFlow
 * Body: { userid, phone_number_id, flow_name, welcome_message, fallback_message }
 */
router.post('/createFlow', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Create Flow', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'createFlow', userId, ipAddress, req.body);

        const { userid, phone_number_id, flow_name, welcome_message, fallback_message } = req.body;

        if (!userid || !phone_number_id || !flow_name) {
            response.responseMessage = 'userid, phone_number_id and flow_name are required';
            return res.status(200).json(response);
        }

        // ✅ Encode emojis before saving to DB
        const encodedWelcome = encodeEmojis(welcome_message || null);
        const encodedFallback = encodeEmojis(fallback_message || null);

        const spRes = await ChatbotServices.createFlow(userid, phone_number_id, flow_name, encodedWelcome, encodedFallback);
        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
            response.data = { flow_id: spRes[0].flow_id };
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Create Flow';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'createFlow', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getFlows
 * Body: { userid }
 */
router.post('/getFlows', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Flows Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getFlows', userId, ipAddress, req.body);

        if (!req.body?.userid) {
            response.responseMessage = 'userid is required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.getFlows(req.body.userid);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Flows Fetched Successfully';
            // ✅ Decode emojis on read
            response.data = spRes.map(f => ({
                ...f,
                welcome_message: decodeEmojis(f.welcome_message),
                fallback_message: decodeEmojis(f.fallback_message)
            }));
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getFlows', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateFlow
 * Body: { userid, flow_id, flow_name, welcome_message, fallback_message, is_active }
 */
router.post('/updateFlow', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Update Flow', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'updateFlow', userId, ipAddress, req.body);

        const { userid, flow_id, flow_name, welcome_message, fallback_message, is_active } = req.body;

        if (!userid || !flow_id) {
            response.responseMessage = 'userid and flow_id are required';
            return res.status(200).json(response);
        }

        const encodedWelcome = encodeEmojis(welcome_message || null);
        const encodedFallback = encodeEmojis(fallback_message || null);

        const spRes = await ChatbotServices.updateFlow(userid, flow_id, flow_name, encodedWelcome, encodedFallback, is_active ?? 1);
        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Update Flow';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'updateFlow', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteFlow
 * Body: { userid, flow_id }
 */
router.post('/deleteFlow', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Delete Flow', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteFlow', userId, ipAddress, req.body);

        const { userid, flow_id } = req.body;
        if (!userid || !flow_id) {
            response.responseMessage = 'userid and flow_id are required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.deleteFlow(userid, flow_id);
        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Flow Not Found';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteFlow', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ══════════════════════════════════════════════════════
// NODES
// ══════════════════════════════════════════════════════

/**
 * POST /createNode
 * Body: { userid, flow_id, node_key, label, trigger_keywords[], trigger_button_ids[],
 *         parent_node_id, is_root, is_fallback, sort_order }
 */
router.post('/createNode', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Create Node', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'createNode', userId, ipAddress, req.body);

        const {
            userid, flow_id, node_key, label,
            trigger_keywords, trigger_button_ids,
            parent_node_id, is_root, is_fallback, sort_order
        } = req.body;

        if (!userid || !flow_id || !node_key || !label) {
            response.responseMessage = 'userid, flow_id, node_key and label are required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.createNode(
            userid, flow_id, node_key, label,
            JSON.stringify(trigger_keywords || []),
            JSON.stringify(trigger_button_ids || []),
            parent_node_id || null,
            is_root ? 1 : 0,
            is_fallback ? 1 : 0,
            sort_order || 0
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
            response.data = { node_id: spRes[0].node_id };
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Create Node';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'createNode', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getNodes
 * Body: { userid, flow_id }
 */
router.post('/getNodes', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Nodes Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getNodes', userId, ipAddress, req.body);

        const { userid, flow_id } = req.body;
        if (!userid || !flow_id) {
            response.responseMessage = 'userid and flow_id are required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.getNodes(userid, flow_id);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Nodes Fetched Successfully';
            response.data = spRes.map(n => ({
                ...n,
                trigger_keywords: (() => { try { return JSON.parse(n.trigger_keywords); } catch (_) { return []; } })(),
                trigger_button_ids: (() => { try { return JSON.parse(n.trigger_button_ids); } catch (_) { return []; } })()
            }));
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getNodes', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateNode
 * Body: { userid, node_id, node_key, label, trigger_keywords[], trigger_button_ids[],
 *         parent_node_id, is_root, is_fallback, sort_order, is_active }
 */
router.post('/updateNode', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Update Node', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'updateNode', userId, ipAddress, req.body);

        const {
            userid, node_id, node_key, label,
            trigger_keywords, trigger_button_ids,
            parent_node_id, is_root, is_fallback, sort_order, is_active
        } = req.body;

        if (!userid || !node_id) {
            response.responseMessage = 'userid and node_id are required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.updateNode(
            userid, node_id, node_key, label,
            JSON.stringify(trigger_keywords || []),
            JSON.stringify(trigger_button_ids || []),
            parent_node_id || null,
            is_root ? 1 : 0,
            is_fallback ? 1 : 0,
            sort_order || 0,
            is_active ?? 1
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Update Node';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'updateNode', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteNode
 * Body: { userid, node_id }
 */
router.post('/deleteNode', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Delete Node', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteNode', userId, ipAddress, req.body);

        const { userid, node_id } = req.body;
        if (!userid || !node_id) {
            response.responseMessage = 'userid and node_id are required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.deleteNode(userid, node_id);
        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Node Not Found';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteNode', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ══════════════════════════════════════════════════════
// NODE RESPONSES
// ══════════════════════════════════════════════════════

/**
 * POST /createNodeResponse
 * Body: { userid, node_id, sort_order, response_type, response_config{} }
 *
 * response_type: text | interactive_buttons | interactive_list | template | image | payment_link
 *
 * response_config examples:
 *   text:                { "body": "Hello 🙏 {{contact_name}}" }
 *   interactive_buttons: { "body": "Choose 👇", "footer": "...", "buttons": [{"id":"..","title":".."}] }
 *   interactive_list:    { "body": "...", "button_text": "View", "sections": [{"title":"..","rows":[...]}] }
 *   template:            { "template_name": "...", "language_code": "en", "body_params": [], "header_params": [] }
 *   image:               { "image_url": "https://...", "caption": "..." }
 *   payment_link:        { "body": "Pay ₹{{amount}} here:\n{{payment_link}}" }
 */
router.post('/createNodeResponse', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Create Response', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'createNodeResponse', userId, ipAddress, req.body);

        const { userid, node_id, sort_order, response_type, response_config } = req.body;

        if (!userid || !node_id || !response_type || !response_config) {
            response.responseMessage = 'userid, node_id, response_type and response_config are required';
            return res.status(200).json(response);
        }

        const validTypes = ['text', 'interactive_buttons', 'interactive_list', 'template', 'image', 'payment_link'];
        if (!validTypes.includes(response_type)) {
            response.responseMessage = `Invalid response_type. Must be one of: ${validTypes.join(', ')}`;
            return res.status(200).json(response);
        }

        // ✅ Encode emojis in entire config object before saving
        const encodedConfig = encodeJsonForDb(response_config);

        const spRes = await ChatbotServices.createNodeResponse(
            userid, node_id, sort_order || 1, response_type, encodedConfig
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
            response.data = { response_id: spRes[0].response_id };
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Create Response';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'createNodeResponse', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getNodeResponses
 * Body: { userid, node_id }
 */
router.post('/getNodeResponses', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Responses Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getNodeResponses', userId, ipAddress, req.body);

        const { userid, node_id } = req.body;
        if (!userid || !node_id) {
            response.responseMessage = 'userid and node_id are required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.getNodeResponses(userid, node_id);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Responses Fetched Successfully';
            // ✅ Decode emojis in config on read
            response.data = spRes.map(r => ({
                ...r,
                response_config: decodeJsonFromDb(
                    typeof r.response_config === 'string'
                        ? JSON.parse(r.response_config)
                        : r.response_config
                )
            }));
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getNodeResponses', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /updateNodeResponse
 * Body: { userid, response_id, sort_order, response_type, response_config{}, is_active }
 */
router.post('/updateNodeResponse', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Update Response', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'updateNodeResponse', userId, ipAddress, req.body);

        const { userid, response_id, sort_order, response_type, response_config, is_active } = req.body;

        if (!userid || !response_id || !response_type || !response_config) {
            response.responseMessage = 'userid, response_id, response_type and response_config are required';
            return res.status(200).json(response);
        }

        // ✅ Encode emojis before update
        const encodedConfig = encodeJsonForDb(response_config);

        const spRes = await ChatbotServices.updateNodeResponse(
            userid, response_id, sort_order || 1, response_type, encodedConfig, is_active ?? 1
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Update Response';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'updateNodeResponse', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /deleteNodeResponse
 * Body: { userid, response_id }
 */
router.post('/deleteNodeResponse', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Delete Response', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'deleteNodeResponse', userId, ipAddress, req.body);

        const { userid, response_id } = req.body;
        if (!userid || !response_id) {
            response.responseMessage = 'userid and response_id are required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.deleteNodeResponse(userid, response_id);
        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Response Not Found';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'deleteNodeResponse', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ══════════════════════════════════════════════════════
// FULL FLOW (used by frontend builder to load everything)
// ══════════════════════════════════════════════════════

/**
 * POST /getFullFlow
 * Body: { userid, flow_id }
 * Returns: flow + all nodes + all responses in one call
 */
router.post('/getFullFlow', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Flow Not Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getFullFlow', userId, ipAddress, req.body);

        const { userid, flow_id } = req.body;
        if (!userid || !flow_id) {
            response.responseMessage = 'userid and flow_id are required';
            return res.status(200).json(response);
        }

        // SP returns 3 result sets: [0] flow, [1] nodes, [2] responses
        const resultSets = await ChatbotServices.getFullFlow(userid, flow_id);

        // console.log(resultSets);


        const flowRow = (resultSets[0] || [])[0] || null;
        const nodeRows = resultSets[1] || [];
        const responseRows = resultSets[2] || [];

        console.log(nodeRows);


        if (!flowRow) {
            return res.status(200).json(response);
        }

        // ✅ Decode flow emojis
        const flow = {
            ...flowRow,
            welcome_message: decodeEmojis(flowRow.welcome_message),
            fallback_message: decodeEmojis(flowRow.fallback_message)
        };

        // ✅ Parse node JSON arrays
        const nodes = nodeRows.map(n => ({
            ...n,
            // trigger_keywords: (() => { try { return JSON.parse(n.trigger_keywords); } catch (_) { return []; } })(),
            // trigger_button_ids: (() => { try { return JSON.parse(n.trigger_button_ids); } catch (_) { return []; } })()
        }));

        console.log(nodeRows);


        console.log(nodes);

        // ✅ Decode response config emojis and attach to parent node
        const responsesGrouped = responseRows.reduce((acc, r) => {
            const config = decodeJsonFromDb(
                typeof r.response_config === 'string'
                    ? JSON.parse(r.response_config)
                    : r.response_config
            );
            if (!acc[r.node_id]) acc[r.node_id] = [];
            acc[r.node_id].push({ ...r, response_config: config });
            return acc;
        }, {});



        // Attach responses into each node
        const nodesWithResponses = nodes.map(n => ({
            ...n,
            responses: responsesGrouped[n.id] || []
        }));

        console.log(nodesWithResponses);

        response.responseCode = '00';
        response.responseMessage = 'Flow Fetched Successfully';
        response.data = { flow, nodes: nodesWithResponses };

        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getFullFlow', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

// ══════════════════════════════════════════════════════
// SESSIONS & ANALYTICS
// ══════════════════════════════════════════════════════

/**
 * POST /getSessions
 * Body: { userid, flow_id, start_date, end_date }
 */
router.post('/getSessions', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Sessions Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getSessions', userId, ipAddress, req.body);

        const { userid, flow_id, start_date, end_date } = req.body;
        if (!userid) {
            response.responseMessage = 'userid is required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.getSessions(userid, flow_id || null, start_date || null, end_date || null);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Sessions Fetched Successfully';
            response.data = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getSessions', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getSessionMessages
 * Body: { userid, session_id }
 */
router.post('/getSessionMessages', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Messages Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getSessionMessages', userId, ipAddress, req.body);

        const { userid, session_id } = req.body;
        if (!userid || !session_id) {
            response.responseMessage = 'userid and session_id are required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.getSessionMessages(userid, session_id);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Messages Fetched Successfully';
            // ✅ Decode emojis in message content
            response.data = spRes.map(m => ({
                ...m,
                message_content: decodeJsonFromDb(
                    typeof m.message_content === 'string'
                        ? JSON.parse(m.message_content)
                        : m.message_content
                )
            }));
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getSessionMessages', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getFlowAnalytics
 * Body: { userid, flow_id }
 */
router.post('/getFlowAnalytics', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'No Analytics Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getFlowAnalytics', userId, ipAddress, req.body);

        const { userid, flow_id } = req.body;
        if (!userid || !flow_id) {
            response.responseMessage = 'userid and flow_id are required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.getFlowAnalytics(userid, flow_id);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Analytics Fetched Successfully';
            response.data = spRes;
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getFlowAnalytics', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /saveClientConfig
 * Body: { userid, account_status_webhook, catalogue_url, app_download_url, order_type }
 */
router.post('/saveClientConfig', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Failed to Save Config', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'saveClientConfig', userId, ipAddress, req.body);

        const { userid, account_status_webhook, catalogue_url, app_download_url, order_type } = req.body;
        if (!userid) {
            response.responseMessage = 'userid is required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.upsertClientConfig(
            userid, account_status_webhook || null,
            catalogue_url || null,
            app_download_url || null,
            order_type || null
        );

        if (spRes.length > 0 && spRes[0].Id === 'Y') {
            response.responseCode = '00';
            response.responseMessage = spRes[0].Message;
        } else {
            response.responseMessage = spRes[0]?.Message || 'Failed to Save Config';
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'saveClientConfig', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

/**
 * POST /getClientConfig
 * Body: { userid }
 */
router.post('/getClientConfig', async (req, res) => {
    let response = { responseCode: '01', responseMessage: 'Config Not Found', data: null };
    const ipAddress = getClientIp(req);
    let userId = 0;
    try {
        userId = req.userId || 0;
        requestLogger.logRequest(CONTROLLER_NAME, 'getClientConfig', userId, ipAddress, req.body);

        if (!req.body?.userid) {
            response.responseMessage = 'userid is required';
            return res.status(200).json(response);
        }

        const spRes = await ChatbotServices.getClientConfig(req.body.userid);
        if (spRes.length > 0) {
            response.responseCode = '00';
            response.responseMessage = 'Config Fetched Successfully';
            response.data = spRes[0];
        }
        return res.status(200).json(response);
    } catch (error) {
        response.responseCode = '02';
        response.responseMessage = error.message;
        requestLogger.logError(CONTROLLER_NAME, 'getClientConfig', userId, ipAddress, error);
        return res.status(200).json(response);
    }
});

router.post('/v1.0/session-window', async (req, res) => {
    try {
        const { phone_number_id, client_id, contact_number , country_code } = req.body;

        if ((!phone_number_id && !client_id) || !contact_number || !country_code) {
            return res.status(400).json({
                status: false,
                message: 'phone_number_id or client_id, country_code and contact_number are required'
            });
        }

        const session = await ChatbotServices.getSessionWindow(
            phone_number_id,
            client_id,
            /**  country_code + **/ contact_number
        );

        if (!session) {
            return res.status(200).json({
                status: true,
                found: false,
                message: 'No session found for this contact',
                data: {
                    is_expired: 1,
                    is_window_open: 0,
                    can_send_interactive: 0,
                    must_send_template: 1,
                    seconds_left_to_expire: 0,
                    time_left_to_expire: '00:00:00'
                }
            });
        }

        return res.status(200).json({
            status: true,
            found: true,
            message: 'Session window fetched successfully',
            data: session
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            message: error.message
        });
    }
});


module.exports = router;
