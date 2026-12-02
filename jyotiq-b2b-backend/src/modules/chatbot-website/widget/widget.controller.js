const asyncHandler = require('../../../common/utils/async-handler');
const { sendSuccess } = require('../../../common/utils/api-response');
const widgetService = require('./widget.service');

const createWidget = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const widget = await widgetService.createWidget(tenantId, req.body);
  return sendSuccess(res, widget, 'Widget created successfully.', 201);
});

const getWidget = asyncHandler(async (req, res) => {
  const widget = await widgetService.getWidgetByUuid(req.params.id);
  return sendSuccess(res, widget, 'Widget config retrieved successfully.', 200);
});

const listWidgets = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const widgets = await widgetService.listWidgets(tenantId);
  return sendSuccess(res, widgets, 'Widgets retrieved successfully.', 200);
});

const updateWidget = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const widget = await widgetService.updateWidget(req.params.id, tenantId, req.body);
  return sendSuccess(res, widget, 'Widget updated successfully.', 200);
});

const deleteWidget = asyncHandler(async (req, res) => {
  const tenantId = Number(req.tenantId);
  const result = await widgetService.deleteWidget(req.params.id, tenantId);
  return sendSuccess(res, result, 'Widget deleted successfully.', 200);
});

const getEmbedScript = asyncHandler(async (req, res) => {
  const result = await widgetService.getEmbedScript(req.params.id);
  return sendSuccess(res, result, 'Embed script retrieved successfully.', 200);
});

module.exports = {
  createWidget,
  getWidget,
  listWidgets,
  updateWidget,
  deleteWidget,
  getEmbedScript
};
