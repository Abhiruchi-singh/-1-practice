export function entityId(item) {
  if (!item) return null;
  return item.id ?? item.serviceId ?? item.providerId ?? item.variantId ?? null;
}

export function entityName(item) {
  if (!item) return '—';
  return item.name ?? item.service_name ?? item.serviceName ?? '—';
}

export function entityDescription(item) {
  return String(item?.description ?? '').trim();
}

export function entityIcon(item) {
  return item?.icon ?? item?.profileImage ?? item?.profile_image ?? '';
}

export function entityStatus(item) {
  return item?.status ?? 'ACTIVE';
}

export function getServiceParentId(service) {
  const parentId = service?.parentId ?? service?.parent_id;
  if (parentId == null || parentId === '' || parentId === 'null' || parentId === 0) return null;
  return String(parentId);
}

export function isTopLevelService(service) {
  return getServiceParentId(service) == null;
}

export function getServiceMode(service) {
  return String(service?.mode ?? service?.catalog_mode ?? '').toUpperCase();
}

export function isOrgService(service) {
  return getServiceMode(service) === 'ORG';
}

export function isSoloService(service) {
  return getServiceMode(service) === 'SOLO';
}

export function providerIdFromVariant(variant) {
  const id = variant?.providerId ?? variant?.provider_id;
  if (id == null || id === '') return null;
  return String(id);
}

/** Solo variants only — no providerId on the parent service direct path. */
export function isSoloVariant(variant) {
  return !providerIdFromVariant(variant);
}

/** Layer 2 path: locked once sub-services, providers, or solo variants exist on the parent service. */
export function getServiceLayerKind({ subServices = [], variants = [], providers = [] } = {}) {
  if (subServices.length > 0) return 'subservices';
  if (providers.length > 0) return 'providers';
  const soloVariants = variants.filter(isSoloVariant);
  if (soloVariants.length > 0) return 'variants';
  return null;
}

export function isChildOfService(service, parentServiceId) {
  if (!parentServiceId) return false;
  return getServiceParentId(service) === String(parentServiceId);
}

export function mergeServicesById(services = []) {
  const map = new Map();
  for (const s of services) {
    const id = entityId(s);
    if (id != null) map.set(String(id), s);
  }
  return Array.from(map.values());
}

export function matchesSearch(item, query) {
  if (!query) return true;
  const lower = query.toLowerCase();
  const name = entityName(item).toLowerCase();
  const desc = entityDescription(item).toLowerCase();
  const ext = String(item?.externalId ?? item?.external_id ?? '').toLowerCase();
  return name.includes(lower) || desc.includes(lower) || ext.includes(lower);
}

export function formatPrice(price, currencyCode = 'INR') {
  const v = Number(price || 0);
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  const code = currencyCode || 'INR';
  return `${symbols[code] || `${code} `}${v.toFixed(2)}`;
}

export function formatDuration(minutes, unit) {
  const m = Number(minutes);
  if (!m || m <= 0) return unit ? `— ${unit}` : '—';
  if (unit === 'min' || !unit) {
    if (m < 60) return `${m} min`;
    const hrs = m / 60;
    return Number.isInteger(hrs) ? `${hrs} hr` : `${hrs.toFixed(1)} hrs`;
  }
  return `${m} ${unit}`;
}

function mergeProvidersById(entries) {
  const map = new Map();
  for (const p of entries) {
    if (!p) continue;
    const id = entityId(p);
    if (id != null) map.set(String(id), p);
  }
  return Array.from(map.values());
}

/** Providers nested on a sub-service record from GET subservices (if API returns them). */
export function providersFromSubServiceRecord(subService, allProviders = []) {
  if (!subService) return [];
  const raw =
    subService.providers ??
    subService.assignedProviders ??
    subService.serviceProviders ??
    subService.providerList ??
    [];
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => {
      if (item && typeof item === 'object') {
        return item.provider ?? item.providerDetails ?? item;
      }
      const id = String(item);
      return allProviders.find((p) => String(entityId(p)) === id);
    })
    .filter(Boolean);
}

/** Providers linked to a sub-service via variants (GET .../services/{id}/variants). */
export function providersFromVariants(variants, allProviders = []) {
  const collected = [];
  for (const v of variants) {
    if (v?.provider && typeof v.provider === 'object') {
      collected.push(v.provider);
      continue;
    }
    const pid = providerIdFromVariant(v);
    if (!pid) continue;
    const full = allProviders.find((p) => String(entityId(p)) === pid);
    if (full) {
      collected.push(full);
    } else {
      collected.push({
        id: pid,
        providerId: pid,
        name: v?.providerName ?? v?.provider_name ?? `Adviser #${pid}`,
      });
    }
  }
  return collected;
}

/** Assignment rows from sub-service payload or POST .../assign response.data */
export function providerIdsFromAssignmentRows(rows = []) {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => {
      if (row == null) return null;
      if (typeof row === 'string' || typeof row === 'number') return String(row);
      const id =
        row.provider_id ??
        row.providerId ??
        row.provider?.id ??
        row.provider?.providerId;
      return id != null ? String(id) : null;
    })
    .filter(Boolean);
}

export function providersFromProviderIds(providerIds = [], allProviders = []) {
  const collected = [];
  for (const pid of providerIds) {
    const full = allProviders.find((p) => String(entityId(p)) === String(pid));
    if (full) collected.push(full);
    else collected.push({ id: pid, providerId: pid, name: `Adviser #${pid}` });
  }
  return collected;
}

export function providerIdsFromSubServiceAssignments(subService) {
  if (!subService) return [];
  const rows =
    subService.providers ??
    subService.providerAssignments ??
    subService.provider_assignments ??
    subService.assignedProviders ??
    subService.assigned_providers ??
    subService.serviceProviders ??
    [];
  return providerIdsFromAssignmentRows(rows);
}

export function extractProvidersForSubService({
  variants = [],
  allProviders = [],
  subService = null,
  assignedProviderIds = [],
}) {
  const assignmentIds = [
    ...providerIdsFromSubServiceAssignments(subService),
    ...assignedProviderIds,
  ];
  return mergeProvidersById([
    ...providersFromSubServiceRecord(subService, allProviders),
    ...providersFromVariants(variants, allProviders),
    ...providersFromProviderIds(assignmentIds, allProviders),
  ]);
}

/** Map UI discount type (FIXED) to product-catalog API (FLAT). */
export function toApiDiscountType(type) {
  if (!type) return null;
  const normalized = String(type).toUpperCase();
  if (normalized === 'FIXED') return 'FLAT';
  return normalized;
}

/** Map product-catalog API discount type (FLAT) to UI form (FIXED). */
export function fromApiDiscountType(type) {
  if (!type) return 'PERCENTAGE';
  const normalized = String(type).toUpperCase();
  if (normalized === 'FLAT') return 'FIXED';
  return normalized;
}
