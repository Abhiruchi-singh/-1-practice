/** Display & pricing helpers for checkServiceAccess API responses */

/**
 * @param {string|null|undefined} planName
 */
export function formatServicePlanLabel(planName) {
  if (!planName) return null;
  const s = String(planName).trim();
  if (!s) return null;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * @param {number|string|null|undefined} amount
 * @param {string} [currency='INR']
 */
export function formatServiceMoney(amount, currency = 'INR') {
  const n = Number(amount);
  if (!Number.isFinite(n) || n < 0) return null;
  if (n === 0) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: currency || 'INR',
        maximumFractionDigits: 0,
      }).format(0);
    } catch {
      return `${currency} 0`;
    }
  }
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n);
  } catch {
    return `${currency} ${n}`;
  }
}

/**
 * Match a quantity to the correct bulk pricing slab.
 * @param {Array<{ minQty?: number, maxQty?: number|null, unitPrice?: number, label?: string, currency?: string }>|undefined} bulkOptions
 * @param {number} quantity — 1-based ordinal (e.g. campaign #15 or message #27)
 */
export function findBulkPricingSlab(bulkOptions, quantity) {
  if (!Array.isArray(bulkOptions) || bulkOptions.length === 0) return null;
  const q = Number(quantity);
  if (!Number.isFinite(q) || q < 1) return null;

  const sorted = [...bulkOptions].sort(
    (a, b) => Number(a.minQty ?? 0) - Number(b.minQty ?? 0),
  );

  for (const opt of sorted) {
    const min = Number(opt.minQty ?? 1);
    const max = opt.maxQty == null ? Infinity : Number(opt.maxQty);
    if (q >= min && q <= max) return opt;
  }

  return sorted[sorted.length - 1] ?? null;
}

/**
 * @param {object|null|undefined} access
 * @returns {'allowed'|'exceeded'|'unlimited'|'unknown'}
 */
export function getServiceAccessTone(access) {
  if (!access) return 'unknown';
  if (access.isUnlimited || access.freeLimit === -1) return 'unlimited';
  const status = String(access.status || '').toUpperCase();
  if (status === 'ALLOWED' || status === 'OK' || status === 'GRANTED') return 'allowed';
  if (status === 'EXCEEDED' || status === 'DENIED') return 'exceeded';
  return 'unknown';
}

/**
 * Campaign launch billing: first `freeLimit` campaigns per cycle are free;
 * each campaign after that is charged at the slab rate for its 1-based ordinal number.
 *
 * Example: freeLimit 5, currentUsage 14 → next campaign is #15 → slab 6–20 @ ₹29.
 *
 * @param {object|null|undefined} access — checkServiceAccess data for serviceCode "campaigns"
 * @param {number} [requestedQty=1]
 */
export function computeCampaignLaunchBilling(access, requestedQty = 1) {
  if (!access) return null;

  const currency = access.addonPricing?.currency ?? 'INR';
  const qty = Math.max(1, Number(requestedQty) || 1);

  if (access.isUnlimited || access.freeLimit === -1) {
    return {
      kind: 'campaign',
      included: true,
      launchCost: 0,
      currency,
      freeLimit: -1,
      currentUsage: Number(access.currentUsage ?? 0),
      requestedQty: qty,
      paidUnits: 0,
    };
  }

  const freeLimit = Number(access.freeLimit ?? access.totalAllowed ?? 0);
  const currentUsage = Number(access.currentUsage ?? 0);
  const bulkOptions = access.addonPricing?.bulkOptions;
  const fallbackUnitPrice = Number(access.addonPricing?.unitPrice ?? 0);

  let launchCost = 0;
  /** @type {Array<{ campaignNumber: number, unitPrice: number, slab: object|null }>} */
  const paidItems = [];

  for (let i = 1; i <= qty; i += 1) {
    const campaignNumber = currentUsage + i;
    if (campaignNumber > freeLimit) {
      const slab =
        findBulkPricingSlab(bulkOptions, campaignNumber) ??
        (fallbackUnitPrice > 0 ? { unitPrice: fallbackUnitPrice, label: null } : null);
      const unitPrice = Number(slab?.unitPrice ?? fallbackUnitPrice) || 0;
      launchCost += unitPrice;
      paidItems.push({ campaignNumber, unitPrice, slab });
    }
  }

  const included = paidItems.length === 0;
  const nextCampaignNumber = currentUsage + qty;
  const pricingSlab = included
    ? null
    : paidItems[paidItems.length - 1]?.slab ??
      findBulkPricingSlab(bulkOptions, nextCampaignNumber);

  return {
    kind: 'campaign',
    included,
    launchCost,
    currency,
    freeLimit,
    currentUsage,
    requestedQty: qty,
    nextCampaignNumber,
    freeRemaining: Math.max(0, freeLimit - currentUsage),
    paidUnits: paidItems.length,
    unitPrice: pricingSlab?.unitPrice ?? (included ? 0 : fallbackUnitPrice),
    slabLabel: pricingSlab?.label ?? null,
    pricingSlab,
    paidItems,
  };
}

/**
 * Message billing for this campaign send: messages within the free allowance cost ₹0;
 * each message above the allowance is priced by its 1-based ordinal slab.
 *
 * @param {object|null|undefined} access — checkServiceAccess data for serviceCode "messages"
 * @param {number} requestedQty — recipient / message count
 */
export function computeMessageLaunchBilling(access, requestedQty = 0) {
  if (!access) return null;

  const qty = Math.max(0, Number(requestedQty) || 0);
  if (qty === 0) {
    return { kind: 'message', skipped: true, requestedQty: 0 };
  }

  const currency = access.addonPricing?.currency ?? 'INR';

  if (access.isUnlimited || access.freeLimit === -1) {
    return {
      kind: 'message',
      included: true,
      messageCost: 0,
      currency,
      requestedQty: qty,
      currentUsage: Number(access.currentUsage ?? 0),
      freeLimit: -1,
    };
  }

  const freeLimit = Number(access.totalAllowed ?? access.freeLimit ?? 0);
  const currentUsage = Number(access.currentUsage ?? 0);
  const bulkOptions = access.addonPricing?.bulkOptions;
  const fallbackUnitPrice = Number(access.addonPricing?.unitPrice ?? 0);
  const status = String(access.status || '').toUpperCase();

  if (status === 'ALLOWED') {
    const remainingAfter =
      access.remainingUnits != null
        ? Math.max(0, Number(access.remainingUnits) - qty)
        : Math.max(0, freeLimit - currentUsage - qty);

    return {
      kind: 'message',
      included: true,
      messageCost: 0,
      currency,
      requestedQty: qty,
      freeLimit,
      currentUsage,
      freeRemaining:
        access.remainingUnits != null
          ? Number(access.remainingUnits)
          : Math.max(0, freeLimit - currentUsage),
      remainingAfter,
      projectedUsage: currentUsage + qty,
    };
  }

  const freeRemaining = Math.max(0, freeLimit - currentUsage);
  const freeApplied = Math.min(qty, freeRemaining);
  const paidMessages = qty - freeApplied;

  let messageCost = 0;
  /** @type {Array<{ messageNumber: number, unitPrice: number, slab: object|null }>} */
  const paidItems = [];

  for (let i = 1; i <= paidMessages; i += 1) {
    const messageNumber = currentUsage + freeApplied + i;
    const slab =
      findBulkPricingSlab(bulkOptions, messageNumber) ??
      (fallbackUnitPrice > 0 ? { unitPrice: fallbackUnitPrice, label: null } : null);
    const unitPrice = Number(slab?.unitPrice ?? fallbackUnitPrice) || 0;
    messageCost += unitPrice;
    paidItems.push({ messageNumber, unitPrice, slab });
  }

  const projectedUsage = currentUsage + qty;
  const pricingSlab =
    paidItems.length > 0
      ? paidItems[paidItems.length - 1]?.slab ??
        findBulkPricingSlab(bulkOptions, projectedUsage)
      : null;

  return {
    kind: 'message',
    included: paidMessages === 0,
    messageCost,
    currency,
    requestedQty: qty,
    freeLimit,
    currentUsage,
    freeApplied,
    paidMessages,
    freeRemaining,
    projectedUsage,
    unitPrice: pricingSlab?.unitPrice ?? fallbackUnitPrice,
    slabLabel: pricingSlab?.label ?? null,
    pricingSlab,
    paidItems,
  };
}

/**
 * @param {ReturnType<typeof computeCampaignLaunchBilling>} billing
 */
export function formatCampaignBillingSummary(billing) {
  if (!billing) return '';
  if (billing.included) {
    if (billing.freeLimit === -1) return 'Unlimited campaigns on your plan';
    const left = Math.max(0, billing.freeRemaining - billing.requestedQty);
    return `${billing.currentUsage} of ${billing.freeLimit} free campaigns used · ${left} free left after this launch`;
  }
  return `${billing.currentUsage} of ${billing.freeLimit} free campaigns used · you are on paid campaign #${billing.nextCampaignNumber}`;
}

/**
 * @param {ReturnType<typeof computeCampaignLaunchBilling>} billing
 */
export function formatCampaignCostLine(billing) {
  if (!billing || billing.included) {
    return { primary: 'No extra campaign fee', secondary: null };
  }
  const unit = formatServiceMoney(billing.unitPrice, billing.currency);
  const total = formatServiceMoney(billing.launchCost, billing.currency);
  const slab = billing.slabLabel ? ` (${billing.slabLabel})` : '';
  return {
    primary: total ? `Estimated add-on: ${total}` : 'Add-on pricing applies',
    secondary: unit
      ? `Rate: ${unit} per campaign${slab} · ${billing.paidUnits} paid campaign${billing.paidUnits !== 1 ? 's' : ''} in this launch`
      : null,
  };
}

/**
 * @param {ReturnType<typeof computeMessageLaunchBilling>} billing
 */
export function formatMessageBillingSummary(billing) {
  if (!billing || billing.skipped) return '';
  if (billing.freeLimit === -1) return `${billing.requestedQty} message(s) · unlimited plan`;
  if (billing.included) {
    return `${billing.requestedQty} message(s) · ${billing.currentUsage} of ${billing.freeLimit} used this cycle · ${billing.remainingAfter ?? 0} free left after send`;
  }
  if (billing.freeApplied > 0) {
    return `${billing.freeApplied} included · ${billing.paidMessages} paid message(s) above your free allowance`;
  }
  return `${billing.paidMessages} paid message(s) · ${billing.currentUsage} of ${billing.freeLimit} already used this cycle`;
}

/**
 * @param {ReturnType<typeof computeMessageLaunchBilling>} billing
 */
export function formatMessageCostLine(billing) {
  if (!billing || billing.skipped) {
    return { primary: null, secondary: null };
  }
  if (billing.included) {
    return { primary: 'No extra message fee', secondary: 'Covered by your plan allowance' };
  }
  const total = formatServiceMoney(billing.messageCost, billing.currency);
  const unit = formatServiceMoney(billing.unitPrice, billing.currency);
  const slab = billing.slabLabel ? ` (${billing.slabLabel})` : '';
  return {
    primary: total ? `Estimated message fee: ${total}` : 'Add-on message pricing applies',
    secondary: unit
      ? `Rate: ${unit} per message${slab} · ${billing.paidMessages} message${billing.paidMessages !== 1 ? 's' : ''} above allowance`
      : null,
  };
}
