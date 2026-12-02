const { sendSuccess } = require('../../common/utils/api-response');
const asyncHandler = require('../../common/utils/async-handler');
const pricingService = require('./pricing.service');

const pricingController = {

    // GET /api/pricing/usage
    getUsage: async (req, res) => {
        try {
            const tenantId = req.user?.tenantId || req.query.tenantId;
            if (!tenantId) return res.status(400).json({ responseCode: '01', responseMessage: 'tenant_id is required.', data: null });

            const data = await pricingService.getUsage(tenantId);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Request successful.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },

    // GET /api/pricing/limits
    getLimits: async (req, res) => {
        try {
            const tenantId = req.user?.tenantId || req.query.tenantId;
            if (!tenantId) return res.status(400).json({ responseCode: '01', responseMessage: 'tenant_id is required.', data: null });

            const data = await pricingService.getLimits(tenantId);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Request successful.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },

    // POST /api/pricing/check-access
    checkServiceAccess: async (req, res) => {
        try {
            const { tenantId, serviceCode, requestedQuantity } = req.body;
            if (!tenantId || !serviceCode) return res.status(400).json({ responseCode: '01', responseMessage: 'tenantId and serviceCode are required.', data: null });

            const data = await pricingService.checkServiceAccess(tenantId, serviceCode, requestedQuantity || 1);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Access check complete.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: err.data || null });
        }
    },

    // POST /api/pricing/increment
    incrementUsage: async (req, res) => {
        try {
            const { tenantId, serviceCode, quantity } = req.body;
            if (!tenantId || !serviceCode) return res.status(400).json({ responseCode: '01', responseMessage: 'tenantId and serviceCode are required.', data: null });

            const data = await pricingService.incrementUsage(tenantId, serviceCode, quantity || 1);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Usage incremented.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },

    // POST /api/pricing/decrement
    decrementUsage: async (req, res) => {
        try {
            const { tenantId, serviceCode, quantity } = req.body;
            if (!tenantId || !serviceCode) return res.status(400).json({ responseCode: '01', responseMessage: 'tenantId and serviceCode are required.', data: null });

            const data = await pricingService.decrementUsage(tenantId, serviceCode, quantity || 1);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Usage decremented.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },

    // POST /api/pricing/addon-limit
    increaseAddonLimit: async (req, res) => {
        try {
            const { tenantId, serviceCode, extra } = req.body;
            if (!tenantId || !serviceCode || !extra) return res.status(400).json({ responseCode: '01', responseMessage: 'tenantId, serviceCode and extra are required.', data: null });

            const data = await pricingService.increaseAddonLimit(tenantId, serviceCode, extra);
            return res.status(200).json({ responseCode: '00', responseMessage: `Addon limit increased by ${extra} for ${serviceCode}.`, data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },
    // GET /api/pricing/limits
    getBillingData: async (req, res) => {
        try {
            const tenantId = req.params?.tenantId;
            if (!tenantId) return res.status(400).json({ responseCode: '01', responseMessage: 'tenant_id is required.', data: null });

            const data = await pricingService.getMonthlyOutStanding(tenantId);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Request successful.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },

    getSubscriptionPlans: async (req, res) => {
        try {
            const countryCode = req.query?.countryCode || "IN";
            if (!countryCode) return res.status(400).json({ responseCode: '01', responseMessage: 'country code is required.', data: null });

            const data = await pricingService.getSubscriptionPlans(countryCode);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Request successful.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },

    getBillDetailsById: async (req, res) => {
        try {
            const billId = req.params?.billId;
            if (!billId) return res.status(400).json({ responseCode: '01', responseMessage: 'billId is required.', data: null });

            const data = await pricingService.getBillDetailsById(billId);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Request successful.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },
    getModuleAddonPricingById: async (req, res) => {
        try {
            const { moduleId, subscriptionId } = req.body;
            if (!moduleId) return res.status(400).json({ responseCode: '01', responseMessage: 'moduleId is required.', data: null });

            const data = await pricingService.getModuleAddonPricingById(subscriptionId, moduleId);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Request successful.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },

    getFeatureAddonPricingById: async (req, res) => {
        try {
            const { subscriptionId, featureId } = req.body;
            if (!featureId) return res.status(400).json({ responseCode: '01', responseMessage: 'featureId is required.', data: null });

            const data = await pricingService.getFeatureAddonPricingById(subscriptionId, featureId);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Request successful.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },
    getOverageBillsByTenantId: async (req, res) => {
        try {
            const tenantId = req.params?.tenantId;
            if (!tenantId) return res.status(400).json({ responseCode: '01', responseMessage: 'tenantId is required.', data: null });

            const data = await pricingService.getOverageBillsByTenantId(tenantId);
            return res.status(200).json({ responseCode: '00', responseMessage: 'Request successful.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },
    billPayment: async (req, res) => {
        try {
            const tenantId = req.body?.tenantId;
            if (!tenantId) return res.status(400).json({ responseCode: '01', responseMessage: 'tenantId is required.', data: null });

            const data = await pricingService.billPyment(req.body, req.user, {});
            return res.status(200).json({ responseCode: '00', responseMessage: 'Request successful.', data });
        } catch (err) {
            return res.status(err.statusCode || 500).json({ responseCode: '01', responseMessage: err.message, data: null });
        }
    },
    getModulesWithFeaturesAndPlans: asyncHandler(async (req, res) => {
        const result = await pricingService.getModulesWithFeaturesAndPlans(req.query);

        return sendSuccess(res, result, 'Request successful.', 200);
    }),

};

module.exports = pricingController;