import React from 'react';
import { Check, ChevronRight, Plus } from 'lucide-react';

function getMainVariants(service) {
  return Array.isArray(service?.variants)
    ? service.variants.filter((pkg) => !pkg.isAddon)
    : [];
}

function PackageRow({
  pkg,
  selected,
  onToggle,
  formatPrice,
  packageTitle,
  currencyFallback,
}) {
  const originalPrice = pkg.listPrice;
  const finalPrice = pkg.effectivePrice ?? pkg.price;
  const hasDiscount =
    originalPrice &&
    finalPrice &&
    Number(originalPrice) > Number(finalPrice);
  const discountLabel = pkg.appliedDiscountLabel || pkg.discountLabel;
  const priceTone = selected ? 'text-[#1d4ed8]' : 'text-[#111827]';

  return (
    <button
      type="button"
      onClick={() => onToggle(pkg)}
      className={[
        'w-full text-left rounded-lg border px-2.5 py-2.5 transition-colors',
        selected
          ? 'border-[#1d4ed8] bg-[#eff6ff]'
          : 'border-[#e8edf2] bg-white hover:border-[#dbeafe] hover:bg-[#fafbfc]',
      ].join(' ')}
    >
      <div className="flex gap-2.5 items-center">
        <span
          className={[
            'w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0',
            selected ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white' : 'border-[#cbd5e1] bg-white',
          ].join(' ')}
          aria-hidden
        >
          {selected ? <Check size={9} strokeWidth={3} /> : null}
        </span>

        <div className="flex-1 min-w-0 flex items-center justify-between gap-3">
          <p
            className={[
              'text-[12px] font-medium leading-snug line-clamp-2 min-w-0',
              selected ? 'text-[#1e40af]' : 'text-[#111827]',
            ].join(' ')}
          >
            {packageTitle(pkg)}
          </p>

          <div className="shrink-0 text-right max-w-[52%]">
            <p
              className={[
                'text-[12px] font-medium tabular-nums leading-tight',
                hasDiscount ? priceTone : selected ? 'text-[#1d4ed8]' : 'text-[#475569]',
              ].join(' ')}
            >
              {formatPrice(finalPrice, pkg.currencyCode, currencyFallback)}
            </p>
            {hasDiscount ? (
              <p className="mt-0.5 flex items-center justify-end gap-1 text-[10px] leading-tight">
                <span className="text-[#94a3b8] line-through tabular-nums whitespace-nowrap">
                  {formatPrice(originalPrice, pkg.currencyCode, currencyFallback)}
                </span>
                {discountLabel ? (
                  <>
                    <span className="text-[#cbd5e1] shrink-0" aria-hidden>·</span>
                    <span className="text-[#059669] font-medium whitespace-nowrap">{discountLabel}</span>
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </button>
  );
}

function AddonRow({
  addon,
  selected,
  disabled,
  onToggle,
  formatPrice,
  currencyFallback,
  t,
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => !disabled && onToggle(addon)}
      className={[
        'w-full text-left rounded-lg border px-2.5 py-2 transition-colors',
        disabled
          ? 'border-[#eef2f6] bg-[#f8fafc] cursor-not-allowed opacity-60'
          : selected
            ? 'border-[#93c5fd] bg-[#eff6ff]'
            : 'border-[#e8edf2] bg-white hover:border-[#dbeafe] hover:bg-[#fafbfc]',
      ].join(' ')}
    >
      <div className="flex items-start gap-2">
        <span
          className={[
            'w-3.5 h-3.5 mt-0.5 rounded border flex items-center justify-center shrink-0',
            disabled
              ? 'border-[#e2e8f0] bg-[#f1f5f9]'
              : selected
                ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                : 'border-[#cbd5e1] bg-white',
          ].join(' ')}
        >
          {selected && !disabled ? <Check size={9} strokeWidth={3} /> : null}
        </span>

        <div className="flex-1 min-w-0 flex items-start justify-between gap-3">
          <span className={`text-[12px] font-normal leading-snug line-clamp-2 min-w-0 ${disabled ? 'text-[#94a3b8]' : 'text-[#374151]'}`}>
            {addon.name || t('booking.manualAddonFallback', `Add-on #${addon.variantId}`)}
          </span>
          <span className={`text-[12px] font-normal tabular-nums shrink-0 leading-snug pt-px ${disabled ? 'text-[#94a3b8]' : selected ? 'text-[#1d4ed8]' : 'text-[#64748b]'}`}>
            +{formatPrice(addon.effectivePrice ?? addon.price, addon.currencyCode, currencyFallback)}
          </span>
        </div>
      </div>
    </button>
  );
}

function ServiceRow({
  service,
  active,
  expanded,
  selectedCount,
  packageCount,
  onSelect,
  t,
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        'w-full text-left flex items-start gap-1.5 px-0.5 py-1.5 border-b border-[#eef2f6] transition-colors',
        active ? 'text-[#1d4ed8] bg-white/50' : 'text-[#111827] hover:bg-[#fafbfc]',
      ].join(' ')}
    >
      <span className={`flex-1 min-w-0 text-[12px] font-medium leading-snug line-clamp-2 ${active ? 'text-[#1e40af]' : 'text-[#374151]'}`}>
        {service.serviceName}
      </span>
      {selectedCount > 0 ? (
        <span className="text-[10px] font-semibold text-[#1d4ed8] bg-[#eff6ff] border border-[#bfdbfe] rounded-full px-1.5 py-0.5 shrink-0 leading-none tabular-nums">
          {selectedCount}
        </span>
      ) : (
        <span className="text-[10px] text-[#94a3b8] shrink-0 tabular-nums leading-none pt-0.5">
          {packageCount}
          {' '}
          {packageCount === 1 ? t('booking.manualPackageSingular') : t('booking.manualPackagePlural')}
        </span>
      )}
      <ChevronRight
        size={13}
        className={[
          'shrink-0 text-[#94a3b8] transition-transform mt-0.5',
          expanded ? 'rotate-90 text-[#1d4ed8]' : '',
        ].join(' ')}
      />
    </button>
  );
}

const ManualBookingCatalogSidebar = ({
  catalogServices,
  selectedServiceId,
  selectedPricingIds,
  selectedAddons,
  onSelectService,
  onTogglePackage,
  onToggleAddon,
  packageKey,
  packageTitle,
  formatPrice,
  currencyFallback,
  t,
}) => {
  if (!catalogServices.length) {
    return (
      <p className="text-[12px] text-[#8696a0] text-center py-8 px-1">
        {t('booking.manualNoServices')}
      </p>
    );
  }

  const selectedIdSet = new Set(
    (Array.isArray(selectedPricingIds) ? selectedPricingIds : []).map(String),
  );
  const hasAnyPackage = selectedIdSet.size > 0;
  const singleService = catalogServices.length === 1;
  const activeService = catalogServices.find((s) => String(s.id) === selectedServiceId);

  const countSelectedForService = (service) =>
    getMainVariants(service).filter((pkg) => selectedIdSet.has(packageKey(pkg))).length;

  return (
    <div className="flex flex-col min-h-0">
      {!singleService ? (
        <div className="shrink-0 mb-1.5">
          {catalogServices.map((service) => {
            const serviceId = String(service.id);
            const isActiveService = selectedServiceId === serviceId;
            const servicePackages = getMainVariants(service);

            return (
              <ServiceRow
                key={serviceId}
                service={service}
                active={isActiveService}
                expanded={isActiveService}
                selectedCount={countSelectedForService(service)}
                packageCount={servicePackages.length}
                onSelect={() => onSelectService(serviceId)}
                t={t}
              />
            );
          })}
        </div>
      ) : activeService ? (
        <p className="shrink-0 text-[12px] font-medium text-[#374151] px-0.5 pb-1.5 border-b border-[#eef2f6] mb-1.5 leading-snug line-clamp-2">
          {activeService.serviceName}
        </p>
      ) : null}

      {catalogServices.map((service) => {
        const serviceId = String(service.id);
        const isActiveService = selectedServiceId === serviceId;
        const isExpanded = isActiveService || singleService;
        const servicePackages = getMainVariants(service);
        const serviceAddons = Array.isArray(service.addons) ? service.addons : [];
        const showAddons = isActiveService && serviceAddons.length > 0;

        if (!isExpanded) return null;

        return (
          <div key={serviceId} className="space-y-1.5">
            {!singleService ? (
              <p className="text-[11px] font-medium text-[#64748b] px-0.5">
                {t('booking.manualSelectPackages', t('booking.manualSelectPackage'))}
              </p>
            ) : null}

            {servicePackages.length === 0 ? (
              <p className="text-[11px] text-[#8696a0] px-0.5">{t('booking.manualNoPackages')}</p>
            ) : (
              <div className="space-y-1.5">
                {servicePackages.map((pkg) => {
                  const key = packageKey(pkg);
                  return (
                    <PackageRow
                      key={key}
                      pkg={pkg}
                      selected={selectedIdSet.has(key)}
                      onToggle={onTogglePackage}
                      formatPrice={formatPrice}
                      packageTitle={packageTitle}
                      currencyFallback={currencyFallback}
                    />
                  );
                })}
              </div>
            )}

            {showAddons ? (
              <div className="pt-3 mt-2 border-t border-[#eef2f6]">
                <p className="pb-2 text-[11px] font-medium text-[#64748b] flex items-center gap-1.5 px-0.5">
                  <Plus size={11} className="opacity-70 shrink-0" />
                  {t('booking.manualCatalogAddons')}
                  <span className="font-normal text-[#94a3b8]">
                    ({t('booking.manualOptional')})
                  </span>
                </p>
                {!hasAnyPackage ? (
                  <p className="px-0.5 pb-2.5 text-[11px] leading-relaxed text-[#94a3b8]">
                    {t('booking.manualAddonsLockedHint')}
                  </p>
                ) : null}
                <div className="space-y-1.5">
                  {serviceAddons.map((addon) => {
                    const key = String(addon.variantId);
                    return (
                      <AddonRow
                        key={key}
                        addon={addon}
                        selected={Boolean(selectedAddons[key])}
                        disabled={!hasAnyPackage}
                        onToggle={onToggleAddon}
                        formatPrice={formatPrice}
                        currencyFallback={currencyFallback}
                        t={t}
                      />
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

export default ManualBookingCatalogSidebar;
