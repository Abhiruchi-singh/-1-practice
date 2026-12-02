/**
 * bookingBot.messages.js
 * Pure builders for Meta WhatsApp Cloud API payloads.
 * Payload shapes intentionally mirror chatbotEngine.sendResponse —
 * the formats already proven in production.
 *
 * Meta limits (enforced here by construction):
 *   - interactive button replies : max 3 buttons
 *   - interactive list           : max 10 rows
 *   - cta_url                    : exactly 1 URL button
 */

function text(waId, body) {
    return JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: waId,
        type: 'text',
        text: { body, preview_url: true }
    });
}

function buttons(waId, body, btns, opts = {}) {
    return JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: waId,
        type: 'interactive',
        interactive: {
            type: 'button',
            header: opts.header ? { type: 'text', text: opts.header } : undefined,
            body: { text: body },
            footer: opts.footer ? { text: opts.footer } : undefined,
            action: {
                buttons: (btns || []).slice(0, 3).map(b => ({
                    type: 'reply',
                    reply: { id: b.id, title: String(b.title).slice(0, 20) }
                }))
            }
        }
    });
}

function list(waId, body, buttonLabel, rows, opts = {}) {
    return JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: waId,
        type: 'interactive',
        interactive: {
            type: 'list',
            header: opts.header ? { type: 'text', text: opts.header } : undefined,
            body: { text: body },
            footer: opts.footer ? { text: opts.footer } : undefined,
            action: {
                button: String(buttonLabel || 'View Options').slice(0, 20),
                sections: [{
                    title: opts.sectionTitle || 'Options',
                    rows: (rows || []).slice(0, 10).map(r => ({
                        id: String(r.id).slice(0, 200),
                        title: String(r.title).slice(0, 24),
                        description: r.description ? String(r.description).slice(0, 72) : undefined
                    }))
                }]
            }
        }
    });
}

function ctaUrl(waId, body, displayText, url) {
    return JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: waId,
        type: 'interactive',
        interactive: {
            type: 'cta_url',
            body: { text: body },
            action: {
                name: 'cta_url',
                parameters: {
                    display_text: String(displayText || 'Open').slice(0, 20),
                    url: url || ''
                }
            }
        }
    });
}

module.exports = { text, buttons, list, ctaUrl };
