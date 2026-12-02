const express = require('express');
const widgetService = require('../modules/chatbot-website/widget/widget.service');
const asyncHandler = require('../common/utils/async-handler');

const router = express.Router();

router.get('/:id.js', asyncHandler(async (req, res) => {
  const jsBundle = await widgetService.getWidgetJsBundle(req.params.id);
  res.setHeader('Content-Type', 'application/javascript');
  return res.send(jsBundle);
}));

module.exports = router;
