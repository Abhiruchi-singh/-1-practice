/**
 * WebSocket Manager
 * Manages all connected WS clients, per-phone rooms, and broadcasting.
 * Attach once to the HTTP server, then import anywhere to broadcast.
 */

const { WebSocketServer, WebSocket } = require('ws');
const { v4: uuidv4 } = require('uuid');
const commonFunction = require('../utils/commonFunction');

const LOG = './logs/';

/**
 * Map structure:
 *   clients: Map<socketId, { ws, phoneNumberId, connectedAt }>
 */
const clients = new Map();

let wss = null;

// ─────────────────────────────────────────────────────────────
// INIT — call once from app.js after http.createServer()
// ─────────────────────────────────────────────────────────────
function init(server) {
    wss = new WebSocketServer({ server, path: '/ws' });

    wss.on('connection', (ws, req) => {
        const socketId = uuidv4();
        let phoneNumberId = null;

        commonFunction.writeLog(
            LOG,
            'WS_Manager',
            `New connection: ${socketId} from ${req.socket.remoteAddress}`
        );

        ws.isAlive = true;
        ws.on('pong', () => {
            ws.isAlive = true;
        });

        clients.set(socketId, {
            ws,
            phoneNumberId,
            connectedAt: new Date()
        });

        ws.on('message', (raw) => {
            let msg;
            try {
                msg = JSON.parse(raw);
            } catch {
                ws.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' }));
                return;
            }

            if (msg.type === 'subscribe') {
                const existing = clients.get(socketId);
                if (existing) {
                    existing.phoneNumberId = msg.phoneNumberId || null;
                    clients.set(socketId, existing);

                    ws.send(JSON.stringify({
                        type: 'subscribed',
                        socketId,
                        phoneNumberId: existing.phoneNumberId,
                        message: 'Subscription successful.'
                    }));

                    commonFunction.writeLog(
                        LOG,
                        'WS_Manager',
                        `Subscribe: socketId=${socketId} phoneNumberId=${existing.phoneNumberId}`
                    );
                }
                return;
            }

            if (msg.type === 'unsubscribe') {
                const existing = clients.get(socketId);
                if (existing) {
                    existing.phoneNumberId = null;
                    clients.set(socketId, existing);

                    ws.send(JSON.stringify({
                        type: 'unsubscribed',
                        socketId,
                        message: 'Unsubscribed successfully.'
                    }));

                    commonFunction.writeLog(
                        LOG,
                        'WS_Manager',
                        `Unsubscribe: socketId=${socketId}`
                    );
                }
                return;
            }

            if (msg.type === 'ping') {
                ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
                return;
            }

            ws.send(JSON.stringify({
                type: 'error',
                message: 'Unsupported message type.'
            }));
        });

        ws.on('close', (code, reason) => {
            clients.delete(socketId);
            commonFunction.writeLog(
                LOG,
                'WS_Manager',
                `Disconnected: socketId=${socketId} code=${code} reason=${reason || ''}`
            );
        });

        ws.on('error', (err) => {
            commonFunction.writeLog(
                LOG,
                'WS_Error',
                `socketId=${socketId} error: ${err.message}`
            );
            clients.delete(socketId);
        });

        ws.send(JSON.stringify({
            type: 'connected',
            socketId,
            message: 'Connected. Send { type: "subscribe", phoneNumberId: "..." } to subscribe.'
        }));
    });

    const heartbeatInterval = setInterval(() => {
        wss.clients.forEach((ws) => {
            if (!ws.isAlive) {
                ws.terminate();
                return;
            }
            ws.isAlive = false;
            ws.ping();
        });
    }, 30000);

    wss.on('close', () => clearInterval(heartbeatInterval));

    commonFunction.writeLog(LOG, 'WS_Manager', 'WebSocket server initialized on path /ws');
    return wss;
}

// ─────────────────────────────────────────────────────────────
// BROADCAST HELPERS
// ─────────────────────────────────────────────────────────────

function broadcastToPhoneNumber(phoneNumberId, payload) {
    let sent = 0;
    for (const [, client] of clients) {
        if (
            String(client.phoneNumberId) === String(phoneNumberId) &&
            client.ws.readyState === WebSocket.OPEN
        ) {
            client.ws.send(JSON.stringify(payload));
            sent++;
        }
    }
    return sent;
}

function broadcastAll(payload) {
    let sent = 0;
    for (const [, client] of clients) {
        if (client.ws.readyState === WebSocket.OPEN) {
            client.ws.send(JSON.stringify(payload));
            sent++;
        }
    }
    return sent;
}

function getStats() {
    return {
        total: clients.size,
        subscribed: [...clients.values()].filter(c => c.phoneNumberId).length
    };
}

module.exports = {
    init,
    broadcastToPhoneNumber,
    broadcastAll,
    getStats
};