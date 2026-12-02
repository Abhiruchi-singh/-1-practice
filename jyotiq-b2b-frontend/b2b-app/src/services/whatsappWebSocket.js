import { getGrovitWebSocketUrl as resolveGrovitWebSocketUrl } from '../config/apiEndpoints.js';

/**
 * GrovIT WhatsApp WebSocket endpoint.
 * Configured via VITE_WS_BASE_URL (origin only, e.g. wss://ws.grovit.ai).
 */
export function getGrovitWebSocketUrl() {
  return resolveGrovitWebSocketUrl();
}

/**
 * Subscribe payload sent after the socket opens.
 * Example: { type: "subscribe", phoneNumberId: "1020569384461562" }
 */
export function buildWhatsappSubscribePayload(phoneNumberId) {
  return {
    type: 'subscribe',
    phoneNumberId: String(phoneNumberId),
  };
}
