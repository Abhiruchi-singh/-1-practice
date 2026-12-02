/**
 * bookingBot.service.js
 * Standalone interactive WhatsApp booking bot (code-driven, no flow builder).
 *
 * Routing contract (see whatsappWebhook.js):
 *   tryHandle() returns false  -> no bot config for this phone_number_id,
 *                                 caller runs the legacy chatbotEngine.
 *   tryHandle() returns true   -> the bot owns this number; message claimed.
 *                                 It NEVER throws to the caller — any internal
 *                                 error is logged and answered with a safe text.
 *
 * All bot button/row ids are prefixed "bb:" — greppable in logs and
 * collision-free with legacy flow button ids.
 */

const { DateTime } = require('luxon');
const repo = require('./bookingBot.repository');
const msg = require('./bookingBot.messages');
const whatsappUtils = require('../marketing/utils/whatsappUtils');
const commonFunction = require('../marketing/utils/commonFunction');
const WhatsappServices = require('../marketing/services/Whatsapp/whatsappServices');
const slotService = require('../slot-management/slot.service');
const slotRepo = require('../slot-management/slot.repository');
const ai = require('./bookingBot.ai');

const LOG = './logs/';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_SLOT_ROWS = 9; // +1 "show more days" row = 10 (Meta list limit)
const MAX_QA_PER_SESSION = 5;
const MAX_TIME_RETRIES = 2;

// ── Static option maps ───────────────────────────────────────────────────────

const MODES = {
    call:   { id: 'bb:mode:call',   title: '📞 Phone Call',   label: '📞 Phone Call' },
    meet:   { id: 'bb:mode:meet',   title: '📹 Google Meet',  label: '📹 Google Meet' },
    office: { id: 'bb:mode:office', title: '🏢 Office Visit', label: '🏢 Office Visit' }
};
const DEFAULT_MODES = ['call', 'meet', 'office'];

// ── Send + log helper (shared with the scheduler) ────────────────────────────

async function sendBotMessage(ctx, payload, logType, logText, logConfig) {
    const metaResponse = await whatsappUtils.sendMessage(ctx.apiUrl, ctx.apiToken, payload);
    try {
        const metaDecoded = metaResponse ? JSON.parse(metaResponse) : null;
        await WhatsappServices.insertWhatsappConversationV3(
            ctx.userId,
            ctx.waId,
            logText || '',
            metaDecoded?.messages?.[0]?.id || '',
            '1',
            logType || 'text',
            '',
            '',
            '',
            typeof logConfig === 'string' ? logConfig : JSON.stringify(logConfig || {})
        );
    } catch (err) {
        commonFunction.writeLog(LOG, 'BookingBot', `ERROR save conversation: ${err.message}`);
    }
    return metaResponse;
}

function advisorName(config, sessionData) {
    return sessionData?.slot_resource_name || config.advisor_label || 'our advisor';
}

function businessName(config) {
    return config.business_label || 'our team';
}

// ── State prompts ────────────────────────────────────────────────────────────

async function sendWelcome(ctx, config, data) {
    const firstName = (data.contact_name || 'there').split(' ')[0];
    const body = `Hi ${firstName}! 👋 Welcome to ${businessName(config)}.\n` +
        `I can book your consultation in under a minute — or ask me anything first.`;
    await sendBotMessage(ctx, msg.buttons(ctx.waId, body, [
        { id: 'bb:book', title: '📅 Book Session' },
        { id: 'bb:ask', title: '❓ Ask a Question' }
    ]), 'interactive', body);
}

async function sendAskQuestionPrompt(ctx, config, data) {
    const body = 'Sure — type your question and our advisor will reply here shortly.';
    await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
}

function slotLabel(slot, timezone) {
    const dt = DateTime.fromISO(`${slot.date}T${slot.start}`, { zone: timezone });
    const today = DateTime.now().setZone(timezone).startOf('day');
    const slotDay = dt.startOf('day');
    let dayLabel;
    if (slotDay.equals(today)) dayLabel = 'Today';
    else if (slotDay.equals(today.plus({ days: 1 }))) dayLabel = 'Tomorrow';
    else dayLabel = dt.toFormat('ccc dd LLL');
    return `${dayLabel}, ${dt.toFormat('h:mm a')}`;
}

async function fetchSlotOptions(config, dayOffset) {
    const options = [];
    const days = Math.max(1, Number(config.slot_days_ahead) || 3);
    const timezone = await repo.getTenantTimezone(config.tenant_id);
    for (let i = 0; i < days && options.length < MAX_SLOT_ROWS; i++) {
        const offset = dayOffset + i;
        const date = DateTime.now().setZone(timezone).plus({ days: offset }).toISODate();
        try {
            const res = await slotService.getAvailableSlots({
                tenantId: config.tenant_id,
                serviceId: config.service_id,
                variantIds: [config.variant_id],
                date,
                intervalMinutes: config.interval_minutes || 30
            });
            for (const s of (res.slots || [])) {
                options.push({
                    date: s.date,
                    start: s.start,
                    resource_id: s.resource_ids?.[0] || null,
                    resource_name: s.resource_names?.[0] || null
                });
                if (options.length >= MAX_SLOT_ROWS) break;
            }
        } catch (err) {
            commonFunction.writeLog(LOG, 'BookingBot',
                `getAvailableSlots failed tenant=${config.tenant_id} date=${date}: ${err.message}`);
        }
    }
    return { options, timezone };
}

async function sendSlots(ctx, config, data, dayOffset) {
    const { options, timezone } = await fetchSlotOptions(config, dayOffset || 0);

    if (!options.length) {
        const body = `Sorry, no consultation slots are open in the next few days — ` +
            `${advisorName(config, data)}'s team will reach out here with times shortly.`;
        await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
        return 'DONE';
    }

    const rows = options.map(o => ({
        id: `bb:slot:${o.date}|${o.start}|${o.resource_id || ''}`,
        title: slotLabel(o, timezone),
        description: o.resource_name || advisorName(config, data)
    }));
    rows.push({
        id: `bb:days:${(dayOffset || 0) + Math.max(1, Number(config.slot_days_ahead) || 3)}`,
        title: '➜ Show more days',
        description: 'See later dates'
    });

    const body = `Here are the best times to talk to ${advisorName(config, data)}:`;
    await sendBotMessage(ctx, msg.list(ctx.waId, body, 'Pick a time', rows,
        { sectionTitle: 'Available slots' }), 'interactive', body);
    return 'SHOW_SLOTS';
}

/** Compact label for slot reply-buttons (Meta caps titles at 20 chars). */
function slotButtonLabel(slot, timezone) {
    const dt = DateTime.fromISO(`${slot.date}T${slot.start}`, { zone: timezone });
    const today = DateTime.now().setZone(timezone).startOf('day');
    const d = dt.startOf('day');
    const day = d.equals(today) ? 'Today'
        : d.equals(today.plus({ days: 1 })) ? 'Tomorrow'
        : dt.toFormat('ccc d LLL');
    return `${day}, ${dt.toFormat('h:mm a')}`.slice(0, 20);
}

/** Available slots for ONE specific date — used by the custom-time path. */
async function fetchSlotsForDate(config, date) {
    try {
        const res = await slotService.getAvailableSlots({
            tenantId: config.tenant_id,
            serviceId: config.service_id,
            variantIds: [config.variant_id],
            date,
            intervalMinutes: config.interval_minutes || 30
        });
        return (res.slots || []).map(s => ({
            date: s.date,
            start: s.start,
            resource_id: s.resource_ids?.[0] || null,
            resource_name: s.resource_names?.[0] || null
        }));
    } catch (err) {
        commonFunction.writeLog(LOG, 'BookingBot',
            `getAvailableSlots(custom) failed tenant=${config.tenant_id} date=${date}: ${err.message}`);
        return [];
    }
}

/** Sort real slot options by closeness to the user's requested moment. */
function pickNearest(options, parsed, timezone) {
    const targetHour = parsed.time
        ? Number(parsed.time.slice(0, 2)) + Number(parsed.time.slice(3, 5)) / 60
        : parsed.period ? { morning: 9, afternoon: 14.5, evening: 18.5, night: 22 }[parsed.period] || 12
        : 10;
    const target = DateTime.fromISO(`${parsed.date}T00:00`, { zone: timezone }).plus({ hours: targetHour });
    return [...options].sort((a, b) =>
        Math.abs(DateTime.fromISO(`${a.date}T${a.start}`, { zone: timezone }).diff(target).as('minutes')) -
        Math.abs(DateTime.fromISO(`${b.date}T${b.start}`, { zone: timezone }).diff(target).as('minutes')));
}

/**
 * Time selection entry point.
 * AI on  → 3 buttons: two nearest real slots + "Pick own time".
 * AI off → the proven interactive list (unchanged legacy behaviour).
 */
async function sendTimeChoices(ctx, config, data, dayOffset) {
    if (!ai.aiAvailable(config)) return sendSlots(ctx, config, data, dayOffset);

    const { options, timezone } = await fetchSlotOptions(config, dayOffset || 0);
    if (!options.length) {
        const body = `Sorry, no consultation slots are open in the next few days — ` +
            `${advisorName(config, data)}'s team will reach out here with times shortly.`;
        await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
        return 'DONE';
    }

    const btns = options.slice(0, 2).map(o => ({
        id: `bb:slot:${o.date}|${o.start}|${o.resource_id || ''}`,
        title: slotButtonLabel(o, timezone)
    }));
    btns.push({ id: 'bb:custom', title: '🕒 Pick own time' });

    const body = `When works best for you? Closest times with ${advisorName(config, data)}:`;
    await sendBotMessage(ctx, msg.buttons(ctx.waId, body, btns), 'interactive', body);
    return 'SHOW_SLOTS';
}

async function sendCustomTimePrompt(ctx) {
    const body = 'Sure — tell me when you\'d like it.\ne.g. "tomorrow 5pm" or "saturday morning"';
    await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
}

/**
 * Custom-time input (ASK_CUSTOM_TIME state, or free text while slots shown).
 * AI translates the text → the slot engine decides what's actually bookable.
 */
async function handleCustomTimeInput(ctx, config, data, text) {
    const timezone = await repo.getTenantTimezone(config.tenant_id);
    const days = Math.max(1, Number(config.slot_days_ahead) || 3);
    const parsed = await ai.parseCustomTime(ctx, config, text, timezone, days);

    if (!parsed) {
        data.time_retries = (data.time_retries || 0) + 1;
        if (data.time_retries >= MAX_TIME_RETRIES) {
            data.time_retries = 0;
            return sendTimeChoices(ctx, config, data, 0);
        }
        const body = 'I didn\'t catch a day and time — try like "tomorrow 5pm" or "saturday morning".';
        await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
        return 'ASK_CUSTOM_TIME';
    }
    data.time_retries = 0;

    // Real availability for the requested date — the only source of truth.
    const slots = await fetchSlotsForDate(config, parsed.date);
    let chosen = null;
    if (slots.length) {
        if (parsed.time) {
            chosen = slots.find(s => String(s.start).slice(0, 5) === parsed.time);
        } else {
            const range = ai.PERIOD_HOURS[parsed.period] || [0, 24];
            chosen = slots.find(s => {
                const h = Number(String(s.start).slice(0, 2));
                return h >= range[0] && h < range[1];
            }) || slots[0];
        }
    }

    if (chosen) {
        data.slot_date = chosen.date;
        data.slot_start = String(chosen.start).slice(0, 5);
        if (chosen.resource_id) data.slot_resource_id = chosen.resource_id;
        if (chosen.resource_name) data.slot_resource_name = chosen.resource_name;
        const okBody = `${slotLabel(chosen, timezone)} works!`;
        await sendBotMessage(ctx, msg.text(ctx.waId, okBody), 'text', okBody);
        await sendModePicker(ctx, config, data);
        return 'ASK_MODE';
    }

    // Requested moment not open → offer the two nearest REAL options.
    const { options } = await fetchSlotOptions(config, 0);
    const nearest = pickNearest(options, parsed, timezone).slice(0, 2);
    if (!nearest.length) {
        const body = `That time isn't open and nothing else is free in the next few days — ` +
            `${advisorName(config, data)}'s team will reach out here shortly.`;
        await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
        return 'DONE';
    }
    const btns = nearest.map(o => ({
        id: `bb:slot:${o.date}|${o.start}|${o.resource_id || ''}`,
        title: slotButtonLabel(o, timezone)
    }));
    btns.push({ id: 'bb:custom', title: '🕒 Try another time' });
    const body = 'That time isn\'t open. Closest I have:';
    await sendBotMessage(ctx, msg.buttons(ctx.waId, body, btns), 'interactive', body);
    return 'ASK_CUSTOM_TIME';
}

async function sendModePicker(ctx, config, data) {
    const modes = Array.isArray(config.meeting_modes) && config.meeting_modes.length
        ? config.meeting_modes.filter(m => MODES[m])
        : DEFAULT_MODES;
    const body = 'How would you like to meet?';
    await sendBotMessage(ctx, msg.buttons(ctx.waId, body,
        modes.map(m => MODES[m])), 'interactive', body);
}

function googleCalendarUrl(booking, config, data) {
    try {
        const tz = booking.timezone || 'UTC';
        const start = DateTime.fromISO(`${booking.local_date}T${booking.local_start}`, { zone: tz });
        const end = booking.local_end
            ? DateTime.fromISO(`${booking.local_date}T${booking.local_end}`, { zone: tz })
            : start.plus({ minutes: booking.duration_minutes || 30 });
        const fmt = "yyyyLLdd'T'HHmmss'Z'";
        const params = new URLSearchParams({
            action: 'TEMPLATE',
            text: `Consultation — ${businessName(config)}`,
            dates: `${start.toUTC().toFormat(fmt)}/${end.toUTC().toFormat(fmt)}`,
            details: `Consultation with ${advisorName(config, data)}`
        });
        return `https://calendar.google.com/calendar/render?${params.toString()}`;
    } catch (_) {
        return 'https://calendar.google.com/';
    }
}

async function sendConfirmation(ctx, config, data, booking) {
    const firstName = (data.contact_name || 'there').split(' ')[0];
    const modeLabel = MODES[data.mode]?.label || '';
    const dt = DateTime.fromISO(`${booking.local_date}T${booking.local_start}`, { zone: booking.timezone || 'UTC' });
    const when = `${dt.toFormat('ccc, dd LLL')} — ${dt.toFormat('h:mm a')}`;

    const body = `✅ You're booked, ${firstName}!\n` +
        `🗓 ${when}\n` +
        (modeLabel ? `${modeLabel} (link comes with your reminder)\n` : '') +
        `👤 ${advisorName(config, data)}`;

    await sendBotMessage(ctx, msg.ctaUrl(ctx.waId, body, 'Add to Calendar',
        googleCalendarUrl(booking, config, data)), 'interactive', body);

    const changeBody = 'Need a different time?';
    await sendBotMessage(ctx, msg.buttons(ctx.waId, changeBody, [
        { id: 'bb:resched', title: '🔁 Reschedule' }
    ]), 'interactive', changeBody);
}

// ── Session helpers ──────────────────────────────────────────────────────────

async function loadSession(ctx) {
    let session = await repo.getSession(ctx.phoneNumberId, ctx.waId);
    if (!session) session = await repo.createSession(ctx.phoneNumberId, ctx.waId);
    if (!session) return null;

    const data = repo.safeJsonParse(session.data, {});
    const stale = Date.now() - new Date(session.updated_at).getTime() > SESSION_TTL_MS;

    if (stale && session.state !== 'NEW') {
        // Reset the conversation but keep identity fields — a returning
        // customer with a past booking still skips qualification (step 12).
        return {
            state: 'NEW',
            data: {
                contact_name: data.contact_name,
                source: data.source,
                booking_id: data.booking_id
            }
        };
    }
    return { state: session.state || 'NEW', data };
}

async function persist(ctx, state, data) {
    await repo.saveSession(ctx.phoneNumberId, ctx.waId, state, data);
}

// ── Booking actions ──────────────────────────────────────────────────────────

async function attemptBooking(ctx, config, data) {
    try {
        if (!data.slot_date || !data.slot_start) return null;

        const timezone = await repo.getTenantTimezone(config.tenant_id);
        const requested = DateTime.fromISO(`${data.slot_date}T${data.slot_start}`, { zone: timezone });
        if (!requested.isValid || requested < DateTime.now().setZone(timezone)) {
            return null; // time already past — same contract as slot.service
        }

        // All booking-module read paths INNER JOIN catalog_orders on
        // slot_bookings.order_id — a booking without an order is invisible.
        // Reuse the lead order on re-booking so one customer = one order.
        if (!data.order_id) {
            data.order_id = await repo.insertLeadOrder({
                tenantId: config.tenant_id,
                serviceId: config.service_id,
                variantId: config.variant_id,
                clientName: data.contact_name,
                clientMobile: ctx.waId,
                scheduledDate: data.slot_date,
                scheduledStart: data.slot_start,
                meta: {
                    source: 'whatsapp_booking_bot',
                    wa_id: ctx.waId,
                    meeting_mode: data.mode || null,
                    ad_source: data.source || null
                }
            });
        } else {
            await repo.updateLeadOrderSchedule(
                config.tenant_id, data.order_id, data.slot_date, data.slot_start
            ).catch(() => {});
        }

        const result = await slotRepo.callCreateSlotBooking(
            config.tenant_id,
            data.order_id,
            config.service_id,
            config.variant_id,
            data.slot_date,
            data.slot_start.length === 5 ? `${data.slot_start}:00` : data.slot_start,
            null                  // created_by
        );

        if (!result || result.result !== 'SUCCESS') {
            commonFunction.writeLog(LOG, 'BookingBot',
                `booking rejected tenant=${config.tenant_id} ${data.slot_date} ${data.slot_start}: ${result?.result} ${result?.message || ''}`);
            return null;
        }

        const [[raw]] = await slotRepo.findBookingById(config.tenant_id, result.booking_id);
        if (!raw) return null;

        const rawDate = raw.booking_date instanceof Date
            ? DateTime.fromJSDate(raw.booking_date).toISODate()
            : String(raw.booking_date).slice(0, 10);
        return {
            id: raw.id,
            timezone: raw.timezone || timezone,
            local_date: rawDate,
            local_start: String(raw.start_time || '').slice(0, 5),
            local_end: String(raw.end_time || '').slice(0, 5),
            duration_minutes: raw.duration_minutes
        };
    } catch (err) {
        commonFunction.writeLog(LOG, 'BookingBot',
            `createBooking failed tenant=${config.tenant_id} ${data.slot_date} ${data.slot_start}: ${err.message}`);
        return null;
    }
}

async function cancelExistingBooking(ctx, config, data) {
    if (!data.booking_id) return;
    try {
        await slotService.cancelBooking({ tenantId: config.tenant_id, bookingId: data.booking_id });
    } catch (err) {
        commonFunction.writeLog(LOG, 'BookingBot',
            `cancelBooking failed booking=${data.booking_id}: ${err.message}`);
    }
    delete data.booking_id;
    delete data.reminder_24h;
    delete data.reminder_1h;
    delete data.post_meeting;
    delete data.confirmed;
}

// ── State machine ────────────────────────────────────────────────────────────

async function handle(ctx, params, config) {
    const session = await loadSession(ctx);
    if (!session) return;

    let { state, data } = session;
    if (ctx.contactName) data.contact_name = ctx.contactName;

    // Capture CTWA ad source once (Meta sends `referral` on click-to-WhatsApp).
    if (params.referral && !data.source) {
        data.source = {
            source_type: params.referral.source_type || null,
            source_id: params.referral.source_id || null,
            headline: params.referral.headline || null
        };
    }

    const buttonId = params.buttonId || '';
    const text = (params.messageBody || '').trim();

    // ── Global actions (work from any state) ─────────────────────────────
    if (buttonId === 'bb:book') {
        state = await sendTimeChoices(ctx, config, data, 0);
        return persist(ctx, state, data);
    }
    if (buttonId === 'bb:custom') {
        if (!ai.aiAvailable(config)) {
            state = await sendSlots(ctx, config, data, 0);
        } else {
            await sendCustomTimePrompt(ctx);
            state = 'ASK_CUSTOM_TIME';
        }
        return persist(ctx, state, data);
    }
    if (buttonId === 'bb:ask') {
        await sendAskQuestionPrompt(ctx, config, data);
        return persist(ctx, 'ASK_QUESTION', data);
    }
    if (buttonId === 'bb:resched') {
        await cancelExistingBooking(ctx, config, data);
        state = await sendTimeChoices(ctx, config, data, 0);
        return persist(ctx, state, data);
    }
    if (buttonId.startsWith('bb:slot:')) {
        // Also works when tapped from an older slot list (any state).
        const [date, start, resourceId] = buttonId.slice('bb:slot:'.length).split('|');
        data.slot_date = date;
        data.slot_start = start;
        if (resourceId) data.slot_resource_id = resourceId;
        await sendModePicker(ctx, config, data);
        return persist(ctx, 'ASK_MODE', data);
    }
    if (buttonId.startsWith('bb:days:')) {
        const offset = Number(buttonId.slice('bb:days:'.length)) || 0;
        state = await sendSlots(ctx, config, data, offset);
        return persist(ctx, state, data);
    }
    if (buttonId.startsWith('bb:confirm:')) {
        data.confirmed = true;
        const body = '👍 Confirmed — see you then!';
        await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
        return persist(ctx, state, data);
    }
    if (buttonId === 'bb:post:start') {
        const body = `Great! ${advisorName(config, data)} will guide you through the next steps right here.`;
        await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
        return persist(ctx, 'DONE', data);
    }
    if (buttonId === 'bb:post:later') {
        const body = 'No problem — we will check in with you soon. 😊';
        await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
        return persist(ctx, 'DONE', data);
    }
    if (buttonId === 'bb:post:question') {
        await sendAskQuestionPrompt(ctx, config, data);
        return persist(ctx, 'ASK_QUESTION', data);
    }

    // ── State-specific handling ──────────────────────────────────────────
    switch (state) {

        case 'NEW':
        case 'DONE': {
            // Any inbound (e.g. "hii", CTWA pre-filled text) starts the flow.
            if (data.booking_id) {
                const firstName = (data.contact_name || 'there').split(' ')[0];
                const body = `Welcome back, ${firstName}! Book another session with ${advisorName(config, data)}?`;
                await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
                state = await sendTimeChoices(ctx, config, data, 0);
            } else {
                await sendWelcome(ctx, config, data);
                state = 'WELCOME';
            }
            break;
        }

        case 'ASK_QUESTION': {
            if (text) {
                data.question = text;
                let answered = false;
                if (ai.aiAvailable(config) && (data.ai_count || 0) < MAX_QA_PER_SESSION) {
                    data.ai_count = (data.ai_count || 0) + 1;
                    const answer = await ai.answerQuestion(ctx, config, text);
                    if (answer) {
                        await sendBotMessage(ctx, msg.text(ctx.waId, answer), 'text', answer);
                        answered = true;
                    }
                }
                if (answered) {
                    const cta = 'Want me to book your session?';
                    await sendBotMessage(ctx, msg.buttons(ctx.waId, cta, [
                        { id: 'bb:book', title: '📅 Book Session' }
                    ]), 'interactive', cta);
                    // stay in ASK_QUESTION so follow-up questions work
                } else {
                    const body = 'Thanks! Noted — our advisor will reply here shortly. 🙏';
                    await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
                    const again = 'Meanwhile, want to lock a session?';
                    await sendBotMessage(ctx, msg.buttons(ctx.waId, again, [
                        { id: 'bb:book', title: '📅 Book Session' }
                    ]), 'interactive', again);
                    state = 'WELCOME';
                }
            } else {
                await sendAskQuestionPrompt(ctx, config, data);
            }
            break;
        }

        case 'ASK_CUSTOM_TIME': {
            state = await handleCustomTimeInput(ctx, config, data, text);
            break;
        }

        case 'SHOW_SLOTS': {
            // Free text here = the user typed a time instead of tapping —
            // route through the custom-time parser when AI is on.
            if (text && ai.aiAvailable(config)) {
                state = await handleCustomTimeInput(ctx, config, data, text);
            } else {
                state = await sendTimeChoices(ctx, config, data, 0);
            }
            break;
        }

        case 'ASK_MODE': {
            if (buttonId.startsWith('bb:mode:')) {
                const mode = buttonId.slice('bb:mode:'.length);
                const allowed = Array.isArray(config.meeting_modes) && config.meeting_modes.length
                    ? config.meeting_modes : DEFAULT_MODES;
                if (MODES[mode] && allowed.includes(mode)) {
                    data.mode = mode;
                    const prevBookingId = data.booking_id;
                    const booking = await attemptBooking(ctx, config, data);
                    if (booking) {
                        data.booking_id = booking.id;
                        // Re-booking: release the old slot so it doesn't double-book.
                        if (prevBookingId && prevBookingId !== booking.id) {
                            try {
                                await slotService.cancelBooking({
                                    tenantId: config.tenant_id, bookingId: prevBookingId
                                });
                            } catch (err) {
                                commonFunction.writeLog(LOG, 'BookingBot',
                                    `old booking cancel failed id=${prevBookingId}: ${err.message}`);
                            }
                        }
                        await sendConfirmation(ctx, config, data, booking);
                        state = 'CONFIRMED';
                    } else {
                        const sorry = 'That time was just taken — here are other options:';
                        await sendBotMessage(ctx, msg.text(ctx.waId, sorry), 'text', sorry);
                        state = await sendTimeChoices(ctx, config, data, 0);
                    }
                } else {
                    await sendModePicker(ctx, config, data);
                }
            } else {
                await sendModePicker(ctx, config, data);
            }
            break;
        }

        case 'CONFIRMED':
        case 'WELCOME':
        default: {
            // Free text with AI on → classify: booking intent jumps into the
            // slot picker, questions get a grounded answer, everything else
            // falls through to the normal resend.
            if (text && ai.aiAvailable(config) && state !== 'CONFIRMED') {
                const intent = await ai.detectIntent(ctx, config, text);
                if (intent === 'BOOK') {
                    state = await sendTimeChoices(ctx, config, data, 0);
                    break;
                }
                if (intent === 'QUESTION' && (data.ai_count || 0) < MAX_QA_PER_SESSION) {
                    data.ai_count = (data.ai_count || 0) + 1;
                    const answer = await ai.answerQuestion(ctx, config, text);
                    if (answer) {
                        await sendBotMessage(ctx, msg.text(ctx.waId, answer), 'text', answer);
                        const cta = 'Want me to book your session?';
                        await sendBotMessage(ctx, msg.buttons(ctx.waId, cta, [
                            { id: 'bb:book', title: '📅 Book Session' }
                        ]), 'interactive', cta);
                        state = 'ASK_QUESTION';
                        break;
                    }
                }
            }
            // Unmatched input in an awaiting state → resend that state's prompt.
            if (state === 'CONFIRMED') {
                const changeBody = 'Your session is booked. Need a different time?';
                await sendBotMessage(ctx, msg.buttons(ctx.waId, changeBody, [
                    { id: 'bb:resched', title: '🔁 Reschedule' },
                    { id: 'bb:ask', title: '❓ Ask a Question' }
                ]), 'interactive', changeBody);
            } else {
                await sendWelcome(ctx, config, data);
                state = 'WELCOME'; // recover orphaned/unknown states
            }
            break;
        }
    }

    await persist(ctx, state, data);
}

// ── Entry point (called from whatsappWebhook) ────────────────────────────────

async function tryHandle(params) {
    const config = await repo.getConfig(params.phoneNumberId);
    if (!config) return false; // not a booking-bot number → legacy path

    const ctx = {
        phoneNumberId: params.phoneNumberId,
        waId: params.waId,
        apiUrl: params.apiUrl,
        apiToken: params.apiToken,
        userId: params.userId,
        contactName: params.contactName
    };

    try {
        await handle(ctx, params, config);
    } catch (err) {
        commonFunction.writeLog(LOG, 'BookingBot',
            `handle ERROR waId=${params.waId}: ${err.stack || err.message}`);
        try {
            const body = 'Sorry, something went wrong on our side — our team will reach out shortly.';
            await sendBotMessage(ctx, msg.text(ctx.waId, body), 'text', body);
        } catch (_) { /* best-effort apology only */ }
    }
    return true; // booking-bot number: always claim the message
}

module.exports = { tryHandle, sendBotMessage };
