import { useEffect, useRef } from 'react';
import {
    buildWhatsappSubscribePayload,
    getGrovitWebSocketUrl,
} from '../services/whatsappWebSocket';

const INITIAL_RECONNECT_MS = 1000;
const MAX_RECONNECT_MS = 30000;

/**
 * Native WebSocket client for GrovIT WhatsApp events with auto-reconnect.
 * Connects to wss://ws.grovit.ai/ws and subscribes with phoneNumberId on open.
 */
export function usePrmotoWebSocket({ phoneNumberId, enabled = true, onMessage }) {
    const onMessageRef = useRef(onMessage);
    onMessageRef.current = onMessage;

    useEffect(() => {
        if (!enabled || !phoneNumberId) return undefined;

        let socket = null;
        let reconnectTimer = null;
        let reconnectDelayMs = INITIAL_RECONNECT_MS;
        let disposed = false;

        const clearReconnectTimer = () => {
            if (reconnectTimer) {
                clearTimeout(reconnectTimer);
                reconnectTimer = null;
            }
        };

        const scheduleReconnect = () => {
            if (disposed) return;
            clearReconnectTimer();
            reconnectTimer = setTimeout(() => {
                reconnectTimer = null;
                connect();
            }, reconnectDelayMs);
            reconnectDelayMs = Math.min(reconnectDelayMs * 2, MAX_RECONNECT_MS);
        };

        const connect = () => {
            if (disposed) return;
            clearReconnectTimer();

            const url = getGrovitWebSocketUrl();
            if (import.meta.env.DEV) {
                console.info('[WhatsappWS] connecting', { phoneNumberId, url });
            }
            socket = new WebSocket(url);

            socket.onopen = () => {
                reconnectDelayMs = INITIAL_RECONNECT_MS;
                socket.send(JSON.stringify(buildWhatsappSubscribePayload(phoneNumberId)));
                if (import.meta.env.DEV) {
                    console.info('[WhatsappWS] connected & subscribed', { phoneNumberId });
                }
            };

            socket.onmessage = (event) => {
                let data = null;
                try {
                    data = event.data ? JSON.parse(event.data) : null;
                    // Ignore handshake acks — only real WhatsApp events should refresh UI.
                    if (data?.type === 'connected' || data?.type === 'subscribed') return;
                } catch {
                    // Non-JSON payloads still trigger refresh.
                }
                onMessageRef.current?.(data, event);
            };

            socket.onerror = () => {
                if (import.meta.env.DEV) {
                    console.warn('[WhatsappWS] error', { phoneNumberId });
                }
            };

            socket.onclose = (event) => {
                if (import.meta.env.DEV) {
                    console.warn('[WhatsappWS] closed — will reconnect', {
                        phoneNumberId,
                        code: event.code,
                        reason: event.reason || '(none)',
                    });
                }
                socket = null;
                if (!disposed) scheduleReconnect();
            };
        };

        connect();

        return () => {
            disposed = true;
            clearReconnectTimer();
            if (socket) {
                socket.onclose = null;
                socket.close();
                socket = null;
            }
        };
    }, [phoneNumberId, enabled]);
}
