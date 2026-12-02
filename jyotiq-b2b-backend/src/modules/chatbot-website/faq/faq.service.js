const { v4: uuidv4 } = require('uuid');
const faqRepository = require('./faq.repository');
const widgetRepository = require('../widget/widget.repository');
// NOTE: redis-client lives in the main branch. Stubbed out here until merge.
const AppError = require('../../../common/errors/app-error');

// No-op cache helper (Redis unavailable on this branch)
const delCache = async (_key) => {};

const bustWidgetCache = async (widgetUuid) => {
  await delCache(`widget:config:${widgetUuid}`);
  await delCache(`widget:bundle:${widgetUuid}`);
};

const verifyWidgetAccess = async (widgetUuid, tenantId) => {
  const widget = await widgetRepository.getWidgetByUuid(widgetUuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }
  if (widget.tenant_id !== tenantId) {
    throw new AppError('Unauthorized access to widget.', 403, '06');
  }
  return widget;
};

const createFaq = async (tenantId, widgetUuid, payload) => {
  const widget = await verifyWidgetAccess(widgetUuid, tenantId);

  const faqData = {
    ...payload,
    uuid: uuidv4(),
    widgetId: widget.id
  };

  const faq = await faqRepository.createFaq(faqData);
  await bustWidgetCache(widgetUuid);
  return faq;
};

const listFaqs = async (tenantId, widgetUuid) => {
  const widget = await verifyWidgetAccess(widgetUuid, tenantId);
  return faqRepository.getFaqsByWidgetId(widget.id);
};

const getFaq = async (tenantId, widgetUuid, faqUuid) => {
  const widget = await verifyWidgetAccess(widgetUuid, tenantId);

  const faq = await faqRepository.getFaqByUuid(faqUuid);
  if (!faq) {
    throw new AppError('FAQ not found.', 404, '04');
  }

  if (faq.widget_id !== widget.id) {
    throw new AppError('FAQ does not belong to this widget.', 400, '01');
  }

  return faq;
};

const updateFaq = async (tenantId, widgetUuid, faqUuid, payload) => {
  const widget = await verifyWidgetAccess(widgetUuid, tenantId);

  const faq = await faqRepository.getFaqByUuid(faqUuid);
  if (!faq) {
    throw new AppError('FAQ not found.', 404, '04');
  }

  if (faq.widget_id !== widget.id) {
    throw new AppError('FAQ does not belong to this widget.', 400, '01');
  }

  const updated = await faqRepository.updateFaq(faq.id, payload);
  await bustWidgetCache(widgetUuid);
  return updated;
};

const deleteFaq = async (tenantId, widgetUuid, faqUuid) => {
  const widget = await verifyWidgetAccess(widgetUuid, tenantId);

  const faq = await faqRepository.getFaqByUuid(faqUuid);
  if (!faq) {
    throw new AppError('FAQ not found.', 404, '04');
  }

  if (faq.widget_id !== widget.id) {
    throw new AppError('FAQ does not belong to this widget.', 400, '01');
  }

  await faqRepository.deleteFaq(faq.id);
  await bustWidgetCache(widgetUuid);
  return { success: true };
};

module.exports = {
  createFaq,
  listFaqs,
  getFaq,
  updateFaq,
  deleteFaq
};
