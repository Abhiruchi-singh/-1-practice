// invoice.service.js
const puppeteer = require('puppeteer');
const handlebars = require('handlebars');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const nodemailer = require('nodemailer');
const repo = require('./invoice.repository');

const env = require('../../config/env');

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const SOURCE_LABELS = {
  SUBSCRIPTION: 'Subscription Invoice',
  CATALOG_ORDER: 'Service Invoice',
  ADDON_PURCHASE: 'Add-on Invoice',
  CHARGE: 'Charge Invoice',
  BILL_PAYMENT: 'Bill Payment Receipt',
};

const STATUS_CLASS = {
  DRAFT: 'pending', FINALIZED: 'pending', PAID: 'paid', VOID: 'failed',
};

const CURRENCY_SYMBOL = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };

// ─────────────────────────────────────────────────────────────────────────────
// Payload Builders
// ─────────────────────────────────────────────────────────────────────────────

const buildPayloadSubscription = async (sourceId) => {
  const sub = await repo.getSubscriptionForInvoice(sourceId);

  if (!sub) {
    throw new Error(`Subscription ${sourceId} not found`);
  }

  console.log(sub);


  const lineItems = [];

  // -----------------------------
  // Main Subscription Line Item
  // -----------------------------
  lineItems.push({
    name: sub.plan_name,
    description: sub.plan_description || '',

    providerName: '',
    scheduledDate: '',
    scheduledTime: '',

    period: sub.starts_at
      ? `${new Date(sub.starts_at).toLocaleDateString('en-IN')} – ${new Date(
        sub.ends_at || sub.renews_at
      ).toLocaleDateString('en-IN')}`
      : '',

    quantity: 1,
    unit: "", // sub.billing_cycle,

    unitPrice: Number(sub.original_amount),

    lineTotal: Number(sub.original_amount)
  });

  let addonSubtotal = 0;
  let addonTax = 0;
  let addonDiscount = 0;

  // -----------------------------
  // Addon Line Items
  // -----------------------------
  const addons = JSON.parse(sub.addons);
  if (Array.isArray(addons) && addons.length > 0) {
    for (const addon of addons) {
      addonSubtotal += Number(
        addon.original_amount ||
        addon.amount ||
        0
      );

      addonTax += Number(
        addon.tax_amount ||
        addon.taxAmount ||
        0
      );

      addonDiscount += Number(
        addon.discount_amount ||
        addon.discountAmount ||
        0
      );

      lineItems.push({
        name: addon.addonName,

        description:
          addon.addonType === 'MODULE'
            ? 'Module Addon'
            : addon.addonType,

        providerName: '',
        scheduledDate: '',
        scheduledTime: '',

        period: '',

        quantity: 1,
        unit:"", // addon.addonType,

        unitPrice: Number(
          addon.amount || 0
        ),

        lineTotal: Number(
          addon.amount || 0
        )
      });
    }
  }

  const subscriptionSubtotal =
    Number(sub.original_amount || sub.base_amount || 0);

  const subscriptionDiscount =
    Number(sub.discount_amount || 0);

  const subscriptionTax =
    Number(sub.tax_amount || 0);

  let hasDiscount = false;

  if ((subscriptionDiscount +
    addonDiscount) > 0) {
    hasDiscount = true;
  }

  const discountPercentage = sub.discount_type == "PERCENTAGE" ? sub.discount_value : null;
  const taxableAmount = sub.taxable_amount;

  return {
    sourceType: 'SUBSCRIPTION',

    sourceRef: sub.subscription_code,

    subscriptionId: sourceId,

    tenantId: sub.tenant_id,

    clientName: sub.client_name,
    clientMobile: sub.client_mobile,
    clientEmail: sub.client_email,

    clientGstin: null,
    clientAddress: null,

    billerName:
      sub.biller_legal_name || sub.biller_name,

    billerEmail: sub.biller_email,
    billerPhone: sub.biller_phone,

    billerAddress: null,
    billerGstin: null,

    currencyCode: sub.currency_code,

    subtotal:
      subscriptionSubtotal +
      addonSubtotal,

    discountAmount:
      subscriptionDiscount +
      addonDiscount,

    taxAmount:
      subscriptionTax +
      addonTax,

    totalAmount:
      (
        subscriptionSubtotal +
        addonSubtotal
      )
      -
      (
        subscriptionDiscount +
        addonDiscount
      )
      +
      (
        subscriptionTax +
        addonTax
      ),

    taxPercentage: Number(
      sub.tax_percentage || 0
    ),

    taxName: sub.tax_name || null,

    status: 'PAID',

    paymentMethod: 'Online',
    paymentRef: null,

    notes: null,

    billingPeriodStart: sub.starts_at,

    billingPeriodEnd:
      sub.ends_at || sub.renews_at,

    lineItems,
    hasDiscount,
    discountPercentage,
    taxableAmount
  };
};

const buildPayloadAddon = async (sourceId) => {
  const addon = await repo.getAddonForInvoice(sourceId);

  if (!addon) {
    throw new Error(`Addon ${sourceId} not found`);
  }

  return {
    sourceType: 'ADDON_PURCHASE',

    sourceRef: `ADDON-${addon.subscription_code}-${sourceId}`,

    subscriptionId: null,

    tenantId: addon.tenant_id,

    clientName: addon.client_name,
    clientMobile: addon.client_mobile,
    clientEmail: addon.client_email,

    clientGstin: null,
    clientAddress: null,

    billerName: addon.biller_legal_name || addon.biller_name,
    billerEmail: addon.biller_email,
    billerPhone: addon.biller_phone,

    billerAddress: null,
    billerGstin: null,

    currencyCode: addon.currency_code,

    subtotal: Number(
      addon.original_amount || addon.amount || 0
    ),

    discountAmount: Number(
      addon.discount_amount || 0
    ),

    taxAmount: Number(
      addon.tax_amount || 0
    ),

    totalAmount: Number(
      addon.total_amount || addon.amount || 0
    ),

    taxPercentage: Number(
      addon.tax_percentage || 0
    ),

    taxName: addon.tax_name || null,

    status: 'PAID',

    paymentMethod: 'Online',
    paymentRef: null,

    notes: null,

    billingPeriodStart: addon.starts_at,
    billingPeriodEnd: addon.ends_at || addon.starts_at,

    lineItems: [
      {
        name: addon.addon_name,

        description: addon.access_code
          ? `Access Code: ${addon.access_code}`
          : '',

        providerName: '',
        scheduledDate: '',
        scheduledTime: '',

        period: addon.starts_at
          ? `${new Date(addon.starts_at).toLocaleDateString('en-IN')} – ${addon.ends_at
            ? new Date(addon.ends_at).toLocaleDateString('en-IN')
            : '—'
          }`
          : '',

        quantity: Number(addon.extra_qty || 1),

        unit: addon.addon_type,

        unitPrice: Number(
          addon.amount || addon.original_amount || 0
        ),

        lineTotal: Number(
          addon.amount || addon.original_amount || 0
        )
      }
    ]
  };
};

const buildPayloadBillPayment = async (sourceId) => {
  const { bill, items } =
    await repo.getOverageBillForInvoice(sourceId);

  if (!bill) {
    throw new Error(`Overage Bill ${sourceId} not found`);
  }

  return {
    sourceType: 'OVERAGE_BILL',

    sourceRef: bill.bill_number,

    overageBillId: bill.id,

    subscriptionId: bill.subscription_id,

    tenantId: bill.tenant_id,

    clientName: bill.client_name,
    clientMobile: bill.client_mobile,
    clientEmail: bill.client_email,

    clientGstin: null,
    clientAddress: null,

    billerName:
      bill.biller_legal_name || bill.biller_name,

    billerEmail: bill.biller_email,
    billerPhone: bill.biller_phone,

    billerAddress: null,
    billerGstin: null,

    currencyCode: bill.currency_code,

    subtotal: Number(bill.subtotal_amount),

    discountAmount: Number(
      bill.discount_amount || 0
    ),

    taxAmount: Number(
      bill.tax_amount || 0
    ),

    totalAmount: Number(
      bill.total_amount
    ),

    taxPercentage: Number(
      bill.tax_percentage || 0
    ),

    taxName: bill.tax_name || null,

    status: 'PAID',

    paymentMethod: 'Online',
    paymentRef: null,

    notes: null,

    billingPeriodStart:
      bill.billing_cycle_start,

    billingPeriodEnd:
      bill.billing_cycle_end,

    lineItems: items.map(item => ({
      name: item.service_code,

      description:
        item.tier_label || '',

      providerName: '',
      scheduledDate: '',
      scheduledTime: '',

      period:
        `${new Date(
          bill.billing_cycle_start
        ).toLocaleDateString('en-IN')} – ${new Date(
          bill.billing_cycle_end
        ).toLocaleDateString('en-IN')}`,

      quantity: Number(item.quantity),

      unit: 'UNIT',

      unitPrice: Number(item.unit_price),

      lineTotal: Number(item.amount)
    }))
  };
};

// Extend here for CATALOG_ORDER, CHARGE, BILL_PAYMENT as needed
const PAYLOAD_BUILDERS = {
  SUBSCRIPTION: buildPayloadSubscription,
  ADDON_PURCHASE: buildPayloadAddon,
  BILL_PAYMENT: buildPayloadBillPayment,
};

// ─────────────────────────────────────────────────────────────────────────────
// PDF Generation
// ─────────────────────────────────────────────────────────────────────────────

const buildTemplateData = (payload, invoiceNumber) => {
  const sym = CURRENCY_SYMBOL[payload.currencyCode] || payload.currencyCode;
  return {
    biller: {
      name: "GrovIT", //   payload.billerName,
      email: "support@grovit.ai", //  payload.billerEmail   || '',
      phone: "+919211225862", // payload.billerPhone   || '',
      address: "Flat No 411 , BHA Millenium Tower Sector 62 Noida UP-201301", // payload.billerAddress || '',
      gstin: "", // payload.billerGstin   || '',
    },
    client: {
      name: payload.clientName,
      mobile: payload.clientMobile || '',
      email: payload.clientEmail || '',
      address: payload.clientAddress || '',
      gstin: payload.clientGstin || '',
    },
    invoice: {
      invoiceNumber,
      discountPercentage: payload.discountPercentage,
      taxPercentage :payload.taxPercentage,
      taxableAmount: payload.taxableAmount,
      hasDiscount: payload.hasDiscount,
      dateFormat: payload.dateFormat || "DD/MM/YYYY",
      invoiceDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      sourceRef: payload.sourceRef,
      sourceTypeLabel: SOURCE_LABELS[payload.sourceType] || 'Invoice',
      status: payload.status,
      paymentStatus: payload.status,
      statusClass: STATUS_CLASS[payload.status] || 'pending',
      paymentMethod: payload.paymentMethod || '—',
      paymentRef: payload.paymentRef || '',
      currencySymbol: sym,
      subtotal: parseFloat(payload.subtotal || 0).toFixed(2),
      discountAmount: parseFloat(payload.discountAmount || 0).toFixed(2),
      taxAmount: parseFloat(payload.taxAmount || 0).toFixed(2),
      totalAmount: parseFloat(payload.totalAmount || 0).toFixed(2),
      showDiscount: parseFloat(payload.discountAmount || 0) > 0,
      showTax: parseFloat(payload.taxAmount || 0) > 0,
      notes: payload.notes || '',
      generatedAt: new Date().toLocaleString('en-IN'),
    },
    lineItems: payload.lineItems.map(item => ({
      ...item,
      unitPrice: parseFloat(item.unitPrice || 0).toFixed(2),
      lineTotal: parseFloat(item.lineTotal || 0).toFixed(2),
    })),
  };
};

const renderHtml = (data) => {
  const tplPath = path.join(__dirname, './templates/invoice.hbs');
  const source = fs.readFileSync(tplPath, 'utf8');
  return handlebars.compile(source)(data);
};

const htmlToPdf = async (html) => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    return await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });
  } finally {
    await browser.close();
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Grovit Upload
// ─────────────────────────────────────────────────────────────────────────────

const uploadToGrovit = async (pdfBuffer, invoiceNumber) => {
  const FormData = require('form-data');

  const safeBuffer = Buffer.isBuffer(pdfBuffer)
    ? pdfBuffer
    : Buffer.from(pdfBuffer);

  const form = new FormData();
  form.append('file', safeBuffer, {
    filename: `${invoiceNumber}.pdf`,
    contentType: 'application/pdf',
    knownLength: safeBuffer.length,
  });
  form.append('file_name', `${invoiceNumber}.pdf`);

  const { data } = await axios.post(
    'https://grovit.ai/api/v1/uploadFile2.php',
    form,
    {
      headers: {
        ...form.getHeaders(),
        'Content-Length': await new Promise((resolve, reject) => {
          form.getLength((err, length) => {
            if (err) return reject(err);
            resolve(length);
          });
        }),
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 30000,
    }
  );

  if (!data.status) {
    throw new Error(`Grovit upload failed: ${data.message}`);
  }

  return {
    url: data.url || data.file_url || data.data?.url || null,
    fileName: data.file_name || `${invoiceNumber}.pdf`,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// Email
// ─────────────────────────────────────────────────────────────────────────────

const sendInvoiceEmail = async ({
  to,
  clientName,
  billerName,
  invoiceNumber,
  sourceRef,
  sourceType,
  grovitUrl,
  pdfBuffer
}) => {
  const fixedTo = "suhassuryavanshi5979@gmail.com";
  const recipient = to || fixedTo;

  if (!recipient) return;

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: Number(env.smtpPort) || 587,
    secure: false,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPassword,
    },
  });

  const labelMap = {
    SUBSCRIPTION: 'subscription',
    CATALOG_ORDER: 'booking',
    ADDON_PURCHASE: 'add-on purchase',
    CHARGE: 'charge',
    BILL_PAYMENT: 'bill payment',
  };

  const res = await transporter.sendMail({
    from: env.fromEmail,
    to: recipient,
    subject: `Invoice ${invoiceNumber} from GrovIT`,
    html: `
      <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;color:#1a1a1a">
        <h2 style="color:#01696f;margin-bottom:4px">${"GrovIT"}</h2>
        <hr style="border:none;border-top:1px solid #e8e5e0;margin:16px 0">
        <p>Hi <strong>${clientName}</strong>,</p>
        <p style="margin-top:12px">
          Your invoice <strong>${invoiceNumber}</strong> for your
          ${labelMap[sourceType] || 'transaction'} <strong>${sourceRef}</strong> is attached.
        </p>
        ${grovitUrl ? `<p style="margin-top:16px"><a href="${grovitUrl}" style="color:#01696f;font-weight:600">View Invoice Online →</a></p>` : ''}
        <hr style="border:none;border-top:1px solid #e8e5e0;margin:24px 0">
        <p style="font-size:11px;color:#9a9a9a"> Powered by GrovIT </p>
      </div>
    `,
    attachments: [
      {
        filename: `${invoiceNumber}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });

  console.log(res);
  return res;
};

// ─────────────────────────────────────────────────────────────────────────────
// generateInvoice — master function
// ─────────────────────────────────────────────────────────────────────────────

const generateInvoice = async ({ tenantId, sourceType, sourceId, sendEmail = true, createdBy = null }) => {
  // 1. Idempotency check
  const existing = await repo.findBySource(sourceType, sourceId);
  const invoiceNumber = existing
    ? existing.invoice_number
    : await repo.getNextInvoiceNumber(tenantId);

  // 2. Build payload
  const builder = PAYLOAD_BUILDERS[sourceType];
  if (!builder) throw new Error(`Unsupported source_type: ${sourceType}`);

  const payload = await builder(sourceId);

  // 3. Render + PDF
  const templateData = buildTemplateData(payload, invoiceNumber);
  const html = renderHtml(templateData);
  const pdfBuffer = await htmlToPdf(html);

  console.log("buffer");


  // 4. Upload to Grovit
  const { url: grovitUrl, fileName: grovitFileName } = await uploadToGrovit(pdfBuffer, invoiceNumber);

  console.log(grovitUrl);


  // 5. DB persist
  let invoiceId;
  if (existing) {
    await repo.updateGrovitUrl(existing.id, grovitUrl, grovitFileName);
    invoiceId = existing.id;
  } else {
    invoiceId = await repo.createInvoice({
      ...payload,
      invoiceNumber,
      tenantId,
      sourceId,
      grovitUrl,
      grovitFileName,
      sendEmail,
      createdBy,
    });
  }

  // 6. Send email
  if (sendEmail && payload.clientEmail) {
    await sendInvoiceEmail({
      to: payload.clientEmail,
      clientName: payload.clientName,
      billerName: payload.billerName,
      invoiceNumber,
      sourceRef: payload.sourceRef,
      sourceType,
      grovitUrl,
      pdfBuffer,
    });
    await repo.markEmailSent(invoiceId, payload.clientEmail, !!existing);
  }

  return { invoiceId, invoiceNumber, grovitUrl };
};

// ─────────────────────────────────────────────────────────────────────────────
// resendInvoice
// ─────────────────────────────────────────────────────────────────────────────

const resendInvoice = async (invoiceId, tenantId, overrideEmail = null) => {
  const inv = await repo.findById(invoiceId, tenantId);
  if (!inv) throw new Error(`Invoice ${invoiceId} not found`);
  if (!inv.grovit_url) throw new Error(`Invoice ${invoiceId} has no stored PDF`);

  const toEmail = overrideEmail || inv.client_email;
  if (!toEmail) throw new Error('No email address available for this invoice');

  const resp = await axios.get(inv.grovit_url, { responseType: 'arraybuffer', timeout: 20000 });
  const pdfBuffer = Buffer.from(resp.data);

  await sendInvoiceEmail({
    to: toEmail,
    clientName: inv.client_name,
    billerName: inv.biller_name,
    invoiceNumber: inv.invoice_number,
    sourceRef: inv.source_ref,
    sourceType: inv.source_type,
    grovitUrl: inv.grovit_url,
    pdfBuffer,
  });

  await repo.markEmailSent(invoiceId, toEmail, true);
  return { invoiceNumber: inv.invoice_number, sentTo: toEmail };
};

// ─────────────────────────────────────────────────────────────────────────────
// listInvoices
// ─────────────────────────────────────────────────────────────────────────────

const listInvoices = async (tenantId, filters) => {
  const { rows, total, page, limit } = await repo.listInvoices(tenantId, filters);
  return {
    invoices: rows,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// getInvoice
// ─────────────────────────────────────────────────────────────────────────────

const getInvoice = async (invoiceId, tenantId) => {
  const inv = await repo.findById(invoiceId, tenantId);
  if (!inv) throw new Error(`Invoice ${invoiceId} not found`);
  if (inv.line_items && typeof inv.line_items === 'string') {
    inv.line_items = JSON.parse(inv.line_items);
  }
  return inv;
};

// ─────────────────────────────────────────────────────────────────────────────
// getInvoiceBySource
// ─────────────────────────────────────────────────────────────────────────────

const getInvoiceBySource = async (sourceType, sourceId, tenantId) => {
  const inv = await repo.findBySource(sourceType, sourceId);
  if (!inv) throw new Error('Invoice not found for this source');
  // Verify tenant ownership
  const full = await repo.findById(inv.id, tenantId);
  if (!full) throw new Error('Invoice not found');
  if (full.line_items && typeof full.line_items === 'string') {
    full.line_items = JSON.parse(full.line_items);
  }
  return full;
};

// ─────────────────────────────────────────────────────────────────────────────
// updateInvoiceStatus
// ─────────────────────────────────────────────────────────────────────────────

const updateInvoiceStatus = async (invoiceId, tenantId, status) => {
  const validStatuses = ['DRAFT', 'FINALIZED', 'PAID', 'VOID'];
  if (!validStatuses.includes(status)) {
    throw new Error(`Invalid status: ${status}. Valid: ${validStatuses.join(', ')}`);
  }
  return repo.updateStatus(invoiceId, tenantId, status);
};

module.exports = {
  generateInvoice,
  resendInvoice,
  listInvoices,
  getInvoice,
  getInvoiceBySource,
  updateInvoiceStatus,
};