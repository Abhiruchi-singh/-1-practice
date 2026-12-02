/**
 * ChatbotServices
 * DB layer for chatbot flow builder — flows, nodes, responses, sessions
 */

const db = require('../../config/db');

const ChatbotServices = {

    async authorization(authHeader, ip) {
        try {
            const base64Credentials = authHeader.replace('Basic ', '').trim();
            const decodedCredentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
            const [username, password] = decodedCredentials.split(':');
            const [rows] = await db.query('CALL sp_api_client_authenticate(?, ?, ?)', [username, password, ip]);
            return rows[0] || [];
        } catch (error) {
            console.error(`[${new Date().toISOString()}] authorization error - IP: ${ip}`, error.message);
            return [{ Id: '401|UnAuthorized|' }];
        }
    },

    // ─── FLOWS ────────────────────────────────────────
    async createFlow(userid, phone_number_id, flow_name, welcome_message, fallback_message) {
        const [rows] = await db.query(
            'CALL sp_chatbot_create_flow(?, ?, ?, ?, ?)',
            [userid, phone_number_id, flow_name, welcome_message, fallback_message]
        );
        return rows[0] || [];
    },

    async getFlows(userid) {
        const [rows] = await db.query('CALL sp_chatbot_get_flows(?)', [userid]);
        return rows[0] || [];
    },

    async getFlowById(userid, flow_id) {
        const [rows] = await db.query('CALL sp_chatbot_get_flow_by_id(?, ?)', [userid, flow_id]);
        return rows[0] || [];
    },

    async updateFlow(userid, flow_id, flow_name, welcome_message, fallback_message, is_active) {
        const [rows] = await db.query(
            'CALL sp_chatbot_update_flow(?, ?, ?, ?, ?, ?)',
            [userid, flow_id, flow_name, welcome_message, fallback_message, is_active]
        );
        return rows[0] || [];
    },

    async deleteFlow(userid, flow_id) {
        const [rows] = await db.query('CALL sp_chatbot_delete_flow(?, ?)', [userid, flow_id]);
        return rows[0] || [];
    },

    // ─── NODES ────────────────────────────────────────
    async createNode(userid, flow_id, node_key, label, trigger_keywords, trigger_button_ids, parent_node_id, is_root, is_fallback, sort_order) {
        const [rows] = await db.query(
            'CALL sp_chatbot_create_node(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, flow_id, node_key, label, trigger_keywords, trigger_button_ids, parent_node_id, is_root, is_fallback, sort_order]
        );
        return rows[0] || [];
    },

    async getNodes(userid, flow_id) {
        const [rows] = await db.query('CALL sp_chatbot_get_nodes(?, ?)', [userid, flow_id]);
        return rows[0] || [];
    },

    async getNodeById(userid, node_id) {
        const [rows] = await db.query('CALL sp_chatbot_get_node_by_id(?, ?)', [userid, node_id]);
        return rows[0] || [];
    },

    async updateNode(userid, node_id, node_key, label, trigger_keywords, trigger_button_ids, parent_node_id, is_root, is_fallback, sort_order, is_active) {
        const [rows] = await db.query(
            'CALL sp_chatbot_update_node(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [userid, node_id, node_key, label, trigger_keywords, trigger_button_ids, parent_node_id, is_root, is_fallback, sort_order, is_active]
        );
        return rows[0] || [];
    },

    async deleteNode(userid, node_id) {
        const [rows] = await db.query('CALL sp_chatbot_delete_node(?, ?)', [userid, node_id]);
        return rows[0] || [];
    },

    // ─── NODE RESPONSES ───────────────────────────────
    async createNodeResponse(userid, node_id, sort_order, response_type, response_config) {
        const [rows] = await db.query(
            'CALL sp_chatbot_create_node_response(?, ?, ?, ?, ?)',
            [userid, node_id, sort_order, response_type, response_config]
        );
        return rows[0] || [];
    },

    async getNodeResponses(userid, node_id) {
        const [rows] = await db.query('CALL sp_chatbot_get_node_responses_by_node(?, ?)', [userid, node_id]);
        return rows[0] || [];
    },

    async updateNodeResponse(userid, response_id, sort_order, response_type, response_config, is_active) {
        const [rows] = await db.query(
            'CALL sp_chatbot_update_node_response(?, ?, ?, ?, ?, ?)',
            [userid, response_id, sort_order, response_type, response_config, is_active]
        );
        return rows[0] || [];
    },

    async deleteNodeResponse(userid, response_id) {
        const [rows] = await db.query('CALL sp_chatbot_delete_node_response(?, ?)', [userid, response_id]);
        return rows[0] || [];
    },

    // ─── FULL FLOW (nodes + responses in one call) ────
    async getFullFlow(userid, flow_id) {
        const [rows] = await db.query('CALL sp_chatbot_get_full_flow(?, ?)', [userid, flow_id]);
        return rows || [];
    },

    // ─── SESSIONS ─────────────────────────────────────
    async getSessions(userid, flow_id, start_date, end_date) {
        const [rows] = await db.query(
            'CALL sp_chatbot_get_sessions(?, ?, ?, ?)',
            [userid, flow_id, start_date, end_date]
        );
        return rows[0] || [];
    },

    async getSessionMessages(userid, session_id) {
        const [rows] = await db.query('CALL sp_chatbot_get_session_messages(?, ?)', [userid, session_id]);
        return rows[0] || [];
    },

    // ─── ANALYTICS ────────────────────────────────────
    async getFlowAnalytics(userid, flow_id) {
        const [rows] = await db.query('CALL sp_chatbot_get_flow_analytics(?, ?)', [userid, flow_id]);
        return rows[0] || [];
    },

    async upsertClientConfig(userid, account_status_webhook, catalogue_url, app_download_url, order_type) {
        const [rows] = await db.query(
            'CALL sp_chatbot_upsert_client_config(?,?,?,?,?)',
            [userid, account_status_webhook, catalogue_url, app_download_url, order_type]
        );
        return rows[0] || [];
    },

    async getClientConfig(userid) {
        const [rows] = await db.query('CALL sp_chatbot_get_client_config_by_user(?)', [userid]);
        return rows[0] || [];
    },
    // service
    async getSessionWindow(phoneNumberId, clientId, contactWaId) {
        let session = null;
        try {
            const [rows] = await db.query(
                'CALL sp_chatbot_get_session_window(?, ?, ?)',
                [phoneNumberId || null, clientId || null, contactWaId]
            );
            session = rows[0]?.[0] || null;
        } catch (err) {
            console.error('[chatbotServices] session-window SP failed:', err.message);
        }
        const closed = !session
            || String(session.is_window_open) === '0'
            || String(session.is_expired) === '1';
        if (!closed) return session;

        // Fallback: the 24h customer-service window is defined by the
        // customer's last inbound message — check aks_user_conversation
        // directly. The owner resolves via phone_number_id first (correct
        // even when a member login passes its own client_id), else client_id.
        try {
            const [[last]] = await db.query(
                `SELECT MAX(a.indate) AS last_inbound
                   FROM aks_user_conversation a
                  WHERE a.fk_client_id = COALESCE(
                        (SELECT c.fk_user_id FROM aks_whatsapp_credentials c
                          WHERE c.phone_no_id = ? LIMIT 1),
                        (SELECT u.pk_user_id FROM aks_user_login u
                          WHERE u.us_code = ? OR u.pk_user_id = ? LIMIT 1))
                    AND RIGHT(a.contact_no, 10) = RIGHT(?, 10)
                    AND a.sender = '2'
                    AND a.indate >= NOW() - INTERVAL 24 HOUR`,
                [phoneNumberId, clientId, clientId, contactWaId]
            );
            if (last?.last_inbound) {
                const secondsLeft = Math.max(0, Math.floor(
                    (new Date(last.last_inbound).getTime() + 24 * 60 * 60 * 1000 - Date.now()) / 1000
                ));
                const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
                const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
                const ss = String(secondsLeft % 60).padStart(2, '0');
                return {
                    is_expired: 0,
                    is_window_open: 1,
                    can_send_interactive: 1,
                    must_send_template: 0,
                    seconds_left_to_expire: secondsLeft,
                    time_left_to_expire: `${hh}:${mm}:${ss}`
                };
            }
        } catch (err) {
            console.error('[chatbotServices] session-window fallback failed:', err.message);
        }
        return session;
    }

};

module.exports = ChatbotServices;
