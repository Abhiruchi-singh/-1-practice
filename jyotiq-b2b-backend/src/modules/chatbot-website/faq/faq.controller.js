const asyncHandler = require('../../../common/utils/async-handler');
const { sendSuccess } = require('../../../common/utils/api-response');
const faqService = require('./faq.service');

const createFaq = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const { widgetId } = req.params;
  const faq = await faqService.createFaq(tenantId, widgetId, req.body);
  return sendSuccess(res, faq, 'FAQ created successfully.', 201);
});

const listFaqs = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const { widgetId } = req.params;
  const faqs = await faqService.listFaqs(tenantId, widgetId);
  return sendSuccess(res, faqs, 'FAQs retrieved successfully.', 200);
});

const getFaq = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const { widgetId, id: faqUuid } = req.params;
  const faq = await faqService.getFaq(tenantId, widgetId, faqUuid);
  return sendSuccess(res, faq, 'FAQ retrieved successfully.', 200);
});

const updateFaq = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const { widgetId, id: faqUuid } = req.params;
  const faq = await faqService.updateFaq(tenantId, widgetId, faqUuid, req.body);
  return sendSuccess(res, faq, 'FAQ updated successfully.', 200);
});

const deleteFaq = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const { widgetId, id: faqUuid } = req.params;
  const result = await faqService.deleteFaq(tenantId, widgetId, faqUuid);
  return sendSuccess(res, result, 'FAQ deleted successfully.', 200);
});

module.exports = {
  createFaq,
  listFaqs,
  getFaq,
  updateFaq,
  deleteFaq
};
