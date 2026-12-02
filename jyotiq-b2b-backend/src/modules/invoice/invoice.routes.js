// invoice.routes.js  (mount as: router.use('/invoices', invoiceRoutes))

const router = require('express').Router();
const authMiddleware = require('../../middlewares/auth.middleware');
const controller = require('./invoice.controller');

// ── Generate ──────────────────────────────────────────────────────────────────
// POST /tenants/:tenantId/invoices/generate
router.post('/generate',authMiddleware, controller.generate);

// ── List & Fetch ──────────────────────────────────────────────────────────────
// NOTE: /source must be before /:id to avoid param collision
// GET /tenants/:tenantId/invoices/source?sourceType=SUBSCRIPTION&sourceId=1
router.get('/source',authMiddleware, controller.getBySource);

// GET /tenants/:tenantId/invoices?status=&sourceType=&search=&from=&to=&page=&limit=
router.post('/list',authMiddleware, controller.list);

// GET /tenants/:tenantId/invoices/:id
router.get('/:id', authMiddleware, controller.getById);

// ── Actions ───────────────────────────────────────────────────────────────────
// POST /tenants/:tenantId/invoices/:id/resend  (body: { email? })
router.post('/:id/resend',authMiddleware, controller.resend);

// PATCH /tenants/:tenantId/invoices/:id/status  (body: { status })
router.patch('/:id/status',authMiddleware, controller.updateStatus);

// GET /tenants/:tenantId/invoices/:id/download
router.get('/:id/download',authMiddleware, controller.download);

module.exports = router;