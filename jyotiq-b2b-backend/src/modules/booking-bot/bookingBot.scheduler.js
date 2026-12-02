/**
 * bookingBot.scheduler.js
 * Reminder / follow-up cron for the booking bot (steps 8–11 of the flow).
 *
 * - Runs only when BOOKING_BOT_SCHEDULER_ENABLED === 'true'.
 * - Scans bot sessions joined to CONFIRMED slot_bookings once a minute.
 * - 24h / 1h reminders: sent as interactive messages when the customer's
 *   24h service window is open; when closed they are sent as the configured
 *   Meta template (config.reminder_template). No template configured ->
 *   logged and skipped, never a blind free-form send (Meta would reject it).
 * - Post-meeting follow-up: interactive buttons ~1h after booking end.
 * - Each send is guarded by a flag in session `data` — a crashed or
 *   restarted cron never double-sends.
 */

const { DateTime } = require('luxon');
const repo = require('./bookingBot.repository');
const msg = require('./bookingBot.messages');
const service = require('./bookingBot.service');
const whatsappUtils = require('../marketing/utils/whatsappUtils');
const commonFunction = require('../marketing/utils/commonFunction');
const WhatsappServices = require('../marketing/services/Whatsapp/whatsappServices');
const ChatbotServices = require('../marketing/services/chatbot/chatbotServices');
const coreMessagingGuard = require('../core-sso/core-messaging-guard');

const LOG = './logs/';
const TICK_MS = 60 * 1000;
let timer = null;

function bookingDateTime(row, field) {
    const date = typeof row.booking_date === 'string'
        ? row.booking_date.slice(0, 10)
        : DateTime.fromJSDate(row.booking_date).toISODate();
    const time = String(row[field] || '00:00:00').slice(0, 8);
    return DateTime.fromISO(`${date}T${time}`, { zone: row.timezone || 'UTC' });
}

async function resolveCtx(row) {
    const credResult = await WhatsappServices.getWhatsappCredentials2(row.phone_number_id);
    const cred = credResult && credResult[0];
    if (!cred) return null;
    return {
        phoneNumberId: row.phone_number_id,
        waId: row.wa_id,
        apiUrl: `https://graph.facebook.com/v21.0/${row.phone_number_id}/messages`,
        apiToken: cred.token || '',
        userId: cred.userid || cred.user_id || 0,
        contactName: repo.safeJsonParse(row.data, {}).contact_name
    };
}

async function isWindowOpen(row) {
    try {
        const session = await ChatbotServices.getSessionWindow(row.phone_number_id, null, row.wa_id);
        return !!(session && (Number(session.is_window_open) === 1 || Number(session.can_send_interactive) === 1));
    } catch (_) {
        return false;
    }
}

async function sendReminder(row, config, data, ctx, when, flag, buttonsList) {
    // Core billing guard — CORE tenants obey suspension/caps; DIRECT unaffected.
    // Blocked reminders are skipped (logged), never a booking-flow failure.
    try {
        const msgGuard = await coreMessagingGuard.checkMessagingAllowed({ userRef: ctx.userId });
        if (!msgGuard.allowed) {
            commonFunction.writeLog(LOG, 'BookingBot',
                `${flag} blocked by core-guard (${msgGuard.reason}) waId=${row.wa_id} booking=${row.booking_id}`);
            return false;
        }
    } catch (_) { /* fail-open — guard must never break reminders */ }

    const firstName = (data.contact_name || 'there').split(' ')[0];
    const body = `Hi ${firstName}! Reminder: your session with ` +
        `${data.slot_resource_name || config.advisor_label || 'our advisor'} is ${when}.` +
        (data.mode === 'meet' && config.meet_link ? `\n🔗 Join: ${config.meet_link}` : '');

    if (await isWindowOpen(row)) {
        if (buttonsList && buttonsList.length) {
            await service.sendBotMessage(ctx, msg.buttons(ctx.waId, body, buttonsList), 'interactive', body);
        } else {
            await service.sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
        }
    } else if (config.reminder_template) {
        await whatsappUtils.executeWhatsappTemplate(
            ctx.apiUrl, ctx.apiToken, config.reminder_template, [ctx.waId], [body], [], 'en'
        );
        try {
            await WhatsappServices.insertWhatsappConversationV3(
                ctx.userId, ctx.waId, body, '', '1', 'template', '', '', '', ''
            );
        } catch (logErr) {
            commonFunction.writeLog(LOG, 'BookingBot',
                `template log error waId=${row.wa_id}: ${logErr.message}`);
        }
    } else {
        commonFunction.writeLog(LOG, 'BookingBot',
            `${flag} skipped (window closed, no reminder_template) waId=${row.wa_id} booking=${row.booking_id}`);
        return false;
    }
    return true;
}

async function tick() {
    const rows = await repo.findUpcomingBookingSessions();
    if (!rows.length) return;

    const configCache = new Map();
    for (const row of rows) {
        try {
            let config = configCache.get(row.phone_number_id);
            if (config === undefined) {
                config = await repo.getConfig(row.phone_number_id);
                configCache.set(row.phone_number_id, config);
            }
            if (!config) continue;

            const data = repo.safeJsonParse(row.data, {});
            const start = bookingDateTime(row, 'start_time');
            const end = bookingDateTime(row, 'end_time');
            const now = DateTime.now().setZone(row.timezone || 'UTC');
            const minutesUntil = start.diff(now, 'minutes').minutes;
            const minutesAfterEnd = now.diff(end, 'minutes').minutes;

            // 24h reminder — wide window so one missed tick still sends.
            if (!data.reminder_24h && minutesUntil <= 24 * 60 && minutesUntil > 23 * 60) {
                const ctx = await resolveCtx(row);
                if (ctx && await sendReminder(row, config, data, ctx, 'tomorrow', 'reminder_24h', [
                    { id: `bb:confirm:${row.booking_id}`, title: '1️⃣ Confirm' },
                    { id: 'bb:resched', title: '2️⃣ Reschedule' }
                ])) {
                    data.reminder_24h = true;
                    await repo.saveSession(row.phone_number_id, row.wa_id, row.state, data);
                }
            }

            // 1h reminder.
            if (!data.reminder_1h && minutesUntil <= 65 && minutesUntil > 20) {
                const ctx = await resolveCtx(row);
                if (ctx && await sendReminder(row, config, data, ctx,
                    'in about 1 hour 🕐', 'reminder_1h', null)) {
                    data.reminder_1h = true;
                    await repo.saveSession(row.phone_number_id, row.wa_id, row.state, data);
                }
            }

            // Post-meeting follow-up ~1h after end (cap 24h so stale rows don't fire).
            if (!data.post_meeting && minutesAfterEnd >= 60 && minutesAfterEnd < 24 * 60) {
                const ctx = await resolveCtx(row);
                if (ctx && await isWindowOpen(row)) {
                    const firstName = (data.contact_name || 'there').split(' ')[0];
                    const body = `Hope the session helped, ${firstName}! 😊 What next?`;
                    await service.sendBotMessage(ctx, msg.buttons(ctx.waId, body, [
                        { id: 'bb:post:start', title: "✅ Let's Start" },
                        { id: 'bb:post:question', title: '❓ More Questions' },
                        { id: 'bb:post:later', title: '⏸ Later' }
                    ]), 'interactive', body);
                    data.post_meeting = true;
                    await repo.saveSession(row.phone_number_id, row.wa_id, 'DONE', data);
                }
            }
        } catch (err) {
            commonFunction.writeLog(LOG, 'BookingBot',
                `scheduler row error waId=${row.wa_id}: ${err.message}`);
        }
    }
}

function startScheduler() {
    if (process.env.BOOKING_BOT_SCHEDULER_ENABLED !== 'true') {
        console.log('Booking bot scheduler disabled (BOOKING_BOT_SCHEDULER_ENABLED != true)');
        return;
    }
    if (timer) return;
    timer = setInterval(() => {
        tick().catch(err =>
            commonFunction.writeLog(LOG, 'BookingBot', `scheduler tick error: ${err.message}`));
    }, TICK_MS);
    console.log('Booking bot scheduler started');
}

module.exports = { startScheduler };
