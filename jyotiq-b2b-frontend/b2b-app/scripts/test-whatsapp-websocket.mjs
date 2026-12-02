/**
 * Verifies GrovIT WhatsApp WebSocket URL, subscribe payload, and live connection.
 * Run: node scripts/test-whatsapp-websocket.mjs
 */
import WebSocket from 'ws';

const PHONE_NUMBER_ID = process.env.WS_PHONE_NUMBER_ID || '1020569384461562';
const WS_URL = process.env.VITE_WS_BASE_URL
    ? `${process.env.VITE_WS_BASE_URL.replace(/\/$/, '')}/ws`
    : 'wss://ws.grovit.ai/ws';

const buildWhatsappSubscribePayload = (phoneNumberId) => ({
    type: 'subscribe',
    phoneNumberId: String(phoneNumberId),
});

function assert(condition, message) {
    if (!condition) {
        console.error('FAIL:', message);
        process.exit(1);
    }
    console.log('PASS:', message);
}

// 1. Payload shape
const payload = buildWhatsappSubscribePayload(PHONE_NUMBER_ID);
assert(payload.type === 'subscribe', 'subscribe payload has type "subscribe"');
assert(payload.phoneNumberId === String(PHONE_NUMBER_ID), 'subscribe payload has phoneNumberId string');

// 2. Live connection (mirrors usePrmotoWebSocket onopen behavior)
const messages = [];
await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
        reject(new Error('Timed out waiting for subscribed confirmation'));
    }, 10000);

    const ws = new WebSocket(WS_URL);

    ws.on('open', () => {
        console.log('INFO: socket open ->', WS_URL);
        ws.send(JSON.stringify(buildWhatsappSubscribePayload(PHONE_NUMBER_ID)));
    });

    ws.on('message', (data) => {
        const text = data.toString();
        messages.push(text);
        console.log('INFO: received ->', text);

        try {
            const parsed = JSON.parse(text);
            if (parsed.type === 'subscribed') {
                clearTimeout(timeout);
                ws.close();
                resolve();
            }
        } catch {
            // keep waiting
        }
    });

    ws.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
    });
});

assert(messages.length >= 2, 'server sent connected + subscribed messages');
const subscribed = JSON.parse(messages.find((m) => m.includes('"subscribed"')));
assert(subscribed.phoneNumberId === String(PHONE_NUMBER_ID), 'server confirmed subscription for phoneNumberId');
assert(subscribed.type === 'subscribed', 'server response type is subscribed');

console.log('\nAll WebSocket checks passed.');
