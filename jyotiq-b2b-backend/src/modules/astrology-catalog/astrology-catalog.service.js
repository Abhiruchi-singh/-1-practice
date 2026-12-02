const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const repo = require('./astrology-catalog.repository');
const authRepository = require('../auth/auth.repository');
const razorpayService = require('../../integrations/payments/razorpay.service');
const subscriptionRepository = require('../subscription/subscription.repository');
const prmotoService = require('../../integrations/products/prmoto.service');
const env = require('../../config/env');

// --- SERVICES ---
const createService = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const created = await repo.createService({
            tenantId: payload.tenantId,
            serviceName: payload.serviceName,
            description: payload.description || null,
            icon: payload.icon || null,
            createdBy: currentUser.userId
        }, connection);

        await authRepository.insertAuditLog({
            userId: currentUser.userId,
            eventName: 'astro_service.created',
            entityType: 'ASTRO_SERVICE',
            entityId: String(created.id),
            payloadJson: { serviceName: created.service_name },
            ipAddress: meta.ipAddress
        }, connection);

        return created;
    });
};

const listServices = async (tenantId, query) => {
    return repo.listServices(tenantId, query.status || null);
};

const getServiceById = async (id) => {
    const service = await repo.getServiceById(id);
    if (!service) throw new AppError('Service not found.', 404, '04');
    return service;
};

const updateService = async (payload, currentUser, meta) => {
    const existing = await repo.getServiceById(payload.id);
    if (!existing) throw new AppError('Service not found.', 404, '04');

    return withTransaction(async (connection) => {
        const updated = await repo.updateService({
            id: payload.id,
            serviceName: payload.serviceName,
            description: payload.description || null,
            icon: payload.icon || null,
            status: payload.status || existing.status
        }, connection);

        await authRepository.insertAuditLog({
            userId: currentUser.userId,
            eventName: 'astro_service.updated',
            entityType: 'ASTRO_SERVICE',
            entityId: String(payload.id),
            payloadJson: { serviceName: payload.serviceName },
            ipAddress: meta.ipAddress
        }, connection);

        return updated;
    });
};

const deleteService = async (id, currentUser, meta) => {
    const existing = await repo.getServiceById(id);
    if (!existing) throw new AppError('Service not found.', 404, '04');

    return withTransaction(async (connection) => {
        await repo.deleteService(id, connection);

        await authRepository.insertAuditLog({
            userId: currentUser.userId,
            eventName: 'astro_service.deleted',
            entityType: 'ASTRO_SERVICE',
            entityId: String(id),
            payloadJson: {},
            ipAddress: meta.ipAddress
        }, connection);

        return { id };
    });
};

// --- DURATIONS ---
const createDuration = async (payload, currentUser) => {
    return withTransaction(async (connection) => {
        return repo.createDuration({
            serviceId: payload.serviceId,
            durationMinutes: payload.durationMinutes
        }, connection);
    });
};

const listDurations = async (serviceId) => {
    return repo.listDurations(serviceId);
};

const deleteDuration = async (id, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const result = await repo.deleteDuration(id, connection);
        if (!result || Number(result.affected_rows) === 0) {
            throw new AppError('Duration not found.', 404, '04');
        }
        return { id };
    });
};

// --- ASTROLOGERS PER SERVICE ---
const addServiceAstrologer = async (payload, currentUser) => {
    return withTransaction(async (connection) => {
        return repo.addServiceAstrologer({
            serviceId: payload.serviceId,
            astrologerUserId: payload.astrologerUserId
        }, connection);
    });
};

const listServiceAstrologers = async (serviceId) => {
    return repo.listServiceAstrologers(serviceId);
};

const removeServiceAstrologer = async (payload, currentUser) => {
    return withTransaction(async (connection) => {
        const result = await repo.removeServiceAstrologer({
            serviceId: payload.serviceId,
            astrologerUserId: payload.astrologerUserId
        }, connection);
        if (!result || Number(result.affected_rows) === 0) {
            throw new AppError('Astrologer not assigned to this service.', 404, '04');
        }
        return { serviceId: payload.serviceId, astrologerUserId: payload.astrologerUserId };
    });
};

// --- PRICING ---
const upsertPricing = async (payload, currentUser) => {
    return withTransaction(async (connection) => {
        return repo.upsertPricing({
            serviceId: payload.serviceId,
            durationId: payload.durationId,
            astrologerUserId: payload.astrologerUserId || null,
            price: payload.price,
            currencyCode: payload.currencyCode || 'INR'
        }, connection);
    });
};

const listPricing = async (serviceId, query) => {
    return repo.listPricing(serviceId, query.astrologerUserId || null);
};

// --- SLOTS ---
const createSlot = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        return repo.createSlot({
            tenantId: payload.tenantId,
            astrologerUserId: payload.astrologerUserId || null,
            dayOfWeek: payload.dayOfWeek,
            startTime: payload.startTime,
            endTime: payload.endTime,
            createdBy: currentUser.userId
        }, connection);
    });
};

const listSlots = async (tenantId, query) => {
    return repo.listSlots(
        tenantId,
        query.astrologerUserId || null,
        query.dayOfWeek !== undefined ? Number(query.dayOfWeek) : undefined
    );
};

const getAvailableSlots = async (tenantId, query) => {
    if (!query.bookingDate) throw new AppError('bookingDate is required.', 400, '01');
    return repo.getAvailableSlots(tenantId, query.astrologerUserId || null, query.bookingDate);
};

const deleteSlot = async (id, currentUser) => {
    return withTransaction(async (connection) => {
        const result = await repo.deleteSlot(id, connection);
        if (!result || Number(result.affected_rows) === 0) {
            throw new AppError('Slot not found.', 404, '04');
        }
        return { id };
    });
};

// --- BOOKINGS ---
const createBooking = async (payload, currentUser, meta) => {
    // ── 1. Validate pricing record exists ──
    const pricing = await repo.getPricingById(payload.pricingId);
    if (!pricing) throw new AppError('Pricing record not found.', 404, '04');

    const amountInPaise = Math.round(Number(pricing.price) * 100);
    const receipt = `booking_${payload.tenantId}_${payload.serviceId}_${Date.now()}`;

    // ── 2. Create Razorpay order ──
    const order = await razorpayService.createOrder({
        amount: amountInPaise,
        currency: pricing.currency_code || 'INR',
        receipt,
        notes: {
            tenantId: String(payload.tenantId),
            serviceId: String(payload.serviceId),
            durationId: String(payload.durationId),
            pricingId: String(payload.pricingId),
            astrologerUserId: payload.astrologerUserId ? String(payload.astrologerUserId) : '',
            bookingDate: payload.bookingDate,
            startTime: payload.startTime,
            endTime: payload.endTime,
            clientName: payload.clientName,
            clientMobile: payload.clientMobile,
            appName: 'Jyotiq B2B'
        }
    });

    // ── 3. Save pending payment (no booking row yet — created on webhook) ──
    await subscriptionRepository.insertPendingPayment(
        {
            tenantId: payload.tenantId,
            razorpayOrderId: order.id,
            sourceType: 'ASTRO_BOOKING',
            status: 'PENDING',
            metadata: {
                tenantId: payload.tenantId,
                serviceId: payload.serviceId,
                durationId: payload.durationId,
                pricingId: payload.pricingId,
                astrologerUserId: payload.astrologerUserId || null,
                clientUserId: payload.clientUserId || null,
                clientName: payload.clientName,
                clientMobile: payload.clientMobile,
                clientEmail: payload.clientEmail || null,
                bookingDate: payload.bookingDate,
                startTime: payload.startTime,
                endTime: payload.endTime,
                amountPaid: pricing.price,
                currencyCode: pricing.currency_code || 'INR',
                notes: payload.notes || null,
                createdBy: currentUser ? currentUser.userId : null
            }
        },
        meta
    );

    // ── 4. Audit log ──
    await authRepository.insertAuditLog({
        tenantId: payload.tenantId,
        userId: currentUser ? currentUser.userId : null,
        eventName: 'astro_booking.payment_pending',
        entityType: 'PENDING_PAYMENT',
        entityId: order.id,
        payloadJson: {
            razorpayOrderId: order.id,
            amount: order.amount,
            currency: order.currency,
            receipt,
            serviceId: payload.serviceId,
            bookingDate: payload.bookingDate
        },
        ipAddress: meta.ipAddress
    });

    // ── 5. Build payment URL ──
    const paymentUrl = `${env.razorpayIntegratedCheckoutUrl}?`
        + `name=${encodeURIComponent(payload.clientName)}`
        + `&email=${encodeURIComponent(payload.clientEmail || '')}`
        + `&mobile=${encodeURIComponent(payload.clientMobile)}`
        + `&orderid=${encodeURIComponent(order.id)}`
        + `&amount=${encodeURIComponent(pricing.price)}`
        + `&currency=${encodeURIComponent(pricing.currency_code || 'INR')}`
        + `&callback=${encodeURIComponent('https://astroraag.com/api/jyotiq-b2b-payment-response-uat.php')}`;

    return {
        tenantId: payload.tenantId,
        serviceId: payload.serviceId,
        bookingDate: payload.bookingDate,
        startTime: payload.startTime,
        endTime: payload.endTime,
        amount: order.amount,
        currency: order.currency,
        razorpayOrderId: order.id,
        razorpayKey: process.env.RAZORPAY_KEY_ID,
        receipt: order.receipt,
        paymentUrl
    };
};

const createBookingsave = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const booking = await repo.createBooking({
            tenantId: payload.tenantId,
            serviceId: payload.serviceId,
            durationId: payload.durationId,
            pricingId: payload.pricingId,
            astrologerUserId: payload.astrologerUserId || null,
            clientUserId: payload.clientUserId || null,
            clientName: payload.clientName,
            clientMobile: payload.clientMobile,
            clientEmail: payload.clientEmail || null,
            bookingDate: payload.bookingDate,
            startTime: payload.startTime,
            endTime: payload.endTime,
            amountPaid: payload.amountPaid || 0,
            currencyCode: payload.currencyCode || 'INR',
            notes: payload.notes || null,
            createdBy: currentUser ? currentUser.userId : null
        }, connection);

        await authRepository.insertAuditLog({
            userId: currentUser ? currentUser.userId : null,
            eventName: 'astro_booking.created',
            entityType: 'ASTRO_BOOKING',
            entityId: String(booking.id),
            payloadJson: {
                serviceId: booking.service_id,
                bookingDate: booking.booking_date
            },
            ipAddress: meta.ipAddress
        }, connection);

        return booking;
    });
};

const confirmBookingPayment = async (razorpayOrderId, razorpayPaymentId, metadata) => {
    return withTransaction(async (connection) => {

        const booking = await repo.createBooking({
            tenantId: metadata.tenantId,
            serviceId: metadata.serviceId,
            durationId: metadata.durationId,
            pricingId: metadata.pricingId,
            astrologerUserId: metadata.astrologerUserId || null,
            clientUserId: metadata.clientUserId || null,
            clientName: metadata.clientName,
            clientMobile: metadata.clientMobile,
            clientEmail: metadata.clientEmail || null,
            bookingDate: metadata.bookingDate,
            startTime: metadata.startTime,
            endTime: metadata.endTime,
            amountPaid: metadata.amountPaid,
            currencyCode: metadata.currencyCode || 'INR',
            notes: metadata.notes || null,
            razorpayOrderId,
            razorpayPaymentId,
            bookingStatus: 'CONFIRMED',
            createdBy: metadata.createdBy || null
        }, connection);

        console.log(booking);


        if (booking && booking.prmoto_id) {

            const orderRef = booking.booking_reference || booking.id || 'N/A';

            const message =
                `🧾 *Booking Confirmed!*

Hi ${metadata.clientName || 'Customer'}, your booking has been received successfully.

📋 *Order Ref:* ${orderRef}
🛒 *Service:* ${metadata.serviceName || 'Appointment'}
📅 *Date:* ${metadata.bookingDate}
🕐 *Time:* ${metadata.startTime} - ${metadata.endTime}
💰 *Amount:* ₹${Number(metadata.amountPaid).toFixed(2)}

✅ Payment received successfully.

Thank you for booking with us.`;


            console.log(message);


            await prmotoService.sendMessage(
                "",
                booking.prmoto_id,
                "N",
                metadata.clientMobile,
                message
            );
        }



        await authRepository.insertAuditLog({
            tenantId: metadata.tenantId,
            userId: metadata.createdBy || null,
            eventName: 'astro_booking.payment_captured',
            entityType: 'ASTRO_BOOKING',
            entityId: String(booking.id),
            payloadJson: { razorpayOrderId, razorpayPaymentId, bookingDate: metadata.bookingDate },
            ipAddress: 'webhook'
        }, connection);

        return booking;
    });
};

const listBookings = async (filters) => {
    return repo.listBookings(filters);
};

const updateBookingStatus = async (id, status, currentUser, meta) => {
    const VALID = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'];
    if (!VALID.includes(status)) throw new AppError('Invalid booking status.', 400, '01');

    return withTransaction(async (connection) => {
        const updated = await repo.updateBookingStatus(id, status, connection);

        await authRepository.insertAuditLog({
            userId: currentUser.userId,
            eventName: 'astro_booking.status_updated',
            entityType: 'ASTRO_BOOKING',
            entityId: String(id),
            payloadJson: { bookingStatus: status },
            ipAddress: meta.ipAddress
        }, connection);

        return updated;
    });
};

// --- CATALOG UI ---
const getCatalog = async (tenantId, query) => {
    const rows = await repo.getCatalog(tenantId, query.astrologerUserId || null);

    const serviceMap = new Map();

    for (const row of rows) {
        if (!serviceMap.has(row.service_id)) {
            serviceMap.set(row.service_id, {
                id: row.service_id,
                serviceName: row.service_name,
                description: row.description,
                icon: row.icon,
                durations: []
            });
        }

        serviceMap.get(row.service_id).durations.push({
            durationId: row.duration_id,
            durationMinutes: row.duration_minutes,
            pricingId: row.pricing_id,
            price: row.price,
            currencyCode: row.currency_code,
            astrologerUserId: row.astrologer_user_id || null,
            astrologerName: row.astrologer_name || null
        });
    }

    return Array.from(serviceMap.values());
};

module.exports = {
    createService, listServices, getServiceById, updateService, deleteService,
    createDuration, listDurations, deleteDuration,
    addServiceAstrologer, listServiceAstrologers, removeServiceAstrologer,
    upsertPricing, listPricing,
    createSlot, listSlots, getAvailableSlots, deleteSlot,
    createBooking, listBookings, updateBookingStatus,
    getCatalog, confirmBookingPayment
};