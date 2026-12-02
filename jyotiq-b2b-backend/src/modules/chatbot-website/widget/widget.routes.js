const express = require('express');
const widgetController = require('./widget.controller');
const authMiddleware = require('../../../middlewares/auth.middleware');
const { requireTenantMember } = require('../chatbot-website.middleware');
const { validateCreateWidget, validateUpdateWidget } = require('./widget.validator');
const faqRoutes = require('../faq/faq.routes');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);
router.use(requireTenantMember);

router.post('/', validateCreateWidget, widgetController.createWidget);
router.get('/', widgetController.listWidgets);
router.get('/:id', widgetController.getWidget);
router.put('/:id', validateUpdateWidget, widgetController.updateWidget);
router.delete('/:id', widgetController.deleteWidget);
router.get('/:id/embed-script', widgetController.getEmbedScript);

router.use('/:widgetId/faqs', faqRoutes);

module.exports = router;
