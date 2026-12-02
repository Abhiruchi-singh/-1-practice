function pick(obj, ...keys) {
  if (!obj || typeof obj !== 'object') return null;
  for (const key of keys) {
    const value = obj[key];
    if (value != null && value !== '') return value;
  }
  return null;
}

function toImageSrc(imageUrl, base64) {
  if (imageUrl) return String(imageUrl);
  if (!base64) return null;
  const raw = String(base64).trim();
  if (!raw) return null;
  return raw.startsWith('data:') ? raw : `data:image/png;base64,${raw}`;
}

/** Resolves the best URL to display or download a QR image. */
export function getQrImageUrl(row) {
  if (!row) return null;
  return (
    row.imageSrc
    || row.qrCode
    || row.qrLink
    || null
  );
}

/**
 * Normalizes a single QR code record from GET list or POST create responses.
 * Primary B2B API shape:
 * { id, tenant_id, qr_code, qr_type, source_value, qr_link, status, created_on }
 */
export function normalizeQrCodeRow(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null;

  const qrCode = pick(raw, 'qr_code', 'qrCode');
  const qrLink = pick(raw, 'qr_link', 'qrLink');
  const imageUrl = pick(
    raw,
    'qr_code',
    'qrCode',
    'qr_link',
    'qrLink',
    'qrImageUrl',
    'qr_image_url',
    'imageUrl',
    'image_url',
    'qrCodeUrl',
    'qr_code_url',
    'qrImage',
    'qr_image',
  );
  const base64 = pick(raw, 'qrCodeBase64', 'qr_code_base64', 'base64', 'qrBase64', 'qr_base64');
  const imageSrc = toImageSrc(imageUrl, base64) || qrCode || qrLink;

  return {
    id: pick(raw, 'id', 'qrCodeId', 'qr_code_id', 'uuid') ?? `qr-${index}`,
    tenantId: pick(raw, 'tenantId', 'tenant_id'),
    qrType: pick(raw, 'qrType', 'qr_type', 'type') || 'CATALOG',
    qrCode,
    qrLink,
    sourceValue: pick(raw, 'sourceValue', 'source_value'),
    whatsappNumber: pick(raw, 'whatsappNumber', 'whatsapp_number', 'phoneNumber', 'phone_number'),
    marketingId: pick(raw, 'marketingId', 'marketing_id', 'userid', 'userId'),
    imageSrc,
    deepLink: pick(raw, 'deepLinkUrl', 'deep_link_url', 'deepLink', 'deep_link', 'waLink', 'wa_link'),
    prefilledMessage: pick(raw, 'prefilledMessage', 'prefilled_message', 'message'),
    code: pick(raw, 'code'),
    status: pick(raw, 'status'),
    startDateTime: pick(raw, 'startDateTime', 'start_datetime', 'startDate', 'start_date'),
    endDateTime: pick(raw, 'endDateTime', 'end_datetime', 'endDate', 'end_date'),
    validityStatus: pick(raw, 'validityStatus', 'validity_status'),
    scanCount: pick(raw, 'scanCount', 'scan_count'),
    lastScannedOn: pick(raw, 'lastScannedOn', 'last_scanned_on'),
    targetValue: pick(raw, 'targetValue', 'target_value'),
    qrToken: pick(raw, 'qrToken', 'qr_token'),
    createdAt: pick(raw, 'createdAt', 'created_at', 'createdOn', 'created_on', 'indate'),
    raw,
  };
}

export function normalizeQrCodeList(data) {
  if (Array.isArray(data)) {
    return data.map((row, index) => normalizeQrCodeRow(row, index)).filter(Boolean);
  }

  if (data && typeof data === 'object') {
    const nested = pick(data, 'qrCodes', 'qr_codes', 'items', 'list', 'records');
    if (Array.isArray(nested)) {
      return nested.map((row, index) => normalizeQrCodeRow(row, index)).filter(Boolean);
    }

    const single = normalizeQrCodeRow(data, 0);
    return single ? [single] : [];
  }

  return [];
}

export function normalizeQrCodeCreateResponse(data) {
  if (!data) return null;
  if (Array.isArray(data)) {
    return normalizeQrCodeList(data)[0] ?? null;
  }
  return normalizeQrCodeRow(data, 0);
}
