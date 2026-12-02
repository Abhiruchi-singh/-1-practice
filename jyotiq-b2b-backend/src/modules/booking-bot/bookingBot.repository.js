/**
 * bookingBot.repository.js
 * DB layer for the standalone WhatsApp booking bot.
 * Two tables only: wa_booking_bot_config (per phone_number_id) and
 * wa_booking_bot_sessions (per phone_number_id + wa_id conversation).
 * Nothing here touches the legacy chatbot flow tables.
 */

const db = require('../../config/db');

const CONFIG_CACHE_TTL_MS = 60 * 1000;
const configCache = new Map(); // phone_number_id -> { config, expiresAt }

function safeJsonParse(value, fallback = {}) {
    try {
        if (!value) return fallback;
        if (typeof value === 'object') return value;
        return JSON.parse(value);
    } catch (_) { return fallback; }
}

/**
 * Bot config for a Meta phone_number_id.
 * Positive AND negative results are cached briefly so non-bot tenants
 * pay at most one tiny indexed query per minute of inbound traffic.
 * Returns null when no row exists or the bot is disabled.
 */
async function getConfig(phoneNumberId) {
    const key = String(phoneNumberId);
    const hit = configCache.get(key);
    if (hit && hit.expiresAt > Date.now()) return hit.config;

    let config = null;
    try {
        const [rows] = await db.query(
            'SELECT * FROM wa_booking_bot_config WHERE phone_number_id = ? LIMIT 1',
            [key]
        );
        const row = rows && rows[0];
        if (row && Number(row.enabled) === 1) {
            config = {
                ...row,
                meeting_modes: safeJsonParse(row.meeting_modes, null)
            };
        }
    } catch (err) {
        // Table missing / DB hiccup — treat as "no config" so the
        // legacy engine path stays the behaviour for everyone.
        configCache.set(key, { config: null, expiresAt: Date.now() + CONFIG_CACHE_TTL_MS });
        return null;
    }

    configCache.set(key, { config, expiresAt: Date.now() + CONFIG_CACHE_TTL_MS });
    return config;
}

/** Bust the cached config (used after admin edits / tests). */
function invalidateConfig(phoneNumberId) {
    configCache.delete(String(phoneNumberId));
}

async function getSession(phoneNumberId, waId) {
    const [rows] = await db.query(
        'SELECT * FROM wa_booking_bot_sessions WHERE phone_number_id = ? AND wa_id = ? LIMIT 1',
        [String(phoneNumberId), String(waId)]
    );
    return (rows && rows[0]) || null;
}

async function createSession(phoneNumberId, waId) {
    await db.query(
        'INSERT IGNORE INTO wa_booking_bot_sessions (phone_number_id, wa_id, state, data) VALUES (?, ?, ?, ?)',
        [String(phoneNumberId), String(waId), 'NEW', JSON.stringify({})]
    );
    return getSession(phoneNumberId, waId);
}

async function saveSession(phoneNumberId, waId, state, data) {
    await db.query(
        'UPDATE wa_booking_bot_sessions SET state = ?, data = ? WHERE phone_number_id = ? AND wa_id = ?',
        [state, JSON.stringify(data || {}), String(phoneNumberId), String(waId)]
    );
}

const TZ_CACHE_TTL_MS = 10 * 60 * 1000;
const tzCache = new Map(); // tenant_id -> { tz, expiresAt }

/**
 * Tenant timezone from tenant_configurations (same source slot.service uses).
 * Needed so "today/tomorrow" slot offers are generated in the tenant's
 * local day, not the server's.
 */
async function getTenantTimezone(tenantId) {
    const key = String(tenantId);
    const hit = tzCache.get(key);
    if (hit && hit.expiresAt > Date.now()) return hit.tz;

    let tz = 'UTC';
    try {
        const [rows] = await db.query(
            'SELECT default_timezone FROM tenant_configurations WHERE tenant_id = ? LIMIT 1',
            [tenantId]
        );
        if (rows && rows[0] && rows[0].default_timezone) tz = rows[0].default_timezone;
    } catch (_) { /* fall back to UTC */ }

    tzCache.set(key, { tz, expiresAt: Date.now() + TZ_CACHE_TTL_MS });
    return tz;
}

/**
 * Every booking-module read path (sp_get_calendar_view,
 * sp_get_booked_slots_for_date, findBookingById) INNER JOINs
 * catalog_orders on slot_bookings.order_id — so a bot booking needs a
 * real order row to be visible. This creates a lightweight "lead order":
 * the customer's WhatsApp name/number, zero price (free consultation),
 * meta JSON carrying bot context (wa_id, mode, ad source).
 */
async function insertLeadOrder({
    tenantId, serviceId, variantId, clientName, clientMobile,
    scheduledDate, scheduledStart, scheduledEnd, meta
}) {
    const orderRef = `WAB-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;
    const [result] = await db.query(
        `INSERT INTO catalog_orders
           (tenant_id, order_ref, catalog_type,
            service_id, variant_id, client_name, client_mobile,
            scheduled_date, scheduled_start, scheduled_end,
            unit_price, total_amount, order_status, notes, meta)
         VALUES (?, ?, 'BOOKING', ?, ?, ?, ?, ?, ?, ?, 0, 0, 'CONFIRMED', ?, ?)`,
        [
            tenantId, orderRef, serviceId, variantId,
            String(clientName || 'WhatsApp Lead').slice(0, 200),
            String(clientMobile || '').slice(0, 20),
            scheduledDate || null, scheduledStart || null, scheduledEnd || null,
            'Booked via WhatsApp booking bot',
            JSON.stringify(meta || {})
        ]
    );
    return result.insertId;
}

/** Keep a reused lead order's scheduled_* in sync on re-booking. */
async function updateLeadOrderSchedule(tenantId, orderId, scheduledDate, scheduledStart) {
    await db.query(
        'UPDATE catalog_orders SET scheduled_date = ?, scheduled_start = ? WHERE id = ? AND tenant_id = ?',
        [scheduledDate, scheduledStart, orderId, tenantId]
    );
}

/**
 * Audit log for every AI call (question, answer, latency, ok).
 * Best-effort: silently no-ops if migrations-019 hasn't been applied yet.
 */
async function logAiExchange({ phoneNumberId, waId, kind, prompt, response, ok, latencyMs }) {
    try {
        await db.query(
            'INSERT INTO wa_booking_bot_ai_logs (phone_number_id, wa_id, kind, prompt_text, response_text, ok, latency_ms) VALUES (?,?,?,?,?,?,?)',
            [String(phoneNumberId), String(waId), String(kind), prompt || null, response || null, ok ? 1 : 0, latencyMs || null]
        );
    } catch (_) { /* log table may not exist pre-migration */ }
}

/**
 * Sessions joined to their slot booking — used by the reminder cron.
 * Returns rows where a CONFIRMED booking exists for a bot session.
 */
async function findUpcomingBookingSessions() {
    const [rows] = await db.query(
        `SELECT s.phone_number_id, s.wa_id, s.state, s.data,
                sb.id AS booking_id, sb.tenant_id, sb.booking_date, sb.start_time,
                sb.end_time, sb.duration_minutes, sb.timezone, sb.status AS booking_status,
                sb.resource_id
           FROM wa_booking_bot_sessions s
           JOIN slot_bookings sb
             ON sb.id = CAST(JSON_UNQUOTE(JSON_EXTRACT(s.data, '$.booking_id')) AS UNSIGNED)
          WHERE s.state IN ('CONFIRMED', 'DONE')
            AND sb.status = 'CONFIRMED'`
    );
    return rows || [];
}

module.exports = {
    getConfig,
    invalidateConfig,
    getTenantTimezone,
    insertLeadOrder,
    updateLeadOrderSchedule,
    getSession,
    createSession,
    saveSession,
    findUpcomingBookingSessions,
    logAiExchange,
    safeJsonParse
};
