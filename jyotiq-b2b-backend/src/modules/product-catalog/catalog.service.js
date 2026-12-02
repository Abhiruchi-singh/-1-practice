// catalog.service.js
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const repo = require('./catalog.repository');
const authRepository = require('../auth/auth.repository');
const razorpayService = require('../../integrations/payments/razorpay.service');
const mercadoPagoService = require('../../integrations/payments/mercado-pago.service');
const prmotoService = require('../../integrations/products/prmoto.service');
const webhookDispatcher = require('../../common/utils/webhook-dispatcher');
const subscriptionRepository = require('../subscription/subscription.repository');
const influencerRepo = require('../influencer/influencer.repository');
const influencerService = require('../influencer/influencer.service');
const slotService = require('../slot-management/slot.service');
const env = require('../../config/env');

// ── Services ──────────────────────────────────────────────────────────────
const createService = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const service = await repo.createService({ ...payload, createdBy: currentUser.userId }, connection);
        await authRepository.insertAuditLog({
            tenantId: payload.tenantId, userId: currentUser.userId,
            eventName: 'catalog.service.created', entityType: 'CATALOG_SERVICE',
            entityId: String(service.id), payloadJson: { name: service.name },
            ipAddress: meta.ipAddress
        }, connection);
        return service;
    });
};

const listServices = async (tenantId, query) =>
    repo.listServices(tenantId, query.parentId ?? null, query.catalogType || null, query.status || 'ACTIVE');

const updateService = async (id, payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const updated = await repo.updateService({ id, ...payload }, connection);
        if (!updated) throw new AppError('Service not found.', 404, '04');
        await authRepository.insertAuditLog({
            tenantId: payload.tenantId, userId: currentUser.userId,
            eventName: 'catalog.service.updated', entityType: 'CATALOG_SERVICE',
            entityId: String(id), payloadJson: { name: payload.name },
            ipAddress: meta.ipAddress
        }, connection);
        return updated;
    });
};

const deleteService = async (id, currentUser, meta) => {
    return withTransaction(async (connection) => {
        await repo.deleteService(id, connection);
        await authRepository.insertAuditLog({
            userId: currentUser.userId, eventName: 'catalog.service.deleted',
            entityType: 'CATALOG_SERVICE', entityId: String(id),
            payloadJson: {}, ipAddress: meta.ipAddress
        }, connection);
        return { id };
    });
};

// ── Providers ─────────────────────────────────────────────────────────────
const createProvider = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const provider = await repo.createProvider({ ...payload, createdBy: currentUser.userId }, connection);
        await authRepository.insertAuditLog({
            tenantId: payload.tenantId, userId: currentUser.userId,
            eventName: 'catalog.provider.created', entityType: 'CATALOG_PROVIDER',
            entityId: String(provider.id), payloadJson: { name: provider.name },
            ipAddress: meta.ipAddress
        }, connection);
        return provider;
    });
};

const listProviders = async (tenantId, query) =>
    repo.listProviders(tenantId, query.status || 'ACTIVE');

const updateProvider = async (id, payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const updated = await repo.updateProvider({ id, ...payload }, connection);
        if (!updated) throw new AppError('Provider not found.', 404, '04');
        return updated;
    });
};

const assignProvider = async (serviceId, providerId, sortOrder, currentUser, meta) =>
    repo.addProviderToService(serviceId, providerId, sortOrder);

const unassignProvider = async (serviceId, providerId, currentUser, meta) =>
    repo.removeProviderFromService(serviceId, providerId);

// ── Variants ──────────────────────────────────────────────────────────────
const createVariant = async (payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const variant = await repo.createVariant({ ...payload, createdBy: currentUser.userId }, connection);
        return variant;
    });
};

const listVariants = async (serviceId, query) =>
    repo.listVariants(serviceId, query.providerId ?? null, query.status || 'ACTIVE');

const updateVariant = async (id, payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const updated = await repo.updateVariant({ id, ...payload }, connection);
        if (!updated) throw new AppError('Variant not found.', 404, '04');
        return updated;
    });
};

// ── Offers ────────────────────────────────────────────────────────────────
const createOffer = async (payload, currentUser, meta) => {
    console.log(payload);

    return withTransaction(async (connection) => {
        const offer = await repo.createOffer({ ...payload, createdBy: currentUser.userId }, connection);
        return offer;
    });
};

const listOffers = async (tenantId, query) =>
    repo.listOffers(tenantId, query.serviceId || null, query.status || 'ACTIVE');

const listAllOffers = async (tenantId, query) =>
    repo.listAllOffers(tenantId, query.serviceId || null, query.status || 'ACTIVE');

const updateOfferStatus = async (tenantId, offerId, body, updatedBy) =>
    repo.updateOfferStatus(
        offerId,
        tenantId,
        body.validFrom || null,
        body.validUntil || null,
        body.status,
        updatedBy
    );


// ── Public Catalog ─────────────────────────────────────────────────────────
const getPublicCatalog = async (tenantId, query) => {
    const raw = await repo.getPublicCatalog(
        tenantId,
        query.catalogType || null,
        query.providerId || null
    );

    // ── Step 1: Build service map ──────────────────────────────────────────────
    const serviceMap = {};
    raw.services.forEach(s => {
        serviceMap[s.id] = { ...s, subservices: [], providers: [], variants: [] };
    });

    // ── Step 2: Build subservice map + attach to parent ───────────────────────
    const subserviceMap = {};
    raw.subservices.forEach(sub => {
        const node = { ...sub, providers: [], variants: [] };
        subserviceMap[sub.id] = node;
        if (serviceMap[sub.parent_id]) {
            serviceMap[sub.parent_id].subservices.push(node);
        }
    });

    // ── Step 3: Build provider nodes ──────────────────────────────────────────
    // Composite key `${service_id}_${provider_id}` so the same provider
    // under different subservices gets its OWN node object with its OWN variants[]
    const providerNodeMap = {};  // `${serviceId}_${providerId}` → providerNode
    const providerByServiceMap = {};  // serviceId  → [providerNode, ...]
    const providerBySubserviceMap = {};  // subserviceId → [providerNode, ...]

    raw.providers.forEach(p => {
        const key = `${p.service_id}_${p.id}`;
        const provNode = { ...p, variants: [] };

        providerNodeMap[key] = provNode;

        if (p.subservice_id) {
            if (!providerBySubserviceMap[p.subservice_id]) {
                providerBySubserviceMap[p.subservice_id] = [];
            }
            providerBySubserviceMap[p.subservice_id].push(provNode);
        } else {
            if (!providerByServiceMap[p.service_id]) {
                providerByServiceMap[p.service_id] = [];
            }
            providerByServiceMap[p.service_id].push(provNode);
        }
    });

    // ── Step 4: Attach variants ───────────────────────────────────────────────
    raw.variants.forEach(v => {
        if (v.provider_id) {
            // Use composite key to land on the correct provider node
            const key = `${v.service_id}_${v.provider_id}`;
            const provNode = providerNodeMap[key];
            if (provNode) provNode.variants.push(v);
        } else if (v.subservice_id) {
            // No provider — attach directly to subservice
            const subNode = subserviceMap[v.subservice_id];
            if (subNode) subNode.variants.push(v);
        } else if (v.service_id) {
            // No provider, no subservice — attach to top-level service
            const svcNode = serviceMap[v.service_id];
            if (svcNode) svcNode.variants.push(v);
        }
    });

    // ── Step 5: Attach provider arrays to their nodes ─────────────────────────
    Object.values(serviceMap).forEach(svc => {
        svc.providers = providerByServiceMap[svc.id] || [];
    });

    Object.values(subserviceMap).forEach(sub => {
        sub.providers = providerBySubserviceMap[sub.id] || [];
    });

    return {
        services: Object.values(serviceMap),
        offers: raw.offers,
    };
};


// New 

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * Single source of truth for payment fee + totals.
 * Fee base ALWAYS includes extra purchase:
 *   feeBase = (grossItems − discount) + tax + extraPurchase
 *   total   = feeBase + paymentMethodFee
 */
const _computeOrderPaymentTotals = ({
    grossItemsAmount = 0,
    totalDiscount = 0,
    totalTax = 0,
    extraPurchaseAmount = 0,
    paymentFeeConfig = null,
    amountPaid = null,
    advanceAmount = null,
    paymentMode = null,
    paymentOption = 'FULL'
} = {}) => {
    const normalizedExtra = round2(Math.max(Number(extraPurchaseAmount) || 0, 0));
    const feeBaseAmount = round2(
        (round2(grossItemsAmount) - round2(totalDiscount)) + round2(totalTax) + normalizedExtra
    );

    let paymentMethodFee = 0;
    if (paymentFeeConfig) {
        if (paymentFeeConfig.fee_type === 'PERCENTAGE') {
            paymentMethodFee = round2((feeBaseAmount * Number(paymentFeeConfig.fee_value || 0)) / 100);
        } else if (paymentFeeConfig.fee_type === 'FIXED') {
            paymentMethodFee = round2(Number(paymentFeeConfig.fee_value || 0));
        }
    }

    const totalAmount = round2(feeBaseAmount + paymentMethodFee);

    let payableAmount = totalAmount;
    let balanceAmount = 0;

    if (
        paymentMode === 'ADVANCE_ONLY' ||
        (paymentMode === 'ADVANCE_OR_FULL' && paymentOption === 'ADVANCE')
    ) {
        payableAmount = round2(Number(advanceAmount || 0));
        balanceAmount = round2(Math.max(totalAmount - payableAmount, 0));
    } else if (amountPaid != null) {
        const paid = round2(Number(amountPaid) || 0);
        balanceAmount = round2(Math.max(totalAmount - paid, 0));
        payableAmount = paid;
    }

    return {
        extraPurchaseAmount: normalizedExtra,
        feeBaseAmount,
        paymentMethodFee,
        totalAmount,
        payableAmount,
        balanceAmount
    };
};

const _resolvePaymentStage = (amountPaid, totalAmount) => {
    const paid = round2(Number(amountPaid) || 0);
    const total = round2(Number(totalAmount) || 0);

    if (paid <= 0) {
        return { paymentStage: 'UNPAID', paymentStatus: 'PENDING' };
    }
    if (paid < total) {
        return { paymentStage: 'ADVANCE_PAID', paymentStatus: 'PARTIAL' };
    }
    return { paymentStage: 'FULLY_PAID', paymentStatus: 'PAID' };
};

const _isOfferActive = (offer) => {
    const today = new Date().toISOString().slice(0, 10);
    if (offer.status !== 'ACTIVE') return false;
    if (offer.valid_from && offer.valid_from > today) return false;
    if (offer.valid_until && offer.valid_until < today) return false;
    if (offer.usage_limit != null && Number(offer.usage_count) >= Number(offer.usage_limit)) return false;
    return true;
};

const _isOfferApplicableToVariant = (offer, variantId) => {
    if (offer.applies_to === 'ALL_VARIANTS') return true;
    if (offer.applies_to === 'SPECIFIC_VARIANT' && Number(offer.variant_id) === Number(variantId)) return true;
    return false;
};

const _calculateOfferDiscount = ({ offer, unitPrice, quantity, clientOrderCount }) => {
    if (!offer) return 0;

    switch (offer.offer_type) {
        case 'BUY_N_GET_1_FREE': {
            const buyQty = Number(offer.buy_quantity || 0);
            const getQty = Number(offer.get_quantity || 0);
            if (buyQty <= 0 || getQty <= 0) return 0;
            const setSize = buyQty + getQty;
            const freeSets = Math.floor(Number(quantity) / setSize);
            return round2(freeSets * getQty * unitPrice);
        }

        case 'FLAT_DISCOUNT':
            return round2(Number(offer.discount_value || 0));

        case 'PERCENTAGE_DISCOUNT': {
            let discount = 0;

            if (offer.discount_type === 'PERCENTAGE') {
                discount = round2((unitPrice * Number(quantity) * Number(offer.discount_value || 0)) / 100);
            } else if (offer.discount_type === 'FIXED' || offer.discount_type === 'FLAT') {
                discount = round2(Number(offer.discount_value || 0) * Number(quantity || 1));
            }

            if (offer.max_discount_cap != null) {
                discount = Math.min(discount, Number(offer.max_discount_cap));
            }

            return round2(discount);
        }

        case 'FIRST_N_FREE':
            return Number(clientOrderCount || 0) < Number(offer.first_n_count || 0)
                ? round2(unitPrice * Number(quantity))
                : 0;

        case 'LOYALTY_FREE':
            return 0;

        default:
            return 0;
    }
};

const _pickBestItemOffer = ({ offers, variant, quantity, clientOrderCount }) => {
    const applicableOffers = offers
        .filter(_isOfferActive)
        .filter(offer => Number(offer.service_id) === Number(variant.service_id))
        .filter(offer => _isOfferApplicableToVariant(offer, variant.id));

    if (!applicableOffers.length) {
        return { offer: null, discountAmount: 0 };
    }

    let bestOffer = null;
    let bestDiscount = 0;

    for (const offer of applicableOffers) {
        const gross = round2(Number(variant.price) * Number(quantity || 1));
        if (gross < Number(offer.min_order_amount || 0)) continue;

        const discount = _calculateOfferDiscount({
            offer,
            unitPrice: Number(variant.price),
            quantity: Number(quantity || 1),
            clientOrderCount
        });

        const capped = Math.min(discount, gross);

        if (capped > bestDiscount) {
            bestDiscount = capped;
            bestOffer = offer;
        }
    }

    return {
        offer: bestOffer,
        discountAmount: round2(bestDiscount)
    };
};

const _calculateItemTax = (taxableAmount, taxPercentage) => {
    const pct = Number(taxPercentage || 0);
    return round2((Number(taxableAmount) * pct) / 100);
};

const _calculateReferralDiscount = (orderAmount, discountType, discountValue, maxDiscountCap) => {
    let discount = 0;

    if (discountType === 'PERCENTAGE') {
        discount = round2((Number(orderAmount) * Number(discountValue || 0)) / 100);
        if (maxDiscountCap != null) {
            discount = Math.min(discount, Number(maxDiscountCap));
        }
    } else if (discountType === 'FLAT' || discountType === 'FIXED') {
        discount = round2(Math.min(Number(discountValue || 0), Number(orderAmount)));
    }

    return round2(discount);
};

const _allocateOrderLevelDiscountAcrossItems = (items, totalOrderLevelDiscount) => {
    if (!items.length || totalOrderLevelDiscount <= 0) return items;

    const subtotalBeforeTax = round2(items.reduce((sum, item) => sum + item.grossAmount, 0));
    if (subtotalBeforeTax <= 0) return items;

    let allocated = 0;

    const updated = items.map((item) => {
        let share = round2((item.grossAmount / subtotalBeforeTax) * totalOrderLevelDiscount);

        if (share > item.grossAmount) {
            share = item.grossAmount;
        }

        allocated += share;

        return {
            ...item,
            discountAmount: round2(item.discountAmount + share),
            orderLevelDiscountShare: share
        };
    });

    const diff = round2(totalOrderLevelDiscount - allocated);
    if (diff !== 0 && updated.length) {
        const lastIndex = updated.length - 1;
        updated[lastIndex].discountAmount = round2(updated[lastIndex].discountAmount + diff);
        updated[lastIndex].orderLevelDiscountShare = round2((updated[lastIndex].orderLevelDiscountShare || 0) + diff);
    }

    return updated.map((item) => {
        const taxableAmount = round2(item.grossAmount - item.discountAmount);
        const taxAmount = _calculateItemTax(taxableAmount, item.taxPercentage);
        const lineTotal = round2(taxableAmount + taxAmount);

        return {
            ...item,
            taxableAmount,
            taxAmount,
            lineTotal
        };
    });
};

const calculateTaxAndDiscountSummary = async (payload, currentUser = null) => {
    const bookingMethod = String(payload.bookingMethod || 'CATALOG').toUpperCase();
    const paymentMethod = String(payload.paymentMethod || 'CASH').toUpperCase();

    if (!['CATALOG', 'MANUAL'].includes(bookingMethod)) {
        throw new AppError('Invalid bookingMethod. Allowed: CATALOG, MANUAL.', 400, '40');
    }

    if (!['CREDIT_CARD', 'DEBIT_CARD', 'CASH', 'QR', 'PAYMENT_GATEWAY'].includes(paymentMethod)) {
        throw new AppError(
            'Invalid paymentMethod. Allowed: CREDIT_CARD, DEBIT_CARD, CASH, QR, PAYMENT_GATEWAY.',
            400,
            '40'
        );
    }

    const isManualBooking = bookingMethod === 'MANUAL';

    const extraPurchaseAmount = isManualBooking
        ? round2(Number(
            payload.extraPurchaseAmount ??
            payload.extraBuyPricing ??
            0
        ))
        : 0;

    const extraPurchaseNotes = isManualBooking
        ? (payload.extraPurchaseNotes ?? payload.extraBuyNotes ?? null)
        : null;

    if (!isManualBooking && (Number(payload.extraPurchaseAmount || payload.extraBuyPricing || 0) > 0 || payload.extraPurchaseNotes || payload.extraBuyNotes)) {
        throw new AppError('Extra purchase is allowed only for MANUAL booking.', 400, '40');
    }

    if (extraPurchaseAmount < 0) {
        throw new AppError('extraPurchaseAmount cannot be negative.', 400, '40');
    }

    const rawItems = payload.items?.length
        ? payload.items
        : [{ variantId: payload.variantId, quantity: payload.quantity || 1, meta: { type: 'main' } }];

    const variantRows = await Promise.all(
        rawItems.map(item => repo.listVariantsById(item.variantId))
    );

    const variantMap = {};
    variantRows.forEach(rows => {
        const variant = rows[0];
        if (variant) variantMap[variant.id] = variant;
    });

    for (const item of rawItems) {
        if (!variantMap[item.variantId]) {
            throw new AppError(`Variant ${item.variantId} not found or inactive.`, 404, '04');
        }
    }

    const nonAddonItems = rawItems.filter(item => !Number(variantMap[item.variantId].is_addon || 0));
    if (!nonAddonItems.length) {
        throw new AppError('Order must contain at least one main package.', 400, '40');
    }

    const serviceId = Number(payload.serviceId || variantMap[rawItems[0].variantId].service_id);
    const primaryVariant = variantMap[nonAddonItems[0].variantId];

    const hasReferralCode = !isManualBooking && Boolean(payload.referralCode && String(payload.referralCode).trim());

    let referralValidation = null;
    if (hasReferralCode) {
        referralValidation = await influencerRepo.validateReferralCode(
            String(payload.referralCode).trim(),
            payload.tenantId,
            payload.clientMobile
        );

        if (!referralValidation || referralValidation.validation_status !== 'VALID') {
            throw new AppError(
                referralValidation?.message || 'Referral code is invalid.',
                400,
                '40'
            );
        }
    }

    const offers = hasReferralCode || isManualBooking
        ? []
        : await repo.listOffers(payload.tenantId, serviceId, 'ACTIVE');

    const taxCache = {};
    const getTax = async (currencyCode) => {
        if (!taxCache[currencyCode]) {
            taxCache[currencyCode] = await repo.getTaxConfigByCurrencyCode(currencyCode);
        }
        return taxCache[currencyCode];
    };

    const paymentFeeConfig = await repo.getPaymentMethodFeeConfig(payload.tenantId, paymentMethod);

    let orderItems = [];
    let appliedOfferIds = new Set();

    for (const item of rawItems) {
        const variant = variantMap[item.variantId];
        const quantity = Number(item.quantity || 1);
        const grossAmount = round2(Number(variant.price) * quantity);

        let offer = null;
        let discountAmount = 0;

        if (!hasReferralCode && !isManualBooking) {
            const offerResult = _pickBestItemOffer({
                offers,
                variant,
                quantity,
                clientOrderCount: payload.clientOrderCount || 0
            });
            offer = offerResult.offer;
            discountAmount = offerResult.discountAmount;
        }

        const taxConfig = await getTax(variant.currency_code || 'INR');
        const taxPercentage = Number(taxConfig?.tax_percentage || 0);

        const taxableAmount = round2(grossAmount - discountAmount);
        const taxAmount = _calculateItemTax(taxableAmount, taxPercentage);
        const lineTotal = round2(taxableAmount + taxAmount);

        if (offer?.id) {
            appliedOfferIds.add(Number(offer.id));
        }

        orderItems.push({
            variantId: variant.id,
            variantName: variant.name,
            quantity,
            unitPrice: Number(variant.price),
            grossAmount,
            discountAmount,
            taxPercentage,
            taxAmount,
            taxableAmount,
            lineTotal,
            currencyCode: variant.currency_code || 'INR',
            isAddon: Boolean(Number(variant.is_addon || 0)),
            paymentMode: variant.payment_mode,
            advanceAmount: Number(variant.advance_amount || 0),
            appliedOfferId: offer?.id || null,
            meta: item.meta || null
        });
    }

    let itemsDiscountTotal = round2(orderItems.reduce((sum, item) => sum + item.discountAmount, 0));
    let referralDiscount = 0;
    let offerDiscount = itemsDiscountTotal;

    if (hasReferralCode) {
        const referralBaseAmount = round2(orderItems.reduce((sum, item) => sum + item.grossAmount, 0));

        referralDiscount = _calculateReferralDiscount(
            referralBaseAmount,
            referralValidation.discount_type,
            referralValidation.discount_value,
            referralValidation.max_discount_cap
        );

        orderItems = _allocateOrderLevelDiscountAcrossItems(orderItems, referralDiscount);

        itemsDiscountTotal = round2(orderItems.reduce((sum, item) => sum + item.discountAmount, 0));
        offerDiscount = 0;
        appliedOfferIds = new Set();
    }

    const grossItemsAmount = round2(orderItems.reduce((sum, item) => sum + item.grossAmount, 0));
    const totalDiscount = round2(orderItems.reduce((sum, item) => sum + item.discountAmount, 0));
    const totalTax = round2(orderItems.reduce((sum, item) => sum + item.taxAmount, 0));

    const {
        feeBaseAmount,
        paymentMethodFee,
        totalAmount,
        payableAmount,
        balanceAmount
    } = _computeOrderPaymentTotals({
        grossItemsAmount,
        totalDiscount,
        totalTax,
        extraPurchaseAmount,
        paymentFeeConfig,
        advanceAmount: primaryVariant.advance_amount,
        paymentMode: primaryVariant.payment_mode,
        paymentOption: payload.paymentOption || 'FULL'
    });

    const itemsJson = orderItems.map(i => ({
        variantId: i.variantId,
        variantName: i.variantName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        grossAmount: i.grossAmount,
        discountAmount: i.discountAmount,
        taxableAmount: i.taxableAmount,
        taxPercentage: i.taxPercentage,
        taxAmount: i.taxAmount,
        lineTotal: i.lineTotal,
        currencyCode: i.currencyCode,
        isAddon: i.isAddon,
        appliedOfferId: i.appliedOfferId,
        meta: i.meta
    }));

    return {
        tenantId: payload.tenantId,
        bookingMethod,
        paymentMethod,
        serviceId,
        primaryVariantId: primaryVariant.id,
        currencyCode: primaryVariant.currency_code || 'INR',
        paymentMode: primaryVariant.payment_mode,
        paymentOption: payload.paymentOption || 'FULL',

        bookingAmount: payableAmount,
        amountPaid: payableAmount,
        balanceAmount,

        grossItemsAmount,
        totalDiscount,
        offerDiscount,
        referralDiscount,
        totalTax,

        extraPurchaseAmount,
        extraPurchaseNotes,

        paymentMethodFee,
        totalAmount,
        itemsDiscountTotal,
        appliedOfferIds: [...appliedOfferIds],

        paymentFeeConfig: paymentFeeConfig
            ? {
                paymentMethod: paymentFeeConfig.payment_method,
                feeType: paymentFeeConfig.fee_type,
                feeValue: Number(paymentFeeConfig.fee_value || 0)
            }
            : null,

        items: itemsJson,

        appliedReferralCode: hasReferralCode ? {
            code: String(payload.referralCode).trim().toUpperCase(),
            referralCodeId: referralValidation.referral_code_id,
            discountType: referralValidation.discount_type,
            discountValue: referralValidation.discount_value,
            discountAmount: referralDiscount,
            influencerId: referralValidation.influencer_id,
            influencerName: referralValidation.influencer_name
        } : null,

        summaryMeta: {
            calculatedForUserId: currentUser?.userId || null,
            discountMode: hasReferralCode ? 'REFERRAL' : (isManualBooking ? 'NONE' : 'OFFER'),
            feeBaseAmount
        }
    };
};

const createOrder = async (payload, currentUser, meta) => {
    const bookingMethod = String(payload.bookingMethod || 'CATALOG').toUpperCase();
    const paymentMethod = String(payload.paymentMethod || 'CASH').toUpperCase();

    if (!['CATALOG', 'MANUAL'].includes(bookingMethod)) {
        throw new AppError('Invalid bookingMethod. Allowed: CATALOG, MANUAL.', 400, '40');
    }

    if (!['CREDIT_CARD', 'DEBIT_CARD', 'CASH', 'QR', 'PAYMENT_GATEWAY'].includes(paymentMethod)) {
        throw new AppError(
            'Invalid paymentMethod. Allowed: CREDIT_CARD, DEBIT_CARD, CASH, QR, PAYMENT_GATEWAY.',
            400,
            '40'
        );
    }

    const isManualBooking = bookingMethod === 'MANUAL';

    const hasExtraPurchase = Boolean(payload.hasExtraPurchase || payload.extraBuyAmount || payload.extraBuyNotes);
    const extraPurchaseAmount = round2(Number(payload.extraBuyPricing || 0));
    const extraPurchaseNotes = payload.extraBuyNotes ? String(payload.extraBuyNotes).trim() : null;

    if (!isManualBooking && hasExtraPurchase) {
        throw new AppError('Extra purchase is allowed only for MANUAL booking.', 400, '40');
    }

    if (isManualBooking && extraPurchaseAmount < 0) {
        throw new AppError('extraBuyPricing cannot be negative.', 400, '40');
    }

    if (!isManualBooking) {
        payload.extraBuyPricing = 0;
        payload.extraBuyNotes = null;
    }

    const rawItems = payload.items?.length
        ? payload.items
        : [{ variantId: payload.variantId, quantity: payload.quantity || 1, meta: { type: 'main' } }];

    const variantRows = await Promise.all(
        rawItems.map(item => repo.listVariantsById(item.variantId))
    );

    const variantMap = {};
    variantRows.forEach(rows => {
        const variant = rows[0];
        if (variant) variantMap[variant.id] = variant;
    });

    for (const item of rawItems) {
        if (!variantMap[item.variantId]) {
            throw new AppError(`Variant ${item.variantId} not found or inactive.`, 404, '04');
        }
    }

    const nonAddonItems = rawItems.filter(item => !Number(variantMap[item.variantId].is_addon || 0));
    if (!nonAddonItems.length) {
        throw new AppError('Order must contain at least one main package.', 400, '40');
    }

    const serviceId = Number(payload.serviceId || variantMap[rawItems[0].variantId].service_id);
    const primaryVariant = variantMap[nonAddonItems[0].variantId];
    const hasReferralCode = !isManualBooking && Boolean(payload.referralCode && String(payload.referralCode).trim());

    let referralValidation = null;
    if (hasReferralCode) {
        referralValidation = await influencerRepo.validateReferralCode(
            String(payload.referralCode).trim(),
            payload.tenantId,
            payload.clientMobile
        );

        if (!referralValidation || referralValidation.validation_status !== 'VALID') {
            throw new AppError(
                referralValidation?.message || 'Referral code is invalid.',
                400,
                '40'
            );
        }
    }

    const offers = hasReferralCode || isManualBooking
        ? []
        : await repo.listOffers(payload.tenantId, serviceId, 'ACTIVE');

    const taxCache = {};
    const getTax = async (currencyCode) => {
        if (!taxCache[currencyCode]) {
            taxCache[currencyCode] = await repo.getTaxConfigByCurrencyCode(currencyCode);
        }
        return taxCache[currencyCode];
    };

    const paymentFeeConfig = await repo.getPaymentMethodFeeConfig(payload.tenantId, paymentMethod);

    let orderItems = [];
    let appliedOfferIds = new Set();

    for (const item of rawItems) {
        const variant = variantMap[item.variantId];
        const quantity = Number(item.quantity || 1);
        const grossAmount = round2(Number(variant.price) * quantity);

        let offer = null;
        let discountAmount = 0;

        if (!hasReferralCode && !isManualBooking) {
            const offerResult = _pickBestItemOffer({
                offers,
                variant,
                quantity,
                clientOrderCount: payload.clientOrderCount || 0
            });
            offer = offerResult.offer;
            discountAmount = offerResult.discountAmount;
        }

        const taxConfig = await getTax(variant.currency_code || 'INR');
        const taxPercentage = Number(taxConfig?.tax_percentage || 0);

        const taxableAmount = round2(grossAmount - discountAmount);
        const taxAmount = _calculateItemTax(taxableAmount, taxPercentage);
        const lineTotal = round2(taxableAmount + taxAmount);

        if (offer?.id) {
            appliedOfferIds.add(Number(offer.id));
        }

        orderItems.push({
            variantId: variant.id,
            variantName: variant.name,
            quantity,
            unitPrice: Number(variant.price),
            grossAmount,
            discountAmount,
            taxPercentage,
            taxAmount,
            taxableAmount,
            lineTotal,
            currencyCode: variant.currency_code || 'INR',
            isAddon: Boolean(Number(variant.is_addon || 0)),
            paymentMode: variant.payment_mode,
            advanceAmount: Number(variant.advance_amount || 0),
            appliedOfferId: offer?.id || null,
            meta: item.meta || null
        });
    }

    let itemsDiscountTotal = round2(orderItems.reduce((sum, item) => sum + item.discountAmount, 0));
    let referralDiscount = 0;
    let offerDiscount = itemsDiscountTotal;

    if (hasReferralCode) {
        const referralBaseAmount = round2(orderItems.reduce((sum, item) => sum + item.grossAmount, 0));

        referralDiscount = _calculateReferralDiscount(
            referralBaseAmount,
            referralValidation.discount_type,
            referralValidation.discount_value,
            referralValidation.max_discount_cap
        );

        orderItems = _allocateOrderLevelDiscountAcrossItems(orderItems, referralDiscount);

        itemsDiscountTotal = round2(orderItems.reduce((sum, item) => sum + item.discountAmount, 0));
        offerDiscount = 0;
        appliedOfferIds = new Set();
    }

    const grossItemsAmount = round2(orderItems.reduce((sum, item) => sum + item.grossAmount, 0));
    const totalDiscount = round2(orderItems.reduce((sum, item) => sum + item.discountAmount, 0));
    const totalTax = round2(orderItems.reduce((sum, item) => sum + item.taxAmount, 0));
    const resolvedExtraPurchaseAmount = isManualBooking ? extraPurchaseAmount : 0;

    const {
        feeBaseAmount,
        paymentMethodFee,
        totalAmount,
        payableAmount,
        balanceAmount
    } = _computeOrderPaymentTotals({
        grossItemsAmount,
        totalDiscount,
        totalTax,
        extraPurchaseAmount: resolvedExtraPurchaseAmount,
        paymentFeeConfig,
        advanceAmount: primaryVariant.advance_amount,
        paymentMode: primaryVariant.payment_mode,
        paymentOption: payload.paymentOption || 'FULL'
    });

    let razorpayOrderId = null;
    let paymentUrl = null;
    let rzpOrder = null;

    const shouldCreateOnlinePaymentOrder =
        paymentMethod === 'CREDIT_CARD' ||
        paymentMethod === 'DEBIT_CARD' ||
        paymentMethod === 'PAYMENT_GATEWAY' ||
        paymentMethod === 'QR';

    if (shouldCreateOnlinePaymentOrder) {
        const amountInPaise = Math.round(payableAmount * 100);
        const receipt = `cat_${payload.tenantId}_${serviceId}_${Date.now()}`;

        rzpOrder = await razorpayService.createOrder({
            amount: amountInPaise,
            currency: primaryVariant.currency_code || 'INR',
            receipt,
            notes: {
                tenantId: String(payload.tenantId),
                serviceId: String(serviceId),
                variantId: String(primaryVariant.id),
                clientMobile: payload.clientMobile,
                appName: 'Jyotiq B2B',
                referralCode: hasReferralCode ? String(payload.referralCode).trim() : '',
                bookingMethod,
                paymentMethod,
                extraPurchaseAmount: String(resolvedExtraPurchaseAmount || 0)
            }
        });

        razorpayOrderId = rzpOrder.id;

        paymentUrl = `${env.razorpayIntegratedCheckoutUrl}?`
            + `name=${encodeURIComponent(payload.clientName)}`
            + `&email=${encodeURIComponent(payload.clientEmail || '')}`
            + `&mobile=${encodeURIComponent(payload.clientMobile)}`
            + `&orderid=${encodeURIComponent(rzpOrder.id)}`
            + `&amount=${encodeURIComponent(payableAmount)}`
            + `&currency=${encodeURIComponent(primaryVariant.currency_code || 'INR')}`
            + `&callback=${encodeURIComponent('https://catalog.grovit.ai/payment-update')}`;

        if (primaryVariant.currency_code === 'BRL') {
            const mpRes = await mercadoPagoService.createPreference({
                title: 'Session',
                quantity: 1,
                unitPrice: payableAmount,
                externalReference: razorpayOrderId
            });
            paymentUrl = mpRes.init_point;
        }
    }

    return withTransaction(async (connection) => {
        const itemsJson = orderItems.map(i => ({
            variantId: i.variantId,
            variantName: i.variantName,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            grossAmount: i.grossAmount,
            discountAmount: i.discountAmount,
            taxableAmount: i.taxableAmount,
            taxPercentage: i.taxPercentage,
            taxAmount: i.taxAmount,
            lineTotal: i.lineTotal,
            currencyCode: i.currencyCode,
            isAddon: i.isAddon,
            appliedOfferId: i.appliedOfferId,
            meta: i.meta
        }));

        const orderMeta = {
            ...(payload.meta || {}),
            bookingMethod,
            paymentMethod,
            paymentMethodFee,
            feeBaseAmount,
            extraPurchaseAmount: resolvedExtraPurchaseAmount,
            extraPurchaseNotes: isManualBooking ? extraPurchaseNotes : null,
            referralCode: hasReferralCode ? String(payload.referralCode).trim().toUpperCase() : null,
            referralCodeId: hasReferralCode ? referralValidation.referral_code_id : null,
            referralDiscount: hasReferralCode ? referralDiscount : 0,
            discountMode: hasReferralCode ? 'REFERRAL' : (isManualBooking ? 'NONE' : 'OFFER')
        };

        const order = await repo.createOrder({
            tenantId: payload.tenantId,
            bookingMethod,
            catalogType: payload.catalogType,
            paymentMethod,
            serviceId,
            subserviceId: payload.subserviceId || null,
            providerId: payload.providerId || null,
            variantId: primaryVariant.id,
            offerId: hasReferralCode || isManualBooking ? null : (appliedOfferIds.size === 1 ? [...appliedOfferIds][0] : null),

            referralCodeId: hasReferralCode ? referralValidation.referral_code_id : null,
            referralCode: hasReferralCode ? String(payload.referralCode).trim().toUpperCase() : null,
            referralDiscount: hasReferralCode ? referralDiscount : 0,
            influencerId: hasReferralCode ? referralValidation.influencer_id : null,
            influencerName: hasReferralCode ? referralValidation.influencer_name : null,

            clientUserId: currentUser?.userId || null,
            clientName: payload.clientName,
            clientMobile: payload.clientMobile,
            clientEmail: payload.clientEmail || null,
            scheduledDate: payload.scheduledDate || null,
            scheduledStart: payload.scheduledStart || null,
            scheduledEnd: payload.scheduledEnd || null,
            quantity: orderItems.reduce((sum, i) => sum + Number(i.quantity), 0),
            unitPrice: grossItemsAmount,
            discountAmount: totalDiscount,
            offerDiscount,
            totalDiscount,
            totalTax,
            paymentMethodFee,
            hasExtraPurchase: isManualBooking && resolvedExtraPurchaseAmount > 0 ? 1 : 0,
            extraPurchaseNotes: isManualBooking ? extraPurchaseNotes : null,
            extraPurchaseAmount: resolvedExtraPurchaseAmount,
            totalAmount,
            currencyCode: primaryVariant.currency_code || 'INR',
            notes: payload.notes || null,
            meta: orderMeta,
            createdBy: currentUser?.userId || null,
            amountPaid: 0,
            bookingAmount: payableAmount
        }, connection);

        for (const item of orderItems) {
            await repo.createOrderItem({
                orderId: order.id,
                variantId: item.variantId,
                variantName: item.variantName,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                discountAmount: item.discountAmount,
                taxPercentage: item.taxPercentage,
                taxAmount: item.taxAmount,
                lineTotal: item.lineTotal,
                meta: item.meta
            }, connection);
        }

        if (hasReferralCode) {
            await influencerService.recordReferralUsage({
                referralCodeId: referralValidation.referral_code_id,
                influencerId: referralValidation.influencer_id,
                tenantId: payload.tenantId,
                orderId: order.id,
                clientMobile: payload.clientMobile,
                discountGiven: referralDiscount,
                orderAmount: totalAmount
            }, connection);
        }

        if (razorpayOrderId) {
            await repo.updateOrderStatus({
                id: order.id,
                razorpayOrderId,
                paymentMethod
            }, connection);
        }

        await subscriptionRepository.insertPendingPayment({
            tenantId: payload.tenantId,
            razorpayOrderId: razorpayOrderId || null,
            sourceType: 'CATALOG_BOOKING',
            status: 'PENDING',
            metadata: {
                ...payload,
                bookingMethod,
                paymentMethod,
                tenantId: payload.tenantId,
                serviceId,
                clientName: payload.clientName,
                clientMobile: payload.clientMobile,
                clientEmail: payload.clientEmail || null,
                amountPaid: payableAmount,
                balanceAmount,
                grossAmount: totalAmount,
                grossItemsAmount,
                totalDiscount,
                totalTax,
                paymentMethodFee,
                feeBaseAmount,
                offerDiscount,
                referralDiscount,
                extraPurchaseAmount: resolvedExtraPurchaseAmount,
                extraPurchaseNotes: isManualBooking ? extraPurchaseNotes : null,
                referralCode: hasReferralCode ? String(payload.referralCode).trim().toUpperCase() : null,
                paymentOption: payload.paymentOption || 'FULL',
                currencyCode: primaryVariant.currency_code || 'INR',
                notes: payload.notes || null,
                createdBy: currentUser?.userId || null,
                catalog_id: order.id,
                items: itemsJson
            }
        }, meta);

        return {
            order,
            razorpayOrderId,
            razorpayKey: razorpayOrderId ? process.env.RAZORPAY_KEY_ID : null,
            paymentUrl,
            appliedReferralCode: hasReferralCode ? {
                code: String(payload.referralCode).trim().toUpperCase(),
                referralCodeId: referralValidation.referral_code_id,
                discountType: referralValidation.discount_type,
                discountValue: referralValidation.discount_value,
                discountAmount: referralDiscount
            } : null
        };
    });
};

const updateOrderStatusSave = async (id, payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        const updated = await repo.updateOrderStatus({ id, ...payload }, connection);
        if (!updated) throw new AppError('Order not found.', 404, '04');

        const slotResponse = await slotService.createBooking({ tenantId: updated.tenant_id, order_id: updated.id, service_id: updated.service_id, variant_id: updated.variant_id, date: updated.scheduled_date, start_time: updated.scheduled_start, timezone: "UTC", createdBy: "1" });
        console.log(slotResponse);


        // If completed → update loyalty
        if (payload.orderStatus === 'COMPLETED' && updated.service_id) {
            const offers = await repo.listOffers(updated.tenant_id, updated.service_id, 'ACTIVE');
            const loyaltyOffer = offers.find(o => o.offer_type === 'LOYALTY_FREE');
            if (loyaltyOffer) {
                await repo.updateLoyalty({
                    tenantId: updated.tenant_id,
                    serviceId: updated.service_id,
                    providerId: updated.provider_id || null,
                    clientMobile: updated.client_mobile,
                    clientUserId: updated.client_user_id || null,
                    threshold: loyaltyOffer.loyalty_threshold
                }, connection);
            }
        }

        // Fire webhooks (async, don't await)
        webhookDispatcher.dispatch(updated.tenant_id, {
            serviceId: updated.service_id,
            providerId: updated.provider_id,
            eventName: `order.${(payload.orderStatus || 'updated').toLowerCase()}`,
            payload: updated
        });

        return updated;
    });
};

const updateOrderStatus = async (id, payload, currentUser, meta) => {
    return withTransaction(async (connection) => {
        let repricingPatch = {};

        if (payload.paymentMethod) {
            const paymentMethod = String(payload.paymentMethod).toUpperCase();

            if (!['CREDIT_CARD', 'DEBIT_CARD', 'CASH', 'QR', 'PAYMENT_GATEWAY'].includes(paymentMethod)) {
                throw new AppError(
                    'Invalid paymentMethod. Allowed: CREDIT_CARD, DEBIT_CARD, CASH, QR, PAYMENT_GATEWAY.',
                    400,
                    '40'
                );
            }

            const order = await repo.getOrderById(id, connection);
            if (!order) throw new AppError('Order not found.', 404, '04');

            const paymentFeeConfig = await repo.getPaymentMethodFeeConfig(order.tenant_id, paymentMethod);

            const grossItemsAmount = round2(Number(order.unit_price || 0));
            const totalDiscount = round2(Number(order.total_discount || 0));
            const totalTax = round2(Number(order.total_tax || 0));

            // Allow updating extra on the same request as payment method (future booking flow)
            const extraFromPayload = payload.extraPurchaseAmount ?? payload.extraBuyPricing;
            const extraPurchaseAmount = extraFromPayload != null
                ? round2(Number(extraFromPayload) || 0)
                : round2(Number(order.extra_purchase_amount || 0));

            if (extraPurchaseAmount < 0) {
                throw new AppError('extraPurchaseAmount cannot be negative.', 400, '40');
            }

            const requestedAmountPaid = payload.amountPaid != null
                ? round2(Number(payload.amountPaid) || 0)
                : round2(Number(order.amount_paid || 0));

            const {
                feeBaseAmount,
                paymentMethodFee,
                totalAmount,
                balanceAmount
            } = _computeOrderPaymentTotals({
                grossItemsAmount,
                totalDiscount,
                totalTax,
                extraPurchaseAmount,
                paymentFeeConfig,
                amountPaid: requestedAmountPaid
            });

            const stage = _resolvePaymentStage(requestedAmountPaid, totalAmount);

            if (extraFromPayload != null || payload.extraPurchaseNotes != null || payload.extraBuyNotes != null) {
                const notes =
                    payload.extraPurchaseNotes ??
                    payload.extraBuyNotes ??
                    order.extra_purchase_notes ??
                    null;

                await connection.query(
                    `UPDATE catalog_orders
                        SET extra_purchase_amount = ?,
                            has_extra_purchase = ?,
                            extra_purchase_notes = ?,
                            updated_at = CURRENT_TIMESTAMP
                      WHERE id = ?`,
                    [
                        extraPurchaseAmount,
                        extraPurchaseAmount > 0 ? 1 : 0,
                        notes,
                        id
                    ]
                );
            }

            const existingMeta = typeof order.meta === 'string'
                ? (() => { try { return JSON.parse(order.meta); } catch (_) { return {}; } })()
                : (order.meta || {});

            await connection.query(
                `UPDATE catalog_orders
                    SET meta = ?, updated_at = CURRENT_TIMESTAMP
                  WHERE id = ?`,
                [
                    JSON.stringify({
                        ...existingMeta,
                        paymentMethod,
                        paymentMethodFee,
                        feeBaseAmount,
                        extraPurchaseAmount
                    }),
                    id
                ]
            );

            repricingPatch = {
                paymentMethod,
                paymentMethodFee,
                totalAmount,
                balanceAmount,
                amountPaid: requestedAmountPaid,
                paymentStatus: payload.paymentStatus || stage.paymentStatus,
                paymentStage: payload.paymentStage || stage.paymentStage
            };
        }

        const updated = await repo.updateOrderStatus({
            id,
            ...payload,
            ...repricingPatch
        }, connection);

        if (!updated) throw new AppError('Order not found.', 404, '04');

        const slotResponse = await slotService.createBooking({
            tenantId: updated.tenant_id,
            order_id: updated.id,
            service_id: updated.service_id,
            variant_id: updated.variant_id,
            date: updated.scheduled_date,
            start_time: updated.scheduled_start,
            timezone: "UTC",
            createdBy: "1"
        });
        console.log(slotResponse);

        if (payload.orderStatus === 'COMPLETED' && updated.service_id) {
            const offers = await repo.listOffers(updated.tenant_id, updated.service_id, 'ACTIVE');
            const loyaltyOffer = offers.find(o => o.offer_type === 'LOYALTY_FREE');
            if (loyaltyOffer) {
                await repo.updateLoyalty({
                    tenantId: updated.tenant_id,
                    serviceId: updated.service_id,
                    providerId: updated.provider_id || null,
                    clientMobile: updated.client_mobile,
                    clientUserId: updated.client_user_id || null,
                    threshold: loyaltyOffer.loyalty_threshold
                }, connection);
            }
        }

        webhookDispatcher.dispatch(updated.tenant_id, {
            serviceId: updated.service_id,
            providerId: updated.provider_id,
            eventName: `order.${(payload.orderStatus || 'updated').toLowerCase()}`,
            payload: updated
        });

        return updated;
    });
};

const updatePaymentStatus = async (payload) => {
    return withTransaction(async (connection) => {
        const updated = await repo.updateOrderStatus(payload, connection);
        if (!updated) throw new AppError('Order not found.', 404, '04');

        console.log(updated);

        const slotResponse = await slotService.createBooking({ tenantId: updated.tenant_id, order_id: updated.id, service_id: updated.service_id, variant_id: updated.variant_id, date: updated.scheduled_date, start_time: updated.scheduled_start, timezone: "UTC", createdBy: "1" });
        console.log(slotResponse);


        const metadata = payload;


        if (updated && updated.prmoto_id) {

            let currencySymbol = "";
            if (updated.currency_code == "INR") {
                currencySymbol = "₹"
            } else if (updated.currency_code == "BRL") {
                currencySymbol = "R$";
            }

            const orderRef = updated.order_ref || updated.id || 'N/A';

            let message = [
                "🧾 *Booking Confirmed!*",
                "",
                `Hi ${metadata.clientName || "Customer"}, your booking has been received successfully.`,
                "",
                `📋 *Order Ref:* ${orderRef}`,
                `🛒 *Service:* ${updated.service_name || "Appointment"}`,
                `📅 *Date:* ${metadata.scheduledDate}`,
                `🕐 *Time:* ${metadata.scheduledStart} - ${metadata.scheduledEnd}`,
                `💰 *Amount:* ${currencySymbol}${Number(metadata.amountPaid).toFixed(2)}`,
                "",
                "✅ Payment received successfully.",
                "",
                "Thank you for booking with us."
            ].join("\n");

            if (updated.currency_code == "BRL") {
                message = [
                    "🧾 *Agendamento Confirmado!*",
                    "",
                    `Olá ${metadata.clientName || "Cliente"}, seu agendamento foi recebido com sucesso.`,
                    "",
                    `📋 *Referência do Pedido:* ${orderRef}`,
                    `🛒 *Serviço:* ${updated.service_name || "Agendamento"}`,
                    `📅 *Data:* ${metadata.scheduledDate}`,
                    `🕐 *Horário:* ${metadata.scheduledStart} - ${metadata.scheduledEnd}`,
                    `💰 *Valor:* ${currencySymbol}${Number(metadata.amountPaid).toFixed(2)}`,
                    "",
                    "✅ Pagamento recebido com sucesso.",
                    "",
                    "Obrigado por agendar conosco."
                ].join("\n");
            }


            // console.log(message);


            await prmotoService.sendMessage(
                "",
                updated.prmoto_id,
                "N",
                metadata.clientMobile,
                message
            );



        }

        return updated;
    });
};

const listOrders = async (tenantId, query) =>
    repo.listOrders({ tenantId, ...query });
const bookedSlot = async (tenantId) =>
    repo.bookedSlot({ tenantId });

// ── Webhooks ─────────────────────────────────────────────────────────────
const upsertWebhook = async (payload, currentUser, meta) =>
    repo.upsertWebhook({ ...payload, createdBy: currentUser.userId });

const listWebhooks = async (tenantId, serviceId) =>
    repo.listWebhooks(tenantId, serviceId || null);


const rescheduleBooking = async (payload) => {

    const reviewConfig = await repo.getBookingCommunicationConfig(payload.tenantId, "booking_reschedule_user_message");

    if (!reviewConfig) {
        throw new AppError('Review Config not found.', 404, '04');
    } else {
        const whatsappResponse = await prmotoService.executeTemplate({
            token: "",
            userid: reviewConfig.user_id,
            secret: "N",
            templateName: reviewConfig.template_name,
            templateID: reviewConfig.template_id,
            languageCode: "en",
            messaging_product: 'whatsapp',
            contacts: [payload.mobileNumber],
            headerParams: [],
            bodyParams: [
                payload.customer_name,
                payload.advisor_name,
                payload.first_slot_date,
                payload.first_slot_time,
                payload.second_slot_date,
                payload.second_slot_time,
                payload.third_slot_date,
                payload.third_slot_time,
            ],
            type: 'template',
            execute_type: 1
        });

        return whatsappResponse;
    }

}

const updateOrderReferral = async (payload, currentUser, meta) => {
    if (!payload.orderId) {
        throw new AppError('orderId is required.', 400, '40');
    }

    if (!payload.referralCode) {
        throw new AppError('referralCode is required.', 400, '40');
    }

    const order = await repo.getOrderById(payload.orderId);

    if (!order) {
        throw new AppError('Order not found.', 404, '04');
    }

    const validation = await influencerRepo.validateReferralCode(
        String(payload.referralCode).trim(),
        order.tenant_id,
        order.client_mobile
    );

    if (!validation || validation.validation_status !== 'VALID') {
        throw new AppError(validation?.message || 'Invalid referral code.', 400, '40');
    }

    const hasDiscount =
        validation.discount_type &&
        validation.discount_value != null &&
        Number(validation.discount_value) > 0;

    let referralDiscount = 0;
    let updatedTotalDiscount = Number(order.total_discount || 0);
    let updatedTotalAmount = Number(order.total_amount || 0);

    if (hasDiscount) {
        referralDiscount = _calculateReferralDiscount(
            Number(order.unit_price || order.total_amount || 0),
            validation.discount_type,
            validation.discount_value,
            validation.max_discount_cap
        );

        updatedTotalDiscount = round2(Number(order.offer_discount || 0) + referralDiscount);
        updatedTotalAmount = round2(
            Number(order.unit_price || 0) - updatedTotalDiscount + Number(order.total_tax || 0)
        );
    }

    return withTransaction(async (connection) => {
        const updatedOrder = await repo.updateOrderReferral({
            orderId: order.id,
            referralCodeId: validation.referral_code_id,
            referralCode: String(payload.referralCode).trim().toUpperCase(),
            referralDiscount,
            influencerId: validation.influencer_id,
            influencerName: validation.influencer_name,
            totalDiscount: updatedTotalDiscount,
            totalAmount: updatedTotalAmount,
            updatedBy: currentUser?.userId || null
        }, connection);

        await influencerRepo.recordReferralUsage({
            referralCodeId: validation.referral_code_id,
            orderId: order.id,
            tenantId: order.tenant_id,
            clientMobile: order.client_mobile,
            discountGiven: referralDiscount,
            commissionAmount: 0
        }, connection);

        return updatedOrder;
    });
};

const VALID_PAYMENT_METHODS = ['CREDIT_CARD', 'DEBIT_CARD', 'CASH', 'QR', 'PAYMENT_GATEWAY'];
const VALID_FEE_TYPES = ['PERCENTAGE', 'FIXED'];
const VALID_STATUSES = ['ACTIVE', 'INACTIVE'];

const getTenantPaymentMethodFees = async (tenantId) => {
    if (!tenantId) {
        throw new AppError('tenantId is required.', 400, '40');
    }

    return repo.getTenantPaymentMethodFees(tenantId);
};

const addOrUpdateTenantPaymentMethodFee = async (payload, currentUser = null) => {
    const tenantId = Number(payload.tenantId);
    const paymentMethod = String(payload.paymentMethod || '').toUpperCase();
    const feeType = String(payload.feeType || '').toUpperCase();
    const status = String(payload.status || 'ACTIVE').toUpperCase();
    const feeValue = Number(payload.feeValue);

    if (!tenantId) {
        throw new AppError('tenantId is required.', 400, '40');
    }

    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
        throw new AppError(
            'Invalid paymentMethod. Allowed: CREDIT_CARD, DEBIT_CARD, CASH, QR, PAYMENT_GATEWAY.',
            400,
            '40'
        );
    }

    if (!VALID_FEE_TYPES.includes(feeType)) {
        throw new AppError('Invalid feeType. Allowed: PERCENTAGE, FIXED.', 400, '40');
    }

    if (!VALID_STATUSES.includes(status)) {
        throw new AppError('Invalid status. Allowed: ACTIVE, INACTIVE.', 400, '40');
    }

    if (Number.isNaN(feeValue) || feeValue < 0) {
        throw new AppError('feeValue must be a valid number greater than or equal to 0.', 400, '40');
    }

    return withTransaction(async (connection) => {
        return repo.addOrUpdateTenantPaymentMethodFee({
            tenantId,
            paymentMethod,
            feeType,
            feeValue,
            status,
            createdBy: currentUser?.userId || null
        }, connection);
    });
};

const deleteTenantPaymentMethodFee = async (tenantId, paymentMethod) => {
    const normalizedTenantId = Number(tenantId);
    const normalizedPaymentMethod = String(paymentMethod || '').toUpperCase();

    if (!normalizedTenantId) {
        throw new AppError('tenantId is required.', 400, '40');
    }

    if (!VALID_PAYMENT_METHODS.includes(normalizedPaymentMethod)) {
        throw new AppError(
            'Invalid paymentMethod. Allowed: CREDIT_CARD, DEBIT_CARD, CASH, QR, PAYMENT_GATEWAY.',
            400,
            '40'
        );
    }

    return withTransaction(async (connection) => {
        const result = await repo.deleteTenantPaymentMethodFee(
            normalizedTenantId,
            normalizedPaymentMethod,
            connection
        );

        if (!result || !Number(result.affected_rows)) {
            throw new AppError('Payment method fee config not found.', 404, '04');
        }

        return {
            tenantId: normalizedTenantId,
            paymentMethod: normalizedPaymentMethod,
            deleted: true
        };
    });
};

const CUSTOMER_FIELDS = ['client_name', 'client_mobile', 'client_email', 'notes'];
const PAYMENT_FIELDS = ['payment_status', 'payment_stage', 'payment_method', 'completed_payment_at'];
const ORDER_STATUS_FIELDS = ['order_status'];

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
const PAYMENT_STATUSES = ['PENDING', 'PARTIAL', 'PAID', 'FAILED', 'REFUNDED'];
const PAYMENT_STAGES = ['UNPAID', 'ADVANCE_PAID', 'FULLY_PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'];
const PAYMENT_METHODS = ['CREDIT_CARD', 'DEBIT_CARD', 'CASH', 'QR', 'PAYMENT_GATEWAY', 'ONLINE'];

const pickAllowedFields = (payload, allowedFields) => {
    const unknownFields = Object.keys(payload).filter((key) => !allowedFields.includes(key));
    if (unknownFields.length) {
        throw {
            message: `Invalid field(s): ${unknownFields.join(', ')}`,
            status: 400
        };
    }

    const updateData = {};
    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(payload, field)) {
            updateData[field] = payload[field];
        }
    }

    if (!Object.keys(updateData).length) {
        throw {
            message: 'No valid fields provided for update',
            status: 400
        };
    }

    return updateData;
};

const ensureOrderExists = async (tenantId, orderId) => {
    const order = await repo.findOrderById(tenantId, orderId);

    if (!order) {
        throw {
            message: 'Order not found.',
            status: 404
        };
    }

    return order;
};

const updateOrderCustomerDetails = async (orderId, tenantId, payload, user) => {
    const updateData = pickAllowedFields(payload, CUSTOMER_FIELDS);

    await ensureOrderExists(tenantId, orderId);

    await repo.updateOrderFields(tenantId, orderId, updateData);

    return { success: true };
};

const updateOrderPaymentDetails = async (orderId, tenantId, payload, user) => {
    // Allow fee-related extras alongside payment fields without failing unknown-field checks
    const paymentPayload = {};
    for (const field of PAYMENT_FIELDS) {
        if (Object.prototype.hasOwnProperty.call(payload, field)) {
            paymentPayload[field] = payload[field];
        }
    }

    if (!Object.keys(paymentPayload).length) {
        throw {
            message: 'No valid fields provided for update',
            status: 400
        };
    }

    const updateData = { ...paymentPayload };
    const order = await ensureOrderExists(tenantId, orderId);

    if (Object.prototype.hasOwnProperty.call(updateData, 'payment_status') && !PAYMENT_STATUSES.includes(updateData.payment_status)) {
        throw {
            message: `Invalid payment_status. Allowed values: ${PAYMENT_STATUSES.join(', ')}`,
            status: 400
        };
    }

    if (Object.prototype.hasOwnProperty.call(updateData, 'payment_stage') && !PAYMENT_STAGES.includes(updateData.payment_stage)) {
        throw {
            message: `Invalid payment_stage. Allowed values: ${PAYMENT_STAGES.join(', ')}`,
            status: 400
        };
    }

    if (Object.prototype.hasOwnProperty.call(updateData, 'payment_method')) {
        if (updateData.payment_method !== null && !PAYMENT_METHODS.includes(updateData.payment_method)) {
            throw {
                message: `Invalid payment_method. Allowed values: ${PAYMENT_METHODS.join(', ')}`,
                status: 400
            };
        }

        // Keep fee math consistent with createOrder / summary / updateOrderStatus
        if (updateData.payment_method) {
            const paymentMethod = String(updateData.payment_method).toUpperCase();
            const paymentFeeConfig = await repo.getPaymentMethodFeeConfig(tenantId, paymentMethod);

            const extraFromPayload = payload.extra_purchase_amount
                ?? payload.extraPurchaseAmount
                ?? payload.extraBuyPricing;

            const extraPurchaseAmount = extraFromPayload != null
                ? round2(Number(extraFromPayload) || 0)
                : round2(Number(order.extra_purchase_amount || 0));

            const paidForBalance = updateData.payment_status === 'PAID'
                ? 0
                : round2(Number(order.amount_paid || 0));

            const {
                feeBaseAmount,
                paymentMethodFee,
                totalAmount,
                balanceAmount
            } = _computeOrderPaymentTotals({
                grossItemsAmount: Number(order.unit_price || 0),
                totalDiscount: Number(order.total_discount || 0),
                totalTax: Number(order.total_tax || 0),
                extraPurchaseAmount,
                paymentFeeConfig,
                amountPaid: paidForBalance
            });

            updateData.payment_method_fee = paymentMethodFee;
            updateData.total_amount = totalAmount;
            updateData.balance_amount = updateData.payment_status === 'PAID' ? 0 : balanceAmount;

            if (extraFromPayload != null) {
                updateData.extra_purchase_amount = extraPurchaseAmount;
                updateData.has_extra_purchase = extraPurchaseAmount > 0 ? 1 : 0;
            }

            if (updateData.payment_status === 'PAID') {
                updateData.amount_paid = totalAmount;
            }

            const existingMeta = typeof order.meta === 'string'
                ? (() => { try { return JSON.parse(order.meta); } catch (_) { return {}; } })()
                : (order.meta || {});

            updateData.meta = JSON.stringify({
                ...existingMeta,
                paymentMethod,
                paymentMethodFee,
                feeBaseAmount,
                extraPurchaseAmount
            });
        }
    }

    if (Object.prototype.hasOwnProperty.call(updateData, 'completed_payment_at')) {
        if (!Object.prototype.hasOwnProperty.call(updateData, 'payment_status')) {
            throw {
                message: 'payment_status is required when completed_payment_at is passed',
                status: 400
            };
        }

        if (!['PAID', 'REFUNDED'].includes(updateData.payment_status)) {
            throw {
                message: 'completed_payment_at can only be updated when payment_status is PAID or REFUNDED',
                status: 400
            };
        }
    }

    await repo.updateOrderFields(tenantId, orderId, updateData);

    return { success: true };
};

const updateOrderStatusDetails = async (orderId, tenantId, payload, user) => {
    const updateData = pickAllowedFields(payload, ORDER_STATUS_FIELDS);

    await ensureOrderExists(tenantId, orderId);

    if (!ORDER_STATUSES.includes(updateData.order_status)) {
        throw {
            message: `Invalid order_status. Allowed values: ${ORDER_STATUSES.join(', ')}`,
            status: 400
        };
    }

    await repo.updateOrderFields(tenantId, orderId, updateData);

    return { success: true };
};

const getOrderDetails = async (orderId,tenantId, user) => {
    if (!orderId) {
        throw {
            message: 'orderId is required',
            status: 400
        };
    }

    const { order, items } = await repo.getOrderDetails(tenantId, orderId);

    if (!order) {
        throw {
            message: 'Order not found.',
            status: 404
        };
    }

    return {
        ...order,
        items
    };
};

module.exports = {
    createService, listServices, updateService, deleteService,
    createProvider, listProviders, updateProvider,
    assignProvider, unassignProvider,
    createVariant, listVariants, updateVariant,
    createOffer, listOffers,
    getPublicCatalog, getTenantPaymentMethodFees,
    addOrUpdateTenantPaymentMethodFee,
    deleteTenantPaymentMethodFee,
    createOrder, updateOrderStatus, listOrders,
    upsertWebhook, listWebhooks, rescheduleBooking, updatePaymentStatus, bookedSlot, 
    updateOrderReferral, calculateTaxAndDiscountSummary,
    listAllOffers, updateOfferStatus, updateOrderCustomerDetails, 
    updateOrderPaymentDetails, updateOrderStatusDetails,
    getOrderDetails
};