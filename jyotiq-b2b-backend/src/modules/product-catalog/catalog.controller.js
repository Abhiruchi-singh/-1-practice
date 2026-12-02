// catalog.controller.js
const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const svc = require('./catalog.service');

const meta = req => ({ ipAddress: req.ip });

// Services
const createService = asyncHandler(async (req, res) => sendSuccess(res, await svc.createService(req.body, req.user, meta(req)), 'Service created.', 201));
const listServices = asyncHandler(async (req, res) => sendSuccess(res, await svc.listServices(Number(req.params.tenantId), req.query), 'Request successful.', 200));
const updateService = asyncHandler(async (req, res) => sendSuccess(res, await svc.updateService(Number(req.params.id), req.body, req.user, meta(req)), 'Service updated.', 200));
const deleteService = asyncHandler(async (req, res) => sendSuccess(res, await svc.deleteService(Number(req.params.id), req.user, meta(req)), 'Service deleted.', 200));

// Providers
const createProvider = asyncHandler(async (req, res) => sendSuccess(res, await svc.createProvider(req.body, req.user, meta(req)), 'Provider created.', 201));
const listProviders = asyncHandler(async (req, res) => sendSuccess(res, await svc.listProviders(Number(req.params.tenantId), req.query), 'Request successful.', 200));
const updateProvider = asyncHandler(async (req, res) => sendSuccess(res, await svc.updateProvider(Number(req.params.id), req.body, req.user, meta(req)), 'Provider updated.', 200));
const assignProvider = asyncHandler(async (req, res) => sendSuccess(res, await svc.assignProvider(Number(req.params.serviceId), Number(req.body.providerId), req.body.sortOrder || 0, req.user, meta(req)), 'Provider assigned.', 200));
const unassignProvider = asyncHandler(async (req, res) => sendSuccess(res, await svc.unassignProvider(Number(req.params.serviceId), Number(req.body.providerId), req.user, meta(req)), 'Provider removed.', 200));

// Variants
const createVariant = asyncHandler(async (req, res) => sendSuccess(res, await svc.createVariant({ ...req.body, serviceId: Number(req.params.serviceId) }, req.user, meta(req)), 'Variant created.', 201));
const listVariants = asyncHandler(async (req, res) => sendSuccess(res, await svc.listVariants(Number(req.params.serviceId), req.query), 'Request successful.', 200));
const updateVariant = asyncHandler(async (req, res) => sendSuccess(res, await svc.updateVariant(Number(req.params.id), req.body, req.user, meta(req)), 'Variant updated.', 200));

// Offers
const createOffer = asyncHandler(async (req, res) => sendSuccess(res, await svc.createOffer(req.body, req.user, meta(req)), 'Offer created.', 201));
const listOffers = asyncHandler(async (req, res) => sendSuccess(res, await svc.listOffers(Number(req.params.tenantId), req.query), 'Request successful.', 200));
const listAllOffers = asyncHandler(async (req, res) => sendSuccess(res, await svc.listAllOffers(Number(req.params.tenantId), req.query), 'Request successful.', 200));
const updateOfferStatus = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await svc.updateOfferStatus(
      Number(req.params.tenantId),
      Number(req.params.offerId),
      req.body,
      req.user.id
    ),
    'Offer status updated successfully.',
    200
  )
);
// Public Catalog
const getPublicCatalog = asyncHandler(async (req, res) => sendSuccess(res, await svc.getPublicCatalog(Number(req.params.tenantId), req.query), 'Request successful.', 200));

// Orders
const createOrder = asyncHandler(async (req, res) => sendSuccess(res, await svc.createOrder(req.body, req.user, meta(req)), 'Order created.', 201));
const updateOrderStatus = asyncHandler(async (req, res) => sendSuccess(res, await svc.updateOrderStatus(Number(req.params.id), req.body, req.user, meta(req)), 'Order updated.', 200));
const listOrders = asyncHandler(async (req, res) => sendSuccess(res, await svc.listOrders(Number(req.params.tenantId), req.query), 'Request successful.', 200));
const bookedSlot = asyncHandler(async (req, res) => sendSuccess(res, await svc.bookedSlot(Number(req.params.tenantId)), 'Request successful.', 200));

// Webhooks
const upsertWebhook = asyncHandler(async (req, res) => sendSuccess(res, await svc.upsertWebhook(req.body, req.user, meta(req)), 'Webhook saved.', 200));
const listWebhooks = asyncHandler(async (req, res) => sendSuccess(res, await svc.listWebhooks(Number(req.params.tenantId), req.query.serviceId), 'Request successful.', 200));
const rescheduleBooking = asyncHandler(async (req, res) => sendSuccess(res, await svc.rescheduleBooking(req.body), 'Request successful.', 200));
const updateOrderReferral = async (req, res, next) => {
  try {
    const result = await svc.updateOrderReferral(
      {
        orderId: req.params.orderId,
        referralCode: req.body.referralCode
      },
      req.currentUser,
      { ipAddress: req.ip }
    );

    res.json({
      responseCode: '00',
      responseMessage: 'Order referral updated successfully.',
      data: result
    });
  } catch (err) {
    next(err);
  }
};

const previewOrderSummary = async (req, res) => {
  const data = await svc.calculateTaxAndDiscountSummary(req.body, req.user);
  return res.status(200).json({
    responseCode: '00',
    responseMessage: 'Summary calculated successfully',
    data
  });
};

const getTenantPaymentMethodFees = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await svc.getTenantPaymentMethodFees(Number(req.params.tenantId)),
    'Request successful.',
    200
  )
);

const addOrUpdateTenantPaymentMethodFee = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await svc.addOrUpdateTenantPaymentMethodFee(req.body, req.user, meta(req)),
    'Tenant payment method fee saved.',
    200
  )
);

const deleteTenantPaymentMethodFee = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await svc.deleteTenantPaymentMethodFee(Number(req.params.tenantId), req.params.paymentMethod),
    'Tenant payment method fee deleted.',
    200
  )
);


// Edit Order
const updateOrderCustomerDetails = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await svc.updateOrderCustomerDetails(Number(req.params.orderId), Number(req.params.tenantId), req.body, req.user, meta(req)),
    'Customer details updated.',
    200
  )
);

const updateOrderPaymentDetails = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await svc.updateOrderPaymentDetails(Number(req.params.orderId), Number(req.params.tenantId), req.body, req.user, meta(req)),
    'Payment details updated.',
    200
  )
);

const updateOrderStatusDetails = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await svc.updateOrderStatusDetails(Number(req.params.orderId), Number(req.params.tenantId), req.body, req.user, meta(req)),
    'Order status updated.',
    200
  )
);

const getOrderDetails = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await svc.getOrderDetails(Number(req.params.orderId),Number(req.params.tenantId), req.user),
    'Request successful.',
    200
  )
);
module.exports = {
  createService, listServices, updateService, deleteService,
  createProvider, listProviders, updateProvider, assignProvider, unassignProvider,
  createVariant, listVariants, updateVariant, createOffer, listOffers,
  getPublicCatalog, getTenantPaymentMethodFees, addOrUpdateTenantPaymentMethodFee, deleteTenantPaymentMethodFee,
  createOrder, updateOrderStatus, listOrders,
  upsertWebhook, listWebhooks, rescheduleBooking, bookedSlot, updateOrderReferral,
  previewOrderSummary, listAllOffers, updateOfferStatus,
  updateOrderCustomerDetails, updateOrderPaymentDetails, updateOrderStatusDetails,
  getOrderDetails
};