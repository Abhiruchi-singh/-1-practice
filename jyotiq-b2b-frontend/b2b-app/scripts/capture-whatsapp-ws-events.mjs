/**
 * Capture raw GrovIT WhatsApp WebSocket events for debugging.
 * Run: node scripts/capture-whatsapp-ws-events.mjs
 * Optional: WS_PHONE_NUMBER_ID=... WS_LISTEN_SECONDS=90
 */
import WebSocket from 'ws';

const PHONE_NUMBER_ID = process.env.WS_PHONE_NUMBER_ID || '1020569384461562';
const LISTEN_SECONDS = Number(process.env.WS_LISTEN_SECONDS || 90);
const WS_URL = process.env.VITE_WS_BASE_URL
    ? `${process.env.VITE_WS_BASE_URL.replace(/\/$/, '')}/ws`
    : 'wss://ws.grovit.ai/ws';

const events = [];

const ws = new WebSocket(WS_URL);

ws.on('open', () => {
    console.log(`[capture] connected -> ${WS_URL}`);
    console.log(`[capture] subscribing phoneNumberId=${PHONE_NUMBER_ID}`);
    console.log(`[capture] listening for ${LISTEN_SECONDS}s — send a WhatsApp message now\n`);
    ws.send(JSON.stringify({ type: 'subscribe', phoneNumberId: PHONE_NUMBER_ID }));
});

ws.on('message', (raw) => {
    const text = raw.toString();
    let parsed = null;
    try {
        parsed = JSON.parse(text);
    } catch {
        parsed = { _parseError: true, raw: text };
    }
    events.push({ at: new Date().toISOString(), parsed });
    console.log('--- event', events.length, '---');
    console.log(JSON.stringify(parsed, null, 2));
});

ws.on('error', (err) => {
    console.error('[capture] error', err.message);
    process.exit(1);
});

setTimeout(() => {
    console.log(`\n[capture] done — ${events.length} event(s) received`);
    ws.close();
    process.exit(0);
}, LISTEN_SECONDS * 1000);
