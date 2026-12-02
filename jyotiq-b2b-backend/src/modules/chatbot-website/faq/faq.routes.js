const express = require('express');
const faqController = require('./faq.controller');
const { validateCreateFaq, validateUpdateFaq } = require('./faq.validator');

const router = express.Router({ mergeParams: true });

router.post('/', validateCreateFaq, faqController.createFaq);
router.get('/', faqController.listFaqs);
router.get('/:id', faqController.getFaq);
router.put('/:id', validateUpdateFaq, faqController.updateFaq);
router.delete('/:id', faqController.deleteFaq);

module.exports = router;
