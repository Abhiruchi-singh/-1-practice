// invoice.controller.js
const service = require('./invoice.service');

// POST /tenants/:tenantId/invoices/generate
const generate = async (req, res) => {
  try {
    const { tenantId,  sourceType, sourceId, sendEmail = true } = req.body;

    if (!sourceType || !sourceId) {
      return res.status(400).json({ status: false, message: 'sourceType and sourceId are required' });
    }

    const result = await service.generateInvoice({
      tenantId:  Number(tenantId),
      sourceType,
      sourceId:  Number(sourceId),
      sendEmail: Boolean(sendEmail),
      createdBy: req.user?.id || null,
    });

    return res.status(200).json({ status: true, message: 'Invoice generated successfully', data: result });
  } catch (err) {
    console.error('[invoice.generate]', err.message);
    return res.status(500).json({ status: false, message: err.message });
  }
};

// GET /tenants/:tenantId/invoices
const list = async (req, res) => {
  try {
    const { tenantId , status, sourceType, search, from, to, page, limit } = req.body;

    const result = await service.listInvoices(Number(tenantId), {
      status, sourceType, search, from, to, page, limit,
    });

    return res.status(200).json({ status: true, data: result });
  } catch (err) {
    console.error('[invoice.list]', err.message);
    return res.status(500).json({ status: false, message: err.message });
  }
};

// GET /tenants/:tenantId/invoices/source
const getBySource = async (req, res) => {
  try {
    const { tenantId , sourceType, sourceId } = req.query;

    if (!sourceType || !sourceId) {
      return res.status(400).json({ status: false, message: 'sourceType and sourceId query params are required' });
    }

    const invoice = await service.getInvoiceBySource(sourceType, Number(sourceId), Number(tenantId));
    return res.status(200).json({ status: true, data: invoice });
  } catch (err) {
    console.error('[invoice.getBySource]', err.message);
    const code = err.message.includes('not found') ? 404 : 500;
    return res.status(code).json({ status: false, message: err.message });
  }
};

// GET /tenants/:tenantId/invoices/:id
const getById = async (req, res) => {
  try {
    const { tenantId, id } = req.params;
    const invoice = await service.getInvoice(Number(id), Number(tenantId));
    return res.status(200).json({ status: true, data: invoice });
  } catch (err) {
    console.error('[invoice.getById]', err.message);
    const code = err.message.includes('not found') ? 404 : 500;
    return res.status(code).json({ status: false, message: err.message });
  }
};

// POST /tenants/:tenantId/invoices/:id/resend
const resend = async (req, res) => {
  try {
    const { email , tenantId, id } = req.body;

    const result = await service.resendInvoice(Number(id), Number(tenantId), email || null);
    return res.status(200).json({ status: true, message: 'Invoice resent successfully', data: result });
  } catch (err) {
    console.error('[invoice.resend]', err.message);
    const code = err.message.includes('not found') ? 404 : 500;
    return res.status(code).json({ status: false, message: err.message });
  }
};

// PATCH /tenants/:tenantId/invoices/:id/status
const updateStatus = async (req, res) => {
  try {
    const { status , tenantId , id } = req.body;

    if (!status) {
      return res.status(400).json({ status: false, message: 'status is required' });
    }

    const invoice = await service.updateInvoiceStatus(Number(id), Number(tenantId), status);
    return res.status(200).json({ status: true, message: 'Invoice status updated', data: invoice });
  } catch (err) {
    console.error('[invoice.updateStatus]', err.message);
    const code = err.message.includes('not found') ? 404 : err.message.includes('Invalid') ? 400 : 500;
    return res.status(code).json({ status: false, message: err.message });
  }
};

// GET /tenants/:tenantId/invoices/:id/download
const download = async (req, res) => {
  try {
    const { tenantId, id } = req.params;
    const invoice = await service.getInvoice(Number(id), Number(tenantId));

    if (!invoice.grovit_url) {
      return res.status(404).json({ status: false, message: 'PDF not yet generated for this invoice' });
    }

    return res.status(200).json({
      status: true,
      data: {
        invoiceNumber: invoice.invoice_number,
        url:           invoice.grovit_url,
        fileName:      invoice.grovit_file_name,
      },
    });
  } catch (err) {
    console.error('[invoice.download]', err.message);
    const code = err.message.includes('not found') ? 404 : 500;
    return res.status(code).json({ status: false, message: err.message });
  }
};

module.exports = { generate, list, getBySource, getById, resend, updateStatus, download };