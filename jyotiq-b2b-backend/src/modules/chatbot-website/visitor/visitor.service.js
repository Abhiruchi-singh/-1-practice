const { v4: uuidv4 } = require('uuid');
const visitorRepository = require('./visitor.repository');
const widgetRepository = require('../widget/widget.repository');
const AppError = require('../../../common/errors/app-error');

const registerVisitor = async (widgetUuid, payload) => {
  const widget = await widgetRepository.getWidgetByUuid(widgetUuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }

  let visitor = null;

  if (payload.fingerprint) {
    visitor = await visitorRepository.getVisitorByFingerprint(widget.id, payload.fingerprint);
  }

  if (visitor) {
    // Update existing visitor details
    visitor = await visitorRepository.updateVisitor(visitor.id, {
      name: payload.name,
      email: payload.email,
      pageUrl: payload.pageUrl,
      userAgent: payload.userAgent
    });
  } else {
    // Create new visitor
    visitor = await visitorRepository.createVisitor({
      uuid: uuidv4(),
      widgetId: widget.id,
      fingerprint: payload.fingerprint || null,
      name: payload.name || null,
      email: payload.email || null,
      ipAddress: payload.ipAddress || null,
      country: payload.country || null,
      city: payload.city || null,
      userAgent: payload.userAgent || null,
      pageUrl: payload.pageUrl || null
    });
  }

  return visitor;
};

const updateVisitorProfile = async (widgetUuid, visitorUuid, payload) => {
  const widget = await widgetRepository.getWidgetByUuid(widgetUuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }

  let visitor = await visitorRepository.getVisitorByUuid(visitorUuid);
  if (!visitor) {
    throw new AppError('Visitor not found.', 404, '04');
  }

  if (visitor.widget_id !== widget.id) {
    throw new AppError('Visitor does not belong to this widget.', 400, '01');
  }

  return visitorRepository.updateVisitor(visitor.id, {
    name: payload.name,
    email: payload.email
  });
};

module.exports = {
  registerVisitor,
  updateVisitorProfile
};
