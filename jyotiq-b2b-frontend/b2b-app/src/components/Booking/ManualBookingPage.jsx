import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  User,
  Calendar,
  Sparkles,
  CheckCircle2,
  Loader2,
  Package,
  CreditCard,
  RefreshCw,
  ArrowRight,
  Tag,
  X,
  BadgeCheck,
  Plus,
} from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import { Button, Skeleton, SpinnerPage } from '../ui';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import bookingService from '../../services/bookingService';
import {
  buildPreviewOrderSummaryPayload,
  fetchManualBookingCatalog,
  fetchPreviewOrderSummary,
  getManualBookingTenantId,
  mapPublicCatalogResponse,
  resolvePackagePayableAmount,
  resolveOrderSummaryPaymentAmount,
  resolveSummaryExtraPurchaseAmount,
} from './manualBookingCatalog';
import {
  formatCreditCardFeeLabel,
  MANUAL_BOOKING_PAYMENT_MODE_OPTIONS,
  PAYMENT_MODE,
  resolveCreditCardFeeBreakdown,
  resolveCreditCardFeePercent,
  CREDIT_CARD_FEE_RATE,
} from './manualBookingPaymentModes';
import {
  buildAvailabilityVariantIds,
  buildFallbackSlots,
  buildTheaterModelFromFlatSlots,
  formatSlotTime12,
  isTheaterSelectionValid,
  pickFirstTheaterSelection,
  resolveAvailabilitySlots,
  resolveTotalBookingDurationMinutes,
} from './manualBookingSlots';
import PhoneNumberField from '../AllContacts/components/PhoneNumberField';
import OfferDatePicker from '../Catalogue3/OfferDatePicker';
import { useTenantDefaults } from '../../stores/tenantDefaultsStore';
import { getAuthItem } from '../../utils/authSessionStorage.js';
import ManualBookingPaymentModal from './ManualBookingPaymentModal';
import ManualBookingOtherItemsModal from './ManualBookingOtherItemsModal';
import ManualBookingSeatPicker from './ManualBookingSeatPicker';
import ManualBookingCatalogSidebar from './ManualBookingCatalogSidebar';
import slotManagementService from '../../services/slotManagementService';
import { bookingDateLocale, formatBookingPrice } from './bookingLocale';
import marketingService from '../../services/marketingService';
import {
  resolveContactCountryCode,
  resolveLocalContactNumber,
} from '../../constants/countryCodes';

const PAYMENT_OPTIONS = [
  { value: 'FULL', labelKey: 'booking.manualPaymentFull' },
  { value: 'ADVANCE', labelKey: 'booking.manualPaymentAdvance' },
];

const CONTACT_SEARCH_MIN_LENGTH = 4;
const CONTACT_SEARCH_DEBOUNCE_MS = 350;

const getContactSuggestionInitial = (name) => {
  const trimmed = String(name ?? '').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
};

const normalizeManualBookingContact = (contact, fallbackCountryCode) => {
  const id = contact?.id ?? contact?.contact_id ?? contact?.contactId;
  const name = String(
    contact?.contact_name || contact?.contactName || contact?.name || '',
  ).trim();
  const email = String(
    contact?.contact_email || contact?.contactEmail || contact?.email || '',
  ).trim();
  const countryCode = resolveContactCountryCode(contact, fallbackCountryCode);
  let localMobile = resolveLocalContactNumber(contact);
  // Guard against APIs that store country_code + number inside contact_number.
  if (
    countryCode &&
    localMobile.startsWith(countryCode) &&
    localMobile.length > countryCode.length + 6
  ) {
    localMobile = localMobile.slice(countryCode.length);
  }
  const phoneDisplay = localMobile
    ? `+${countryCode} ${localMobile}`
    : '';

  return {
    id,
    name,
    email,
    countryCode,
    localMobile,
    phoneDisplay,
  };
};

const ContactSuggestionsDropdown = ({ contacts, onSelect, loadingLabel }) => (
  <div
    className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-56 overflow-hidden overflow-y-auto rounded-xl border border-[#e2e8f0] bg-white shadow-[0_12px_28px_rgba(15,23,42,0.12)]"
    role="listbox"
    aria-label={loadingLabel}
  >
    {contacts.map((contact, index) => (
      <button
        type="button"
        key={contact.id != null ? `contact-${contact.id}` : `contact-${index}-${contact.localMobile}`}
        role="option"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onSelect(contact)}
        className="flex w-full items-center gap-2.5 border-b border-[#f1f5f9] px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-[#f8fafc]"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-[11px] font-semibold text-[#1d4ed8] ring-1 ring-[#bfdbfe]">
          {getContactSuggestionInitial(contact.name || contact.localMobile)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-semibold text-[#111827]">
            {contact.name || contact.phoneDisplay || '—'}
          </p>
          <p className="truncate text-[10px] text-[#64748b]">
            {contact.phoneDisplay}
            {contact.email ? (
              <>
                {contact.phoneDisplay ? ' · ' : ''}
                {contact.email}
              </>
            ) : null}
          </p>
        </div>
      </button>
    ))}
  </div>
);

function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addMinutesToTime(timeStr, minutes) {
  const parts = String(timeStr || '00:00:00').split(':').map(Number);
  const h = parts[0] || 0;
  const m = parts[1] || 0;
  const total = h * 60 + m + (Number(minutes) || 0);
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}:00`;
}

function normalizeTimeForApi(time) {
  if (!time) return null;
  const t = String(time).trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
  return t;
}

function packageKey(pkg) {
  return String(pkg?.variantId ?? '');
}

const customerInputClass =
  'w-full h-10 px-3.5 rounded-lg border border-[#e2e8f0] bg-white text-[13px] text-[#111827] placeholder:text-[#94a3b8] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10 transition-all';

const scheduleDatePickerWrapClass = [
  'min-w-0',
  '[&_button]:flex [&_button]:w-full [&_button]:h-10 [&_button]:items-center [&_button]:justify-between',
  '[&_button]:rounded-lg [&_button]:border [&_button]:border-[#e2e8f0] [&_button]:bg-white',
  '[&_button]:px-3.5 [&_button]:text-[13px] [&_button]:text-[#111827]',
  '[&_button]:shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)]',
  '[&_button]:transition-all',
  '[&_button]:focus:border-[#1d4ed8] [&_button]:focus:ring-2 [&_button]:focus:ring-[#1d4ed8]/10',
  '[&_button]:focus:outline-none',
].join(' ');

const CustomerDetailField = ({ label, required, children, className = '' }) => (
  <div className={`min-w-0 ${className}`}>
    <label className="block text-[12px] font-semibold text-[#334155] tracking-tight mb-1.5">
      {label}
      {required ? <span className="text-[#ef4444] ml-0.5">*</span> : null}
    </label>
    {children}
  </div>
);

const PosSection = ({ title, subtitle, icon: Icon, children, action, done, compact = false }) => (
  <section className={compact ? 'px-4 py-3 sm:px-5' : 'px-4 py-3.5 sm:px-5'}>
    <div className={`flex items-center justify-between gap-2 ${compact ? 'mb-2' : 'mb-2.5'}`}>
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={[
            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
            done ? 'bg-emerald-50 text-emerald-600' : 'bg-[#eff6ff] text-[#1d4ed8]',
          ].join(' ')}
        >
          {done ? <CheckCircle2 size={16} strokeWidth={2.25} /> : Icon ? <Icon size={16} strokeWidth={2.25} /> : null}
        </span>
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold text-[#111827] truncate">{title}</h3>
          {subtitle ? (
            <p className="text-[10px] text-[#64748b] leading-snug truncate mt-0.5">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {action}
    </div>
    {children}
  </section>
);

const SummaryAmountShimmer = ({ className = '' }) => (
  <Skeleton className={`h-3.5 w-14 shrink-0 ${className}`} rounded="md" aria-hidden />
);

const SummaryTotalShimmer = () => (
  <Skeleton className="h-5 w-24 shrink-0" rounded="md" aria-hidden />
);

const OrderSummaryPricingSkeleton = ({ label }) => (
  <div className="space-y-2.5" aria-busy="true" aria-label={label}>
    {[16, 20, 12].map((width, i) => (
      <div key={i} className="flex justify-between items-center gap-2">
        <Skeleton className="h-3" style={{ width: `${width * 4}px` }} rounded="md" aria-hidden />
        <SummaryAmountShimmer />
      </div>
    ))}
    <div className="flex justify-between items-center pt-2 border-t border-[#eef2f6]">
      <Skeleton className="h-4 w-12" rounded="md" aria-hidden />
      <SummaryTotalShimmer />
    </div>
  </div>
);

const SummaryRow = ({
  label,
  value,
  children,
  mono = false,
  valueClassName = '',
}) => (
  <div className="flex justify-between items-start gap-3 min-w-0">
    <span className="text-[11px] text-[#64748b] shrink-0 leading-snug pt-px">{label}</span>
    <span
      className={[
        'text-[12px] font-normal text-[#111827] text-right leading-snug min-w-0 break-words',
        mono ? 'tabular-nums shrink-0' : '',
        valueClassName,
      ].join(' ')}
    >
      {children ?? value}
    </span>
  </div>
);

const SummaryCard = ({ title, icon: Icon, children, className = '' }) => (
  <section className={`rounded-xl border border-[#e8edf2] bg-gradient-to-b from-[#fafbfc] to-white p-3 ${className}`}>
    {title ? (
      <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#64748b]">
        {Icon ? <Icon size={12} className="shrink-0 opacity-80" /> : null}
        {title}
      </h3>
    ) : null}
    {children}
  </section>
);

const summaryFieldClass =
  'w-full px-3 py-2 rounded-lg border border-[#e2e8f0] bg-white text-[12px] text-[#111827] placeholder:text-[#94a3b8] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10 transition-all';

const ManualBookingPage = () => {
  const { t, language } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const tenantDefaults = useTenantDefaults();

  const dateLocale = useMemo(() => {
    const byTenant = { BR: 'pt-BR', IN: 'en-IN' };
    return byTenant[tenantDefaults.countryCode] || bookingDateLocale(language);
  }, [language, tenantDefaults.countryCode]);

  const formatDuration = useCallback((mins) => {
    const m = Number(mins);
    if (!m || m <= 0) return '—';
    if (m < 60) return t('booking.manualDurationMinutes').replace('{{count}}', String(m));
    const hrs = m / 60;
    return Number.isInteger(hrs)
      ? t('booking.manualDurationHour').replace('{{count}}', String(hrs))
      : t('booking.manualDurationHours').replace('{{count}}', hrs.toFixed(1));
  }, [t]);

  const formatPrice = useCallback((price, currencyCode, fallbackCurrency = tenantDefaults.currencyCode) => (
    formatBookingPrice(price, currencyCode, language, fallbackCurrency || tenantDefaults.currencyCode)
  ), [language, tenantDefaults.currencyCode]);

  const packageTitle = useCallback((pkg) => {
    if (pkg?.name) return pkg.name;
    return formatDuration(pkg?.durationMinutes);
  }, [formatDuration]);

  /** Earliest selectable session date (staff may backfill historical bookings). */
  const sessionMinDate = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 5);
    return toYMD(d);
  }, []);

  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogServices, setCatalogServices] = useState([]);

  const [selectedServiceId, setSelectedServiceId] = useState('');
  /** Multi-select package keys (variant ids as strings). */
  const [selectedPricingIds, setSelectedPricingIds] = useState([]);
  const [paymentOption, setPaymentOption] = useState('FULL');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(PAYMENT_MODE.CASH);

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [countryCode, setCountryCode] = useState(() => tenantDefaults.phoneCountryCode);
  const [localMobile, setLocalMobile] = useState('');
  const [notes, setNotes] = useState('');
  /** Ad-hoc counter extras (drinks, snacks, etc.) → hasExtraPurchase / extraBuyNotes / extraBuyPricing */
  const [extraItems, setExtraItems] = useState([]);
  const [extraItemsModalOpen, setExtraItemsModalOpen] = useState(false);

  const [contactSuggestions, setContactSuggestions] = useState([]);
  const [contactSearchLoading, setContactSearchLoading] = useState(false);
  const [contactDropdownOpen, setContactDropdownOpen] = useState(false);
  const [contactSearchSource, setContactSearchSource] = useState(null);
  const contactSearchRequestRef = useRef(0);
  const suppressedContactSearchRef = useRef(null);
  const lastCustomerFieldEditedRef = useRef('name');
  const customerNameSearchRef = useRef(null);
  const customerPhoneSearchRef = useRef(null);

  useEffect(() => {
    if (!String(localMobile || '').trim()) {
      setCountryCode(tenantDefaults.phoneCountryCode);
    }
  }, [tenantDefaults.phoneCountryCode, localMobile]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      const target = event.target;
      const inName = customerNameSearchRef.current?.contains(target);
      const inPhone = customerPhoneSearchRef.current?.contains(target);

      if (!inName && !inPhone) {
        setContactDropdownOpen(false);
        return;
      }

      // Close when pointer moves to the other customer field.
      if (contactSearchSource === 'name' && !inName) {
        setContactDropdownOpen(false);
        return;
      }
      if (contactSearchSource === 'phone' && !inPhone) {
        setContactDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [contactSearchSource]);

  useEffect(() => {
    const normalizedName = String(clientName || '').trim();
    const normalizedMobile = String(localMobile || '').replace(/\D/g, '').trim();
    const suppressed = suppressedContactSearchRef.current;

    if (
      suppressed &&
      suppressed.name === normalizedName &&
      suppressed.mobile === normalizedMobile
    ) {
      contactSearchRequestRef.current += 1;
      setContactSuggestions([]);
      setContactDropdownOpen(false);
      setContactSearchLoading(false);
      setContactSearchSource(null);
      return undefined;
    }

    if (suppressed) {
      suppressedContactSearchRef.current = null;
    }

    const lastEdited = lastCustomerFieldEditedRef.current === 'phone' ? 'phone' : 'name';
    const lastQuery = lastEdited === 'phone' ? normalizedMobile : normalizedName;

    // Prefer last-edited field; fall back so clearing phone does not strand a
    // still-valid name query (and vice versa).
    let source = null;
    let query = '';
    if (lastQuery.length >= CONTACT_SEARCH_MIN_LENGTH) {
      source = lastEdited;
      query = lastQuery;
    } else if (lastEdited === 'phone' && normalizedName.length >= CONTACT_SEARCH_MIN_LENGTH) {
      source = 'name';
      query = normalizedName;
    } else if (lastEdited === 'name' && normalizedMobile.length >= CONTACT_SEARCH_MIN_LENGTH) {
      source = 'phone';
      query = normalizedMobile;
    }

    if (!query) {
      contactSearchRequestRef.current += 1;
      setContactSuggestions([]);
      setContactDropdownOpen(false);
      setContactSearchLoading(false);
      setContactSearchSource(null);
      return undefined;
    }

    setContactSearchSource(source);
    setContactSearchLoading(true);

    let cancelled = false;
    const timer = setTimeout(async () => {
      const requestId = ++contactSearchRequestRef.current;
      try {
        const res = await marketingService.searchContacts(query);
        if (cancelled || requestId !== contactSearchRequestRef.current) return;

        if (res?.responseCode === '00') {
          const raw = res?.data || res?.response?.data || res?.response || [];
          const rows = (Array.isArray(raw) ? raw : [])
            .map((row) => normalizeManualBookingContact(row, tenantDefaults.phoneCountryCode))
            .filter((contact) => contact.id != null || contact.localMobile || contact.name);

          setContactSuggestions(rows);
          setContactDropdownOpen(rows.length > 0);
        } else {
          setContactSuggestions([]);
          setContactDropdownOpen(false);
        }
      } catch (error) {
        console.error('Manual booking contact search error:', error);
        if (!cancelled && requestId === contactSearchRequestRef.current) {
          setContactSuggestions([]);
          setContactDropdownOpen(false);
        }
      } finally {
        if (!cancelled && requestId === contactSearchRequestRef.current) {
          setContactSearchLoading(false);
        }
      }
    }, CONTACT_SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [clientName, localMobile, tenantDefaults.phoneCountryCode]);

  const handleSelectContactSuggestion = useCallback((contact) => {
    contactSearchRequestRef.current += 1;

    const nextName = contact.name || '';
    const nextMobile = contact.localMobile || '';
    const nextEmail = contact.email || '';
    const fallbackCc = tenantDefaults.phoneCountryCode;

    suppressedContactSearchRef.current = {
      name: nextName.trim(),
      mobile: String(nextMobile).replace(/\D/g, '').trim(),
    };

    setClientName(nextName);
    // Keep a manually entered email when the matched contact has none.
    setClientEmail((prev) => nextEmail || prev || '');
    setCountryCode(contact.countryCode || fallbackCc);
    setLocalMobile(nextMobile);
    setContactSuggestions([]);
    setContactDropdownOpen(false);
    setContactSearchLoading(false);
    setContactSearchSource(null);
  }, [tenantDefaults.phoneCountryCode]);

  const handleClientNameChange = useCallback((event) => {
    lastCustomerFieldEditedRef.current = 'name';
    setClientName(event.target.value);
  }, []);

  const handleLocalMobileChange = useCallback((value) => {
    lastCustomerFieldEditedRef.current = 'phone';
    setLocalMobile(value);
  }, []);

  const reopenContactDropdownIfPossible = useCallback((source) => {
    if (contactSearchSource === source && contactSuggestions.length > 0) {
      setContactDropdownOpen(true);
    }
  }, [contactSearchSource, contactSuggestions.length]);

  const [scheduledDate, setScheduledDate] = useState(() => toYMD(new Date()));
  const isPastSessionDate = useMemo(
    () => scheduledDate < toYMD(new Date()),
    [scheduledDate],
  );
  const [slotSelection, setSlotSelection] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotTheaterModel, setSlotTheaterModel] = useState(() => buildTheaterModelFromFlatSlots([]));
  const [submitting, setSubmitting] = useState(false);

  // selectedAddons: { [variantId: string]: quantity }  — addons are optional
  const [selectedAddons, setSelectedAddons] = useState({});

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentOrderId, setPaymentOrderId] = useState(null);
  const [paymentQrUrl, setPaymentQrUrl] = useState(null);
  const [paymentLinkUrl, setPaymentLinkUrl] = useState(null);

  const [referralInput, setReferralInput] = useState('');
  const [referralValidating, setReferralValidating] = useState(false);
  const [referralApplied, setReferralApplied] = useState('');
  const [referralData, setReferralData] = useState(null);
  const [referralError, setReferralError] = useState('');

  const [orderSummaries, setOrderSummaries] = useState({ FULL: null, ADVANCE: null });
  const [orderSummaryLoading, setOrderSummaryLoading] = useState(false);
  const [orderSummaryError, setOrderSummaryError] = useState('');
  /** Payment method used for the currently loaded past-booking summaries (null = not loaded / not past). */
  const [orderSummaryPaymentMethod, setOrderSummaryPaymentMethod] = useState(null);

  const slotsRequestIdRef = useRef(0);
  const catalogRequestIdRef = useRef(0);
  const summaryRequestIdRef = useRef(0);
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const selectedService = useMemo(
    () => catalogServices.find((s) => String(s.id) === selectedServiceId),
    [catalogServices, selectedServiceId],
  );

  /** All selected main packages across services (order preserved by selection list). */
  const selectedPackages = useMemo(() => {
    if (!selectedPricingIds.length) return [];
    const byKey = new Map();
    for (const service of catalogServices) {
      const variants = Array.isArray(service?.variants) ? service.variants : [];
      for (const pkg of variants) {
        if (pkg?.isAddon) continue;
        const key = packageKey(pkg);
        if (!key || !selectedPricingIds.includes(key)) continue;
        byKey.set(key, {
          ...pkg,
          serviceId: service.id,
          serviceName: service.serviceName,
          serviceExternalId: service.externalId,
        });
      }
    }
    return selectedPricingIds.map((key) => byKey.get(key)).filter(Boolean);
  }, [catalogServices, selectedPricingIds]);

  const primaryPackage = selectedPackages[0] ?? null;
  const primaryService = useMemo(() => {
    if (!primaryPackage) return selectedService ?? null;
    return (
      catalogServices.find((s) => String(s.id) === String(primaryPackage.serviceId))
      ?? selectedService
      ?? null
    );
  }, [catalogServices, primaryPackage, selectedService]);

  /** Add-ons available for any service that has a selected package (payload + duration). */
  const catalogAddons = useMemo(() => {
    const serviceIds = new Set(selectedPackages.map((pkg) => String(pkg.serviceId)));
    if (selectedServiceId) serviceIds.add(String(selectedServiceId));
    const list = [];
    const seen = new Set();
    for (const service of catalogServices) {
      if (!serviceIds.has(String(service.id))) continue;
      for (const addon of service.addons || []) {
        const key = String(addon.variantId);
        if (seen.has(key)) continue;
        seen.add(key);
        list.push(addon);
      }
    }
    return list;
  }, [catalogServices, selectedPackages, selectedServiceId]);

  const catalogDurationMinutes = useMemo(
    () => resolveTotalBookingDurationMinutes(selectedPackages, selectedAddons, catalogAddons),
    [selectedPackages, selectedAddons, catalogAddons],
  );

  const selectedMainVariantIds = useMemo(
    () => selectedPackages.map((pkg) => Number(pkg.variantId)).filter((id) => id > 0),
    [selectedPackages],
  );

  const selectedAddonVariantIds = useMemo(
    () => buildAvailabilityVariantIds(selectedMainVariantIds, selectedAddons, catalogAddons)
      .slice(selectedMainVariantIds.length)
      .sort((a, b) => a - b)
      .join(','),
    [selectedMainVariantIds, selectedAddons, catalogAddons],
  );

  const effectiveSlotDurationMinutes = useMemo(
    () => slotTheaterModel?.totalDurationMinutes ?? catalogDurationMinutes,
    [slotTheaterModel?.totalDurationMinutes, catalogDurationMinutes],
  );

  const scheduledStart = slotSelection?.time ?? '';
  const selectedSeatId = slotSelection?.seatId ?? '';

  // Fallback pricing when preview API is not ready — sum of all selected packages + addons.
  const pricing = useMemo(() => {
    const currencyCode =
      primaryPackage?.currencyCode
      ?? selectedPackages[0]?.currencyCode
      ?? tenantDefaults.currencyCode;
    let listPrice = 0;
    let effectivePrice = 0;
    let payableAmount = 0;

    for (const pkg of selectedPackages) {
      const pkgList = Number(pkg?.listPrice ?? 0);
      const pkgEffective = Number(pkg?.effectivePrice ?? pkg?.price ?? 0);
      listPrice += pkgList > 0 ? pkgList * quantity : pkgEffective * quantity;
      effectivePrice += pkgEffective * quantity;
      payableAmount += resolvePackagePayableAmount(pkg, paymentOption, quantity);
    }

    const subtotal = listPrice;
    const totalAmount = effectivePrice;
    const discountAmount = Math.max(0, subtotal - totalAmount);
    const unitPrice = selectedPackages.length === 1
      ? Number(primaryPackage?.effectivePrice ?? primaryPackage?.price ?? 0)
      : totalAmount;

    return {
      unitPrice,
      currencyCode,
      listPrice,
      effectivePrice,
      subtotal,
      totalAmount,
      discountAmount,
      payableAmount,
    };
  }, [selectedPackages, primaryPackage, quantity, paymentOption, tenantDefaults.currencyCode]);

  const paymentOptions = useMemo(() => {
    // Past (backfilled) bookings are always settled in full — no advance option.
    if (isPastSessionDate) return PAYMENT_OPTIONS.filter((opt) => opt.value === 'FULL');
    if (!selectedPackages.length) return PAYMENT_OPTIONS;
    if (selectedPackages.some((pkg) => pkg.paymentMode === 'FULL_PAYMENT')) {
      return PAYMENT_OPTIONS.filter((opt) => opt.value === 'FULL');
    }
    return PAYMENT_OPTIONS;
  }, [selectedPackages, isPastSessionDate]);

  useEffect(() => {
    if (isPastSessionDate) setPaymentOption('FULL');
  }, [isPastSessionDate]);

  const scheduledEndComputed = useMemo(() => {
    if (!scheduledStart || !effectiveSlotDurationMinutes) return '';
    return addMinutesToTime(scheduledStart, effectiveSlotDurationMinutes);
  }, [scheduledStart, effectiveSlotDurationMinutes]);

  const slotStats = useMemo(() => ({
    loading: slotsLoading,
    count: slotTheaterModel?.totalSeatsAvailable ?? 0,
    durationText: effectiveSlotDurationMinutes ? formatDuration(effectiveSlotDurationMinutes) : null,
  }), [slotsLoading, slotTheaterModel?.totalSeatsAvailable, effectiveSlotDurationMinutes]);

  // Total price of all selected addons (effectivePrice × quantity each)
  const addonTotal = useMemo(() => {
    let total = 0;
    Object.entries(selectedAddons).forEach(([variantId, qty]) => {
      const addon = catalogAddons.find((a) => String(a.variantId) === variantId);
      if (addon) {
        total += (Number(addon.effectivePrice ?? addon.price) || 0) * (Number(qty) || 1);
      }
    });
    return total;
  }, [selectedAddons, catalogAddons]);

  const extraBuyPricing = useMemo(
    () => extraItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0),
    [extraItems],
  );

  const extraBuyNotes = useMemo(() => {
    const names = extraItems.map((item) => String(item.name || '').trim()).filter(Boolean);
    if (!names.length) return '';
    if (names.length === 1) {
      return t('booking.manualExtraItemsAddedOne').replace('{{name}}', names[0]);
    }
    if (names.length === 2) {
      return t('booking.manualExtraItemsAddedTwo')
        .replace('{{name1}}', names[0])
        .replace('{{name2}}', names[1]);
    }
    return t('booking.manualExtraItemsAddedMany')
      .replace('{{names}}', names.slice(0, -1).join(', '))
      .replace('{{last}}', names[names.length - 1]);
  }, [extraItems, t]);

  const hasExtraPurchase = extraItems.length > 0 ? 1 : 0;

  const previewSummaryItems = useMemo(() => {
    if (!selectedPackages.length) return [];
    const resolvedQuantity = Number(quantity) || 1;
    return [
      ...selectedPackages.map((pkg) => ({
        variantId: Number(pkg.variantId),
        quantity: resolvedQuantity,
        meta: { type: 'main' },
      })),
      ...Object.entries(selectedAddons)
        .filter(([variantId]) => catalogAddons.some((a) => String(a.variantId) === variantId))
        .map(([variantId, qty]) => ({
          variantId: Number(variantId),
          quantity: Number(qty) || 1,
          meta: { type: 'addon' },
        })),
    ];
  }, [selectedPackages, quantity, selectedAddons, catalogAddons]);

  const selectedPackageLabels = useMemo(
    () => selectedPackages.map((pkg) => packageTitle(pkg)).filter(Boolean),
    [selectedPackages, packageTitle],
  );

  const selectedServiceLabels = useMemo(() => {
    const names = [];
    const seen = new Set();
    for (const pkg of selectedPackages) {
      const name = pkg.serviceName || '';
      if (!name || seen.has(String(pkg.serviceId))) continue;
      seen.add(String(pkg.serviceId));
      names.push(name);
    }
    return names;
  }, [selectedPackages]);

  const clientMobileForApi = useMemo(() => {
    const cc = String(countryCode).replace(/\D/g, '') || tenantDefaults.phoneCountryCode;
    const mobile = String(localMobile).replace(/\D/g, '');
    return mobile ? `${cc}${mobile}` : '';
  }, [countryCode, localMobile, tenantDefaults.phoneCountryCode]);

  const clientNameRef = useRef(clientName);
  const clientEmailRef = useRef(clientEmail);
  const clientMobileRef = useRef(clientMobileForApi);
  const notesRef = useRef(notes);
  const referralAppliedRef = useRef(referralApplied);
  const extraPurchaseRef = useRef({
    hasExtraPurchase: 0,
    extraBuyNotes: '',
    extraBuyPricing: 0,
  });
  clientNameRef.current = clientName;
  clientEmailRef.current = clientEmail;
  clientMobileRef.current = clientMobileForApi;
  notesRef.current = notes;
  referralAppliedRef.current = referralApplied;
  extraPurchaseRef.current = {
    hasExtraPurchase,
    extraBuyNotes,
    extraBuyPricing,
  };

  /** Only package/cart fields — payment option must not re-trigger summary API. */
  const summaryCartKey = useMemo(
    () => JSON.stringify({
      serviceId: primaryService?.id ?? null,
      variantIds: selectedMainVariantIds,
      quantity: Number(quantity) || 1,
      items: previewSummaryItems,
      paymentModes: paymentOptions.map((opt) => opt.value),
      paymentMethod: isPastSessionDate ? selectedPaymentMethod : null,
      hasExtraPurchase,
      extraBuyPricing,
      extraBuyNotes,
    }),
    [
      primaryService?.id,
      selectedMainVariantIds,
      quantity,
      previewSummaryItems,
      paymentOptions,
      isPastSessionDate,
      selectedPaymentMethod,
      hasExtraPurchase,
      extraBuyPricing,
      extraBuyNotes,
    ],
  );

  const loadOrderSummary = useCallback(async () => {
    if (!primaryService || !primaryPackage || !selectedPackages.length) {
      setOrderSummaries({ FULL: null, ADVANCE: null });
      setOrderSummaryPaymentMethod(null);
      setOrderSummaryLoading(false);
      setOrderSummaryError('');
      return;
    }

    const optionsToFetch = [...new Set(paymentOptions.map((opt) => opt.value))];
    const requestPaymentMethod = isPastSessionDate ? selectedPaymentMethod : null;
    const requestId = ++summaryRequestIdRef.current;
    setOrderSummaryLoading(true);
    setOrderSummaries({ FULL: null, ADVANCE: null });
    setOrderSummaryPaymentMethod(null);
    setOrderSummaryError('');

    try {
      const extraPurchase = extraPurchaseRef.current;
      const entries = await Promise.all(
        optionsToFetch.map(async (paymentOpt) => {
          const payload = buildPreviewOrderSummaryPayload({
            tenantId: getManualBookingTenantId(),
            serviceId: primaryService.id,
            variantId: primaryPackage.variantId,
            quantity,
            paymentOption: paymentOpt,
            paymentMethod: requestPaymentMethod || '',
            clientName: clientNameRef.current,
            clientMobile: clientMobileRef.current,
            clientEmail: clientEmailRef.current,
            notes: notesRef.current,
            referralCode: referralAppliedRef.current,
            items: previewSummaryItems,
            hasExtraPurchase: extraPurchase.hasExtraPurchase,
            extraBuyNotes: extraPurchase.extraBuyNotes,
            extraBuyPricing: extraPurchase.extraBuyPricing,
          });
          const data = await fetchPreviewOrderSummary(payload);
          return [paymentOpt, data];
        }),
      );

      if (requestId !== summaryRequestIdRef.current) return;
      setOrderSummaries(Object.fromEntries(entries));
      setOrderSummaryPaymentMethod(requestPaymentMethod);
    } catch (err) {
      if (requestId !== summaryRequestIdRef.current) return;
      setOrderSummaries({ FULL: null, ADVANCE: null });
      setOrderSummaryPaymentMethod(null);
      setOrderSummaryError(err?.message || t('booking.manualSummaryFailed'));
    } finally {
      if (requestId === summaryRequestIdRef.current) {
        setOrderSummaryLoading(false);
      }
    }
  }, [
    primaryService,
    primaryPackage,
    selectedPackages.length,
    quantity,
    previewSummaryItems,
    paymentOptions,
    isPastSessionDate,
    selectedPaymentMethod,
    t,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOrderSummary();
    }, 350);
    return () => {
      clearTimeout(timer);
      summaryRequestIdRef.current += 1;
    };
  }, [summaryCartKey, loadOrderSummary]);

  // Past booking: on payment-method change, show summary loader immediately (avoid stale fee flash).
  const prevPastPaymentMethodRef = useRef(selectedPaymentMethod);
  useEffect(() => {
    if (!isPastSessionDate || !selectedPricingIds.length) return;
    if (prevPastPaymentMethodRef.current === selectedPaymentMethod) return;
    prevPastPaymentMethodRef.current = selectedPaymentMethod;
    summaryRequestIdRef.current += 1;
    setOrderSummaries({ FULL: null, ADVANCE: null });
    setOrderSummaryPaymentMethod(null);
    setOrderSummaryLoading(true);
    setOrderSummaryError('');
  }, [selectedPaymentMethod, isPastSessionDate, selectedPricingIds.length]);

  const requiredSummaryOptions = useMemo(
    () => paymentOptions.map((opt) => opt.value),
    [paymentOptions],
  );

  const hasAllOrderSummaries = useMemo(
    () => requiredSummaryOptions.every((opt) => Boolean(orderSummaries[opt])),
    [requiredSummaryOptions, orderSummaries],
  );

  const hasSelectedPackages = selectedPackages.length > 0;
  const isSummaryPricingPending = Boolean(hasSelectedPackages && orderSummaryLoading);
  const isSummaryPricingReady = Boolean(hasSelectedPackages && hasAllOrderSummaries && !orderSummaryLoading);

  const orderSummaryDetails = useMemo(
    () => orderSummaries.FULL ?? orderSummaries.ADVANCE ?? null,
    [orderSummaries],
  );

  const orderSummary = useMemo(
    () => orderSummaries[paymentOption] ?? orderSummaryDetails,
    [orderSummaries, paymentOption, orderSummaryDetails],
  );

  const summaryCurrencyCode = orderSummaryDetails?.currencyCode ?? pricing.currencyCode;

  const mainSummaryItems = useMemo(
    () => (Array.isArray(orderSummaryDetails?.items)
      ? orderSummaryDetails.items.filter((item) => !item.isAddon)
      : []),
    [orderSummaryDetails],
  );

  const mainSummaryItem = mainSummaryItems[0] ?? null;

  const addonSummaryItems = useMemo(
    () => (Array.isArray(orderSummaryDetails?.items)
      ? orderSummaryDetails.items.filter((item) => item.isAddon)
      : []),
    [orderSummaryDetails],
  );

  const paymentOptionAmounts = useMemo(() => {
    const localFull = hasSelectedPackages
      ? selectedPackages.reduce(
        (sum, pkg) => sum + resolvePackagePayableAmount(pkg, 'FULL', quantity),
        0,
      ) + addonTotal
      : null;
    const localAdvance = hasSelectedPackages
      ? selectedPackages.reduce(
        (sum, pkg) => sum + resolvePackagePayableAmount(pkg, 'ADVANCE', quantity),
        0,
      ) + addonTotal
      : null;
    return {
      FULL: resolveOrderSummaryPaymentAmount(orderSummaries.FULL, 'FULL') ?? localFull,
      ADVANCE: resolveOrderSummaryPaymentAmount(orderSummaries.ADVANCE, 'ADVANCE') ?? localAdvance,
    };
  }, [orderSummaries, selectedPackages, hasSelectedPackages, quantity, addonTotal]);

  // Only top-up locally when preview API did not already fold extras into totals.
  const extraPurchaseTopUp = useMemo(() => {
    if (!(extraBuyPricing > 0)) return 0;
    if (resolveSummaryExtraPurchaseAmount(orderSummaryDetails) > 0) return 0;
    if (resolveSummaryExtraPurchaseAmount(orderSummaries.FULL) > 0) return 0;
    if (resolveSummaryExtraPurchaseAmount(orderSummaries.ADVANCE) > 0) return 0;
    return extraBuyPricing;
  }, [extraBuyPricing, orderSummaryDetails, orderSummaries]);

  const paymentOptionAmountsWithExtras = useMemo(() => ({
    FULL: paymentOptionAmounts.FULL == null ? null : Number(paymentOptionAmounts.FULL) + extraPurchaseTopUp,
    ADVANCE: paymentOptionAmounts.ADVANCE == null
      ? null
      : Number(paymentOptionAmounts.ADVANCE) + extraPurchaseTopUp,
  }), [paymentOptionAmounts, extraPurchaseTopUp]);

  // Pricing from previewOrderSummary API when available; fallback to local catalog math.
  const effectivePricing = useMemo(() => {
    const withExtraPurchase = (base) => {
      if (!(extraPurchaseTopUp > 0)) return base;
      return {
        ...base,
        totalAmount: Number(base.totalAmount ?? 0) + extraPurchaseTopUp,
        payableAmount: Number(base.payableAmount ?? 0) + extraPurchaseTopUp,
      };
    };

    if (orderSummaryDetails) {
      const totalAmount = Number(orderSummaryDetails.totalAmount ?? 0);
      const bookingAmount = Number(
        orderSummary?.bookingAmount
        ?? orderSummaries.ADVANCE?.bookingAmount
        ?? totalAmount,
      );
      const payableAmount = paymentOption === 'ADVANCE'
        ? (paymentOptionAmounts.ADVANCE ?? bookingAmount)
        : (paymentOptionAmounts.FULL ?? totalAmount);

      return withExtraPurchase({
        currencyCode: summaryCurrencyCode,
        listPrice: Number(mainSummaryItem?.unitPrice ?? pricing.listPrice ?? 0),
        subtotal: Number(orderSummaryDetails.grossItemsAmount ?? 0),
        totalAmount,
        discountAmount: Number(orderSummaryDetails.totalDiscount ?? 0),
        offerDiscount: Number(orderSummaryDetails.offerDiscount ?? 0),
        referralDiscount: Number(orderSummaryDetails.referralDiscount ?? 0),
        totalTax: Number(orderSummaryDetails.totalTax ?? 0),
        payableAmount,
        balanceAmount: Number(orderSummary?.balanceAmount ?? orderSummaries.ADVANCE?.balanceAmount ?? 0),
        bookingAmount,
      });
    }

    if (addonTotal <= 0 && !(extraPurchaseTopUp > 0)) return pricing;
    return withExtraPurchase({
      ...pricing,
      totalAmount: pricing.totalAmount + addonTotal,
      payableAmount: pricing.payableAmount + addonTotal,
    });
  }, [
    orderSummaryDetails,
    orderSummary,
    orderSummaries,
    paymentOption,
    paymentOptionAmounts,
    pricing,
    addonTotal,
    extraPurchaseTopUp,
    summaryCurrencyCode,
    mainSummaryItem,
  ]);

  const creditCardFeeRow = useMemo(() => {
    if (
      !isPastSessionDate
      || orderSummaryPaymentMethod !== PAYMENT_MODE.CREDIT_CARD
      || !(effectivePricing.payableAmount > 0)
    ) {
      return null;
    }
    const feeConfig = orderSummaryDetails?.paymentFeeConfig;
    const apiFee = Number(orderSummaryDetails?.paymentMethodFee);
    const percent = resolveCreditCardFeePercent(feeConfig);
    const apiIncludesExtras = resolveSummaryExtraPurchaseAmount(orderSummaryDetails) > 0;
    const feeBaseRaw = Number(orderSummaryDetails?.summaryMeta?.feeBaseAmount ?? 0);
    const feeBase = apiIncludesExtras || !(extraPurchaseTopUp > 0)
      ? (feeBaseRaw || null)
      : (feeBaseRaw || Number(effectivePricing.payableAmount) - extraPurchaseTopUp) + extraPurchaseTopUp;
    const fee = Number.isFinite(apiFee) && apiFee > 0 && (apiIncludesExtras || !(extraPurchaseTopUp > 0))
      ? apiFee
      : resolveCreditCardFeeBreakdown(
        feeBase,
        effectivePricing.payableAmount,
        (percent != null ? percent : CREDIT_CARD_FEE_RATE * 100) / 100,
      ).fee;
    return {
      label: formatCreditCardFeeLabel(t('booking.creditCardFeeLabel'), feeConfig),
      fee,
    };
  }, [
    isPastSessionDate,
    orderSummaryPaymentMethod,
    effectivePricing.payableAmount,
    orderSummaryDetails,
    extraPurchaseTopUp,
    t,
  ]);

  const loadCatalog = useCallback(async () => {
    const requestId = ++catalogRequestIdRef.current;
    setCatalogLoading(true);
    try {
      const res = await fetchManualBookingCatalog();
      const services = mapPublicCatalogResponse(res, tenantDefaults.currencyCode);
      if (requestId !== catalogRequestIdRef.current) return;
      setCatalogServices(services);
      if (services.length === 1) {
        const onlyService = services[0];
        setSelectedServiceId(String(onlyService.id));
        const mainVariants = (onlyService.variants || []).filter((pkg) => !pkg.isAddon);
        if (mainVariants.length === 1) {
          setSelectedPricingIds([String(mainVariants[0].variantId ?? '')].filter(Boolean));
        }
      }
    } catch (e) {
      if (requestId !== catalogRequestIdRef.current) return;
      toastRef.current.error(e.message || t('booking.manualLoadFailed'));
    } finally {
      if (requestId === catalogRequestIdRef.current) {
        setCatalogLoading(false);
      }
    }
  }, [tenantDefaults.currencyCode, t]);

  useEffect(() => {
    loadCatalog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Expand a service in the sidebar without clearing other selected packages. */
  const handleSelectService = (serviceId) => {
    setSelectedServiceId(String(serviceId));
  };

  /** Toggle a package checkbox (multi-select). */
  const handleTogglePackage = (pkg) => {
    const key = packageKey(pkg);
    if (!key) return;

    const exists = selectedPricingIds.includes(key);
    const nextIds = exists
      ? selectedPricingIds.filter((id) => id !== key)
      : [...selectedPricingIds, key];

    setSelectedPricingIds(nextIds);
    setSlotSelection(null);
    setSlotTheaterModel(buildTheaterModelFromFlatSlots([]));

    // Keep only add-ons that still belong to a service with a selected package.
    const remainingServiceIds = new Set();
    for (const service of catalogServices) {
      for (const variant of service.variants || []) {
        if (variant?.isAddon) continue;
        if (nextIds.includes(packageKey(variant))) {
          remainingServiceIds.add(String(service.id));
        }
      }
    }
    const allowedAddonIds = new Set();
    for (const service of catalogServices) {
      if (!remainingServiceIds.has(String(service.id))) continue;
      for (const addon of service.addons || []) {
        allowedAddonIds.add(String(addon.variantId));
      }
    }
    setSelectedAddons((prev) => {
      if (!nextIds.length) return {};
      const next = {};
      for (const [addonId, qty] of Object.entries(prev)) {
        if (allowedAddonIds.has(addonId)) next[addonId] = qty;
      }
      return next;
    });

    if (pkg.paymentMode === 'FULL_PAYMENT') {
      setPaymentOption('FULL');
    }
  };

  // Toggle an addon on/off (quantity always 1 for now)
  const handleToggleAddon = (addon) => {
    if (!selectedPricingIds.length || !primaryPackage) {
      toast.error(t('booking.manualAddonRequiresMain'));
      return;
    }
    const key = String(addon.variantId);
    setSlotSelection(null);
    setSlotTheaterModel(buildTheaterModelFromFlatSlots([]));
    setSelectedAddons((prev) => {
      if (prev[key]) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: 1 };
    });
  };

  const handleAddExtraItem = ({ name, price }) => {
    const trimmedName = String(name || '').trim();
    const priceNum = Number(price);
    if (!trimmedName || !Number.isFinite(priceNum) || priceNum < 0) return;

    setExtraItems((prev) => [
      ...prev,
      {
        id: `extra-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: trimmedName,
        price: priceNum,
      },
    ]);
  };

  const handleRemoveExtraItem = (id) => {
    setExtraItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleValidateReferral = async () => {
    if (!localMobile.trim()) {
      setReferralError(t('booking.manualReferralPhoneFirst'));
      return;
    }

    const code = referralInput.trim().toUpperCase();
    if (!code) {
      setReferralError(t('booking.manualReferralCodeRequired'));
      return;
    }

    const tenantId = (() => {
      try {
        const raw = getAuthItem('business');
        const b = raw ? JSON.parse(raw) : null;
        return b?.id ?? b?.tenantId ?? b?.tenant_id ?? 1;
      } catch {
        return 1;
      }
    })();

    const cc = String(countryCode).replace(/\D/g, '') || tenantDefaults.phoneCountryCode;
    const mobile = String(localMobile).replace(/\D/g, '');
    const clientMobile = mobile ? `${cc}${mobile}` : '';

    setReferralValidating(true);
    setReferralError('');
    setReferralApplied('');
    setReferralData(null);

    try {
      const BASE = (import.meta.env.VITE_B2B_API_URL || '').replace(/\/$/, '');
      const params = new URLSearchParams({ code, tenantId: String(tenantId) });
      if (clientMobile) params.set('clientMobile', clientMobile);

      const response = await fetch(`${BASE}/influencer/referral/validate?${params}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      });

      const data = await response.json();

      const payload = data.data ?? null;
      const isInvalid = payload?.validation_status === 'INVALID';

      if (data.responseCode === '00' && !isInvalid) {
        setReferralApplied(code);
        setReferralData(payload);
        setReferralError('');
        referralAppliedRef.current = code;
        loadOrderSummary();
      } else {
        const errorMsg =
          payload?.message ||
          data.responseMessage ||
          data.message ||
          t('booking.manualReferralInvalid');
        setReferralError(errorMsg);
      }
    } catch {
      setReferralError(t('booking.manualReferralValidateFailed'));
    } finally {
      setReferralValidating(false);
    }
  };

  const handleRemoveReferral = () => {
    setReferralInput('');
    setReferralApplied('');
    setReferralData(null);
    setReferralError('');
    referralAppliedRef.current = '';
    loadOrderSummary();
  };

  const loadAvailableSlots = useCallback(async () => {
    const slotServiceId = primaryService?.id ?? selectedServiceId;
    if (!scheduledDate || !slotServiceId || !selectedMainVariantIds.length || !catalogDurationMinutes) {
      setSlotTheaterModel(buildTheaterModelFromFlatSlots([]));
      return;
    }

    const requestId = ++slotsRequestIdRef.current;
    setSlotsLoading(true);

    const variantIds = buildAvailabilityVariantIds(
      selectedMainVariantIds,
      selectedAddons,
      catalogAddons,
    );
    const todayYmd = toYMD(new Date());
    const isPastSessionDate = scheduledDate < todayYmd;

    try {
      let resolved;
      try {
        const data = await slotManagementService.fetchAvailability({
          serviceId: Number(slotServiceId),
          variantIds,
          date: scheduledDate,
          interval: 15,
        });
        if (requestId !== slotsRequestIdRef.current) return;
        resolved = resolveAvailabilitySlots(data, catalogDurationMinutes);
      } catch {
        if (requestId !== slotsRequestIdRef.current) return;
        const fallbackSlots = buildFallbackSlots(catalogDurationMinutes);
        resolved = {
          theaterModel: buildTheaterModelFromFlatSlots(fallbackSlots),
        };
      }

      if (requestId !== slotsRequestIdRef.current) return;

      // Availability APIs often omit past days; for manual backfill use generated slots.
      let theaterModel = resolved.theaterModel || buildTheaterModelFromFlatSlots([]);
      if (isPastSessionDate && !theaterModel.showtimeCount) {
        const fallbackSlots = buildFallbackSlots(catalogDurationMinutes);
        theaterModel = buildTheaterModelFromFlatSlots(fallbackSlots);
      }

      setSlotTheaterModel(theaterModel);
      setSlotSelection((current) => {
        if (isPastSessionDate) {
          return pickFirstTheaterSelection(theaterModel);
        }
        if (!current) return current;
        return isTheaterSelectionValid(theaterModel, current.time, current.seatId) ? current : null;
      });
    } finally {
      if (requestId === slotsRequestIdRef.current) {
        setSlotsLoading(false);
      }
    }
  }, [
    scheduledDate,
    selectedServiceId,
    primaryService?.id,
    selectedMainVariantIds,
    catalogDurationMinutes,
    selectedAddonVariantIds,
    selectedAddons,
    catalogAddons,
  ]);

  const handleSeatSelection = useCallback((selection) => {
    setSlotSelection((current) => {
      if (current?.time === selection.time) {
        return null;
      }
      return selection;
    });
  }, []);

  const handleClearSeatSelection = useCallback(() => {
    setSlotSelection(null);
  }, []);

  useEffect(() => {
    loadAvailableSlots();
    return () => {
      slotsRequestIdRef.current += 1;
    };
  }, [loadAvailableSlots]);

  const validateManualBookingForm = () => {
    if (!clientName.trim()) {
      toast.error(t('booking.manualNameRequired'));
      return false;
    }
    if (!localMobile.trim()) {
      toast.error(t('booking.manualPhoneRequired'));
      return false;
    }
    if (!primaryService || !primaryPackage || !selectedPackages.length) {
      toast.error(t('booking.manualServiceRequired'));
      return false;
    }
    if (selectedPackages.some((pkg) => pkg.isAddon)) {
      toast.error(t('booking.manualAddonRequiresMain'));
      return false;
    }
    if (!scheduledDate || !scheduledStart) {
      toast.error(t('booking.manualSlotRequired'));
      return false;
    }
    return true;
  };

  const buildManualOrderPayload = () => {
    const cc = String(countryCode).replace(/\D/g, '') || tenantDefaults.phoneCountryCode;
    const mobile = String(localMobile).replace(/\D/g, '');
    const clientMobile = `${cc}${mobile}`;
    const resolvedQuantity = Number(quantity) || 1;

    return {
      bookingMethod: 'MANUAL',
      serviceId: Number(primaryService.id),
      subserviceId: primaryPackage.subserviceId ? Number(primaryPackage.subserviceId) : null,
      providerId: primaryPackage.providerId ? Number(primaryPackage.providerId) : null,
      offerId: primaryPackage.offerId ? Number(primaryPackage.offerId) : null,
      hasExtraPurchase,
      extraBuyNotes: hasExtraPurchase ? extraBuyNotes : null,
      extraBuyPricing: hasExtraPurchase ? extraBuyPricing : 0,
      items: [
        ...selectedPackages.map((pkg) => ({
          variantId: Number(pkg.variantId),
          quantity: resolvedQuantity,
          meta: { type: 'main', serviceId: Number(pkg.serviceId) },
        })),
        ...Object.entries(selectedAddons)
          .filter(([variantId]) => catalogAddons.some((a) => String(a.variantId) === variantId))
          .map(([variantId, qty]) => ({
            variantId: Number(variantId),
            quantity: Number(qty) || 1,
            meta: { type: 'addon' },
          })),
      ],
      clientName: clientName.trim(),
      clientMobile,
      clientEmail: clientEmail.trim() || null,
      scheduledDate,
      scheduledStart: normalizeTimeForApi(scheduledStart),
      scheduledEnd: normalizeTimeForApi(
        scheduledEndComputed || addMinutesToTime(scheduledStart, effectiveSlotDurationMinutes),
      ),
      paymentOption,
      referralCode: referralApplied || null,
      notes: notes.trim() || null,
      meta: {
        countryCode: cc,
        localMobile: mobile,
        variantId: primaryPackage.variantId,
        variantIds: selectedPackages.map((pkg) => pkg.variantId),
        variantExternalId: primaryPackage.externalId,
        serviceExternalId: primaryService.externalId,
        durationMinutes: effectiveSlotDurationMinutes ?? primaryPackage.durationMinutes,
        serviceName: primaryService.serviceName,
        serviceNames: selectedServiceLabels,
        variantName: primaryPackage.name,
        variantNames: selectedPackageLabels,
        listPrice: pricing.listPrice,
        effectivePrice: pricing.effectivePrice,
        paymentMode: primaryPackage.paymentMode,
        advanceAmount: primaryPackage.advanceAmount,
        minimumPayableAmount: primaryPackage.minimumPayableAmount,
        balanceAmount: primaryPackage.balanceAmount,
        payableAmount: effectivePricing.payableAmount,
        providerId: primaryPackage.providerId,
        seatId: slotSelection?.seatId ?? null,
        seatNumber: slotSelection?.seatNumber ?? null,
        seatLabel: slotSelection?.seatLabel ?? null,
        resourceId: slotSelection?.resourceId ?? null,
        resourceName: slotSelection?.resourceName ?? null,
        slotIso: slotSelection?.iso ?? null,
      },
    };
  };

  const createManualBookingOrder = async () => {
    const createResponse = await bookingService.createManualCatalogOrder(buildManualOrderPayload());
    const orderId = bookingService.resolveCreatedCatalogOrderId(createResponse);
    if (!orderId) {
      throw new Error(t('booking.manualPaymentCollectionFailed'));
    }
    return { orderId, createResponse };
  };

  const handleProceedToPayment = async () => {
    if (!validateManualBookingForm()) return;

    setSubmitting(true);
    try {
      const { orderId, createResponse } = await createManualBookingOrder();
      const { qrUrl, paymentUrl } =
        bookingService.resolveCreatedCatalogOrderPaymentData(createResponse);
      setPaymentOrderId(orderId);
      setPaymentQrUrl(qrUrl);
      setPaymentLinkUrl(paymentUrl);
      setPaymentModalOpen(true);
    } catch (e) {
      toast.error(e.message || t('booking.manualFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitPastBooking = async () => {
    if (!isPastSessionDate || !validateManualBookingForm()) return;

    const payableAmount = Number(effectivePricing.payableAmount) || 0;

    setSubmitting(true);
    try {
      const { orderId } = await createManualBookingOrder();
      await bookingService.updateCatalogOrderStatus(orderId, {
        orderStatus: paymentOption === 'FULL' ? 'COMPLETED' : 'CONFIRMED',
        paymentStatus: 'PAID',
        razorpayOrderId: String(orderId),
        razorpayPaymentId: `PAST-${orderId}-${Date.now()}`,
        amountPaid: payableAmount.toFixed(2),
        // Backend enum: CASH | ONLINE | QR | CREDIT_CARD | PAYMENT_GATEWAY
        mode: selectedPaymentMethod,
      });
      handlePaymentSuccess();
    } catch (e) {
      toast.error(e.message || t('booking.manualFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const paymentModalSummaryRequest = useMemo(() => {
    if (!primaryService || !primaryPackage || !selectedPackages.length) return null;
    return {
      serviceId: primaryService.id,
      variantId: primaryPackage.variantId,
      quantity: Number(quantity) || 1,
      clientName: clientName.trim(),
      clientMobile: clientMobileForApi,
      clientEmail: clientEmail.trim(),
      notes: notes.trim(),
      referralCode: referralApplied || '',
      items: previewSummaryItems,
      hasExtraPurchase,
      extraBuyNotes: hasExtraPurchase ? extraBuyNotes : null,
      extraBuyPricing: hasExtraPurchase ? extraBuyPricing : 0,
    };
  }, [
    primaryService,
    primaryPackage,
    selectedPackages.length,
    quantity,
    clientName,
    clientMobileForApi,
    clientEmail,
    notes,
    referralApplied,
    previewSummaryItems,
    hasExtraPurchase,
    extraBuyNotes,
    extraBuyPricing,
  ]);

  const handlePaymentSuccess = () => {
    toast.success(t('booking.manualSuccess'));
    navigate('/dashboard/booking');
  };

  if (catalogLoading) {
    return (
      <PageWrapper
        title={t('booking.manualTitle')}
        subtitle={t('booking.manualSubtitle')}
        icon={ShoppingCart}
      >
        <SpinnerPage label={t('booking.manualLoadingCatalog')} />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={t('booking.manualTitle')}
      subtitle={t('booking.manualSubtitle')}
      icon={ShoppingCart}
      headerRight={(
        <Button variant="ghost" size="sm" onClick={loadCatalog} title={t('booking.manualRefresh')}>
          <RefreshCw size={14} />
        </Button>
      )}
      contentClass="!p-0"
    >
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left — Service & packages */}
        <aside className="w-full lg:w-[292px] xl:w-[308px] shrink-0 border-r border-[#e9edef] bg-white flex flex-col min-h-0">
          <div className="shrink-0 px-3 py-2.5 border-b border-[#e9edef] bg-[#f8fafc]">
            <h2 className="text-[12px] font-medium text-[#374151] leading-snug">
              {t('booking.manualSelectServicePackage')}
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-2 bg-white">
            <ManualBookingCatalogSidebar
              catalogServices={catalogServices}
              selectedServiceId={selectedServiceId}
              selectedPricingIds={selectedPricingIds}
              selectedAddons={selectedAddons}
              onSelectService={handleSelectService}
              onTogglePackage={handleTogglePackage}
              onToggleAddon={handleToggleAddon}
              packageKey={packageKey}
              packageTitle={packageTitle}
              formatPrice={formatPrice}
              currencyFallback={tenantDefaults.currencyCode}
              t={t}
            />
          </div>
        </aside>

        {/* Center — POS checkout form */}
        <main className="flex-1 min-w-0 overflow-y-auto bg-[#e8ecf1] p-3 sm:p-4">
          {!selectedServiceId ? (
            <div className="bg-white rounded-2xl border border-[#e9edef] shadow-sm p-6 text-center max-w-md mx-auto mt-8">
              <div className="w-12 h-12 rounded-2xl bg-[#dbeafe] text-[#1d4ed8] flex items-center justify-center mx-auto mb-3">
                <Package size={22} />
              </div>
              <p className="text-[13px] font-semibold text-[#111b21]">{t('booking.manualStepService')}</p>
              <p className="text-[12px] text-[#8696a0] mt-1">{t('booking.manualPickServiceHint')}</p>
            </div>
          ) : !hasSelectedPackages ? (
            <div className="bg-white rounded-2xl border border-[#e9edef] shadow-sm p-6 text-center max-w-md mx-auto mt-8">
              <div className="w-12 h-12 rounded-2xl bg-[#dbeafe] text-[#1d4ed8] flex items-center justify-center mx-auto mb-3">
                <Sparkles size={22} />
              </div>
              <p className="text-[13px] font-semibold text-[#111b21]">{t('booking.manualSelectPackage')}</p>
              <p className="text-[12px] text-[#8696a0] mt-1">
                {t('booking.manualSelectPackagesHint', t('booking.manualSelectPackageHint'))}
              </p>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto w-full min-w-0">
              <div className="bg-white rounded-2xl border border-[#e9edef] shadow-[0_8px_30px_rgba(15,23,42,0.06)] overflow-hidden">
                <div className="divide-y divide-[#f0f2f5]">
                  <PosSection
                    title={t('booking.manualCustomerDetails')}
                    icon={User}
                    compact
                    done={Boolean(clientName.trim() && localMobile.trim())}
                  >
                    <div className="rounded-xl border border-[#e8edf2] bg-gradient-to-b from-[#f8fafc] to-white p-4 space-y-4">
                      <CustomerDetailField label={t('booking.manualClientName')} required>
                        <div ref={customerNameSearchRef} className="relative">
                          <input
                            type="text"
                            value={clientName}
                            onChange={handleClientNameChange}
                            onFocus={() => reopenContactDropdownIfPossible('name')}
                            placeholder={t('booking.manualClientNamePlaceholder')}
                            className={`${customerInputClass}${contactSearchLoading && contactSearchSource === 'name' ? ' pr-9' : ''}`}
                            autoComplete="off"
                            aria-autocomplete="list"
                            aria-expanded={
                              contactDropdownOpen &&
                              contactSearchSource === 'name' &&
                              contactSuggestions.length > 0
                            }
                          />
                          {contactSearchLoading && contactSearchSource === 'name' ? (
                            <Loader2
                              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#1d4ed8] animate-spin"
                              size={14}
                              aria-hidden
                            />
                          ) : null}
                          {contactDropdownOpen &&
                          contactSearchSource === 'name' &&
                          contactSuggestions.length > 0 ? (
                            <ContactSuggestionsDropdown
                              contacts={contactSuggestions}
                              onSelect={handleSelectContactSuggestion}
                              loadingLabel={t(
                                'booking.manualContactSuggestions',
                                'Matching contacts',
                              )}
                            />
                          ) : null}
                        </div>
                      </CustomerDetailField>

                      <CustomerDetailField label={t('booking.manualPhone')} required>
                        <div
                          ref={customerPhoneSearchRef}
                          className="relative"
                          onFocusCapture={() => reopenContactDropdownIfPossible('phone')}
                        >
                          <PhoneNumberField
                            plain
                            hideCountryFlag
                            placeholder={t('booking.manualPhonePlaceholder')}
                            countryCode={countryCode}
                            onCountryCodeChange={setCountryCode}
                            phone={localMobile}
                            onPhoneChange={handleLocalMobileChange}
                          />
                          {contactSearchLoading && contactSearchSource === 'phone' ? (
                            <Loader2
                              className="pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2 text-[#1d4ed8] animate-spin"
                              size={14}
                              aria-hidden
                            />
                          ) : null}
                          {contactDropdownOpen &&
                          contactSearchSource === 'phone' &&
                          contactSuggestions.length > 0 ? (
                            <ContactSuggestionsDropdown
                              contacts={contactSuggestions}
                              onSelect={handleSelectContactSuggestion}
                              loadingLabel={t(
                                'booking.manualContactSuggestions',
                                'Matching contacts',
                              )}
                            />
                          ) : null}
                        </div>
                      </CustomerDetailField>

                      <CustomerDetailField label={t('booking.manualEmail')}>
                        <input
                          type="email"
                          value={clientEmail}
                          onChange={(e) => setClientEmail(e.target.value)}
                          placeholder={t('booking.manualEmailPlaceholder')}
                          className={customerInputClass}
                          autoComplete="email"
                        />
                      </CustomerDetailField>
                    </div>
                  </PosSection>

                  <PosSection
                    title={t(isPastSessionDate ? 'booking.manualPastSchedule' : 'booking.manualSchedule')}
                    icon={Calendar}
                    done={Boolean(scheduledStart)}
                    action={scheduledStart ? (
                      isPastSessionDate ? (
                        <span className="inline-flex items-center max-w-[55%] px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#64748b] bg-[#f8fafc] border border-[#e2e8f0] shrink-0 tabular-nums truncate">
                          {formatSlotTime12(scheduledStart)}
                          {scheduledEndComputed ? ` – ${formatSlotTime12(scheduledEndComputed)}` : ''}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleClearSeatSelection}
                          className="inline-flex items-center gap-1.5 max-w-[55%] px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#1d4ed8] bg-[#eff6ff] border border-[#bfdbfe] hover:bg-[#dbeafe] transition-colors shrink-0"
                        >
                          <span className="tabular-nums truncate">
                            {formatSlotTime12(scheduledStart)}
                            {scheduledEndComputed ? ` – ${formatSlotTime12(scheduledEndComputed)}` : ''}
                          </span>
                          <X size={11} className="opacity-60 shrink-0" />
                        </button>
                      )
                    ) : null}
                  >
                    <div className="rounded-xl border border-[#e8edf2] bg-gradient-to-b from-[#f8fafc] to-white p-4 space-y-4 mb-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {isPastSessionDate ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]">
                            {slotsLoading ? (
                              <Loader2 size={11} className="animate-spin shrink-0" />
                            ) : null}
                            {t(slotsLoading ? 'booking.manualPastDateBookingLoading' : 'booking.manualPastDateBooking')}
                          </span>
                        ) : slotStats.loading ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#f1f5f9] text-[#64748b] border border-[#e2e8f0]">
                            <Loader2 size={11} className="animate-spin shrink-0" />
                            {t('booking.manualLoadingSlots')}
                          </span>
                        ) : slotStats.count > 0 ? (
                          <>
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#ecfdf5] text-[#059669] border border-[#bbf7d0]">
                              {t('booking.manualSlotsCount').replace('{{count}}', String(slotStats.count))}
                            </span>
                            {slotStats.durationText ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]">
                                {t('booking.manualSessionEach').replace('{{duration}}', slotStats.durationText)}
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#f8fafc] text-[#64748b] border border-[#e2e8f0]">
                            {t('booking.manualNoSlots')}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_6.5rem] gap-4 sm:gap-3">
                        <CustomerDetailField label={t('booking.manualDateShort')} required>
                          <div className={scheduleDatePickerWrapClass}>
                            <OfferDatePicker
                              value={scheduledDate}
                              onChange={(date) => {
                                setScheduledDate(date);
                                handleClearSeatSelection();
                              }}
                              minDate={sessionMinDate}
                              placeholder={t('booking.manualDatePlaceholder')}
                              ariaLabel={t('booking.manualDate')}
                              chooseDateLabel={t('booking.manualChooseDate')}
                              dateLocale={dateLocale}
                              panelId="manual-booking-session-date"
                            />
                          </div>
                        </CustomerDetailField>

                        <CustomerDetailField label={t('booking.manualQuantity')}>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={quantity}
                            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                            className={`${customerInputClass} text-center tabular-nums`}
                          />
                        </CustomerDetailField>
                      </div>
                    </div>

                    {!isPastSessionDate ? (
                      <ManualBookingSeatPicker
                        model={slotTheaterModel}
                        loading={slotsLoading}
                        selectedTime={scheduledStart}
                        selectedSeatId={selectedSeatId}
                        durationMinutes={effectiveSlotDurationMinutes}
                        onSelect={handleSeatSelection}
                        t={t}
                      />
                    ) : null}
                  </PosSection>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Right — Booking summary */}
        <aside className="w-full lg:w-[280px] xl:w-[300px] shrink-0 border-l border-[#e9edef] bg-[#f8fafc] flex flex-col min-h-0">
          <div className="shrink-0 px-3 py-2.5 border-b border-[#e9edef] bg-white flex items-center justify-between gap-2">
            <h2 className="text-[12px] font-medium text-[#374151] leading-snug">
              {t('booking.manualOrderSummary')}
            </h2>
            {isSummaryPricingPending && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#eff6ff] text-[10px] font-medium text-[#1d4ed8] shrink-0 border border-[#bfdbfe]">
                <Loader2 size={10} className="animate-spin shrink-0" />
                {t('booking.manualSummaryUpdating')}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 modal-scrollbar">
            <SummaryCard>
              <div className="space-y-2">
                <SummaryRow
                  label={t('booking.manualService')}
                  value={
                    selectedServiceLabels.length
                      ? selectedServiceLabels.join(', ')
                      : (selectedService?.serviceName ?? '—')
                  }
                />
                <SummaryRow
                  label={t('booking.manualPackage')}
                  value={
                    selectedPackageLabels.length
                      ? selectedPackageLabels.join(', ')
                      : '—'
                  }
                />
                {hasSelectedPackages ? (
                  <>
                    <SummaryRow label={t('booking.manualQuantity')} mono value={String(quantity)} />
                    <SummaryRow label={t('booking.manualUnitPrice')} mono>
                      {isSummaryPricingPending ? (
                        <SummaryAmountShimmer className="w-14" />
                      ) : isSummaryPricingReady ? (
                        formatPrice(
                          effectivePricing.listPrice,
                          summaryCurrencyCode,
                          tenantDefaults.currencyCode,
                        )
                      ) : (
                        '—'
                      )}
                    </SummaryRow>
                  </>
                ) : null}
                {scheduledStart ? (
                  <SummaryRow label={t('booking.manualSlot')} mono>
                    <span className="block">
                      {scheduledDate}
                      <span className="block text-[#64748b] text-[11px] mt-0.5">
                        {formatSlotTime12(scheduledStart)}
                        {scheduledEndComputed ? ` – ${formatSlotTime12(scheduledEndComputed)}` : ''}
                      </span>
                    </span>
                  </SummaryRow>
                ) : null}
              </div>

              {(isSummaryPricingPending && Object.keys(selectedAddons).length > 0)
              || addonSummaryItems.length > 0
              || Object.keys(selectedAddons).length > 0 ? (
                <div className="mt-2.5 pt-2.5 border-t border-[#eef2f6] space-y-2">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-[#94a3b8]">
                    {t('booking.manualCatalogAddons')}
                  </p>
                  {isSummaryPricingPending
                    ? Object.entries(selectedAddons).map(([variantId]) => {
                      const addon = catalogAddons.find((a) => String(a.variantId) === variantId);
                      if (!addon) return null;
                      return (
                        <SummaryRow key={variantId} label={addon.name || t('booking.manualAddonFallback')} mono>
                          <SummaryAmountShimmer className="w-12" />
                        </SummaryRow>
                      );
                    })
                    : addonSummaryItems.length > 0
                      ? addonSummaryItems.map((item) => (
                        <SummaryRow
                          key={item.variantId}
                          label={item.variantName || t('booking.manualAddonFallback')}
                          mono
                          value={`+${formatPrice(item.lineTotal ?? item.grossAmount, summaryCurrencyCode, tenantDefaults.currencyCode)}`}
                        />
                      ))
                      : Object.entries(selectedAddons).map(([variantId]) => {
                        const addon = catalogAddons.find((a) => String(a.variantId) === variantId);
                        if (!addon) return null;
                        return (
                          <SummaryRow
                            key={variantId}
                            label={addon.name || t('booking.manualAddonFallback')}
                            mono
                            value={`+${formatPrice(addon.effectivePrice ?? addon.price, addon.currencyCode, tenantDefaults.currencyCode)}`}
                          />
                        );
                      })}
                </div>
              ) : null}
            </SummaryCard>

            <SummaryCard title={t('booking.manualOtherItems')}>
              {extraItems.length > 0 ? (
                <div className="space-y-1.5 mb-2.5">
                  {extraItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#e8edf2] bg-white px-2.5 py-1.5"
                    >
                      <span className="min-w-0 flex-1 truncate text-[12px] text-[#374151]">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[12px] tabular-nums text-[#111827]">
                          {formatPrice(item.price, summaryCurrencyCode, tenantDefaults.currencyCode)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExtraItem(item.id)}
                          className="w-5 h-5 rounded-full bg-[#f1f5f9] hover:bg-[#fee2e2] text-[#64748b] hover:text-[#dc2626] flex items-center justify-center transition-colors"
                          title={t('booking.manualOtherItemRemove')}
                          aria-label={t('booking.manualOtherItemRemove')}
                        >
                          <X size={10} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mb-2.5 text-[11px] leading-relaxed text-[#94a3b8]">
                  {t('booking.manualOtherItemsEmpty')}
                </p>
              )}

              <button
                type="button"
                onClick={() => setExtraItemsModalOpen(true)}
                className="w-full h-9 px-2.5 rounded-lg border border-dashed border-[#bfdbfe] bg-[#eff6ff]/60 hover:bg-[#eff6ff] text-[#1d4ed8] text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus size={13} strokeWidth={2.5} />
                {t('booking.manualOtherItemAddButton')}
              </button>
            </SummaryCard>

            <SummaryCard>
              {orderSummaryError && !isSummaryPricingPending ? (
                <div className="mb-2.5 flex items-start gap-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-2.5 py-2">
                  <p className="flex-1 min-w-0 text-[11px] leading-snug text-[#92400e]">
                    {t('booking.manualSummaryFailed')}
                  </p>
                  <button
                    type="button"
                    onClick={loadOrderSummary}
                    className="shrink-0 text-[11px] font-medium text-[#b45309] hover:text-[#92400e] underline underline-offset-2"
                  >
                    {t('booking.manualSummaryRetry')}
                  </button>
                </div>
              ) : null}

              {isSummaryPricingPending ? (
                <OrderSummaryPricingSkeleton label={t('booking.manualSummaryLoading')} />
              ) : isSummaryPricingReady ? (
                <div className="space-y-2">
                  <SummaryRow
                    label={t('booking.manualSubtotal')}
                    mono
                    value={formatPrice(effectivePricing.subtotal, summaryCurrencyCode, tenantDefaults.currencyCode)}
                  />

                  {effectivePricing.offerDiscount > 0 ? (
                    <SummaryRow
                      label={t('booking.manualOfferDiscount')}
                      mono
                      value={`-${formatPrice(effectivePricing.offerDiscount, summaryCurrencyCode, tenantDefaults.currencyCode)}`}
                      valueClassName="text-[#059669]"
                    />
                  ) : null}

                  {effectivePricing.referralDiscount > 0 ? (
                    <SummaryRow
                      label={t('booking.manualReferralDiscount')}
                      mono
                      value={`-${formatPrice(effectivePricing.referralDiscount, summaryCurrencyCode, tenantDefaults.currencyCode)}`}
                      valueClassName="text-[#059669]"
                    />
                  ) : null}

                  {effectivePricing.discountAmount > 0
                    && !effectivePricing.offerDiscount
                    && !effectivePricing.referralDiscount ? (
                    <SummaryRow
                      label={t('booking.manualDiscount')}
                      mono
                      value={`-${formatPrice(effectivePricing.discountAmount, summaryCurrencyCode, tenantDefaults.currencyCode)}`}
                      valueClassName="text-[#059669]"
                    />
                  ) : null}

                  {effectivePricing.totalTax > 0 ? (
                    <SummaryRow
                      label={t('booking.manualTax')}
                      mono
                      value={formatPrice(effectivePricing.totalTax, summaryCurrencyCode, tenantDefaults.currencyCode)}
                    />
                  ) : null}

                  {creditCardFeeRow ? (
                    <SummaryRow
                      label={creditCardFeeRow.label}
                      mono
                      value={formatPrice(
                        creditCardFeeRow.fee,
                        summaryCurrencyCode,
                        tenantDefaults.currencyCode,
                      )}
                    />
                  ) : null}

                  {extraBuyPricing > 0 ? (
                    <SummaryRow
                      label={t('booking.manualOtherItems')}
                      mono
                      value={`+${formatPrice(extraBuyPricing, summaryCurrencyCode, tenantDefaults.currencyCode)}`}
                    />
                  ) : null}

                  <div className="mt-2 pt-2.5 border-t border-[#e2e8f0] flex justify-between items-center gap-3">
                    <span className="text-[12px] font-medium text-[#111827]">{t('booking.manualTotal')}</span>
                    <span className="text-[14px] font-semibold text-[#1d4ed8] tabular-nums">
                      {formatPrice(effectivePricing.payableAmount, summaryCurrencyCode, tenantDefaults.currencyCode)}
                    </span>
                  </div>

                  {paymentOption === 'ADVANCE' && effectivePricing.balanceAmount > 0 ? (
                    <SummaryRow
                      label={t('booking.manualBalanceDue')}
                      mono
                      value={formatPrice(effectivePricing.balanceAmount, summaryCurrencyCode, tenantDefaults.currencyCode)}
                      valueClassName="text-[#64748b] text-[11px]"
                    />
                  ) : null}
                </div>
              ) : hasSelectedPackages ? (
                <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                  {t('booking.manualSummaryWaiting')}
                </p>
              ) : (
                <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                  {t('booking.manualSelectPackage')}
                </p>
              )}
            </SummaryCard>

            {isPastSessionDate && hasSelectedPackages ? (
              <SummaryCard title={t('booking.pastPaymentModeLabel')} icon={CreditCard}>
                <div className="grid grid-cols-2 gap-1.5">
                  {MANUAL_BOOKING_PAYMENT_MODE_OPTIONS.map((method) => {
                    const Icon = method.icon;
                    const active = selectedPaymentMethod === method.id;
                    const label = t(
                      tenantDefaults.countryCode === 'BR' && method.labelKeyBr
                        ? method.labelKeyBr
                        : method.labelKey,
                    );
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setSelectedPaymentMethod(method.id)}
                        className={[
                          'flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors',
                          active
                            ? 'border-[#1d4ed8] bg-[#eff6ff]'
                            : 'border-[#e8edf2] bg-white hover:border-[#bfdbfe] hover:bg-[#fafbfc]',
                        ].join(' ')}
                      >
                        <span
                          className={[
                            'w-6 h-6 rounded-md flex items-center justify-center shrink-0',
                            active ? 'bg-[#1d4ed8] text-white' : 'bg-[#f1f5f9] text-[#64748b]',
                          ].join(' ')}
                        >
                          <Icon size={13} strokeWidth={active ? 2.2 : 1.8} />
                        </span>
                        <span
                          className={`text-[12px] leading-tight min-w-0 truncate ${
                            active ? 'font-medium text-[#1e40af]' : 'font-normal text-[#374151]'
                          }`}
                        >
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </SummaryCard>
            ) : null}

            <SummaryCard title={t('booking.manualPaymentRemarks')}>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('booking.manualPaymentRemarksPlaceholder')}
                rows={2}
                className={`${summaryFieldClass} resize-none`}
              />
            </SummaryCard>

            {hasSelectedPackages ? (
              <SummaryCard title={t('booking.manualReferralCode')} icon={Tag}>
                {referralApplied ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0] px-2.5 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <BadgeCheck size={14} className="text-[#16a34a] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[#15803d] tracking-wide">{referralApplied}</p>
                        {referralData && (referralData.discount_type || referralData.discountType) ? (
                          <p className="text-[10px] text-[#16a34a] leading-snug mt-0.5">
                            {(referralData.discount_type || referralData.discountType) === 'PERCENTAGE'
                              ? t('booking.manualReferralPercentOff').replace(
                                '{{value}}',
                                String(referralData.discount_value ?? referralData.discountValue ?? ''),
                              )
                              : t('booking.manualReferralAmountOff').replace(
                                '{{amount}}',
                                formatPrice(
                                  referralData.discount_value ?? referralData.discountValue ?? 0,
                                  pricing.currencyCode,
                                  tenantDefaults.currencyCode,
                                ),
                              )}
                          </p>
                        ) : referralData?.message ? (
                          <p className="text-[10px] text-[#16a34a] leading-snug mt-0.5">{referralData.message}</p>
                        ) : null}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveReferral}
                      className="shrink-0 w-6 h-6 rounded-full bg-[#dcfce7] hover:bg-[#bbf7d0] text-[#16a34a] flex items-center justify-center transition-colors"
                      title={t('booking.manualReferralRemove')}
                    >
                      <X size={11} />
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={referralInput}
                        onChange={(e) => {
                          setReferralInput(e.target.value.toUpperCase());
                          if (referralError) setReferralError('');
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handleValidateReferral()}
                        placeholder={t('booking.manualReferralPlaceholder')}
                        maxLength={30}
                        className={[
                          summaryFieldClass,
                          'flex-1 h-9 uppercase font-medium',
                          'placeholder:normal-case',
                          referralError
                            ? 'border-[#f87171] focus:border-[#ef4444] focus:ring-[#ef4444]/15 bg-[#fff5f5]'
                            : '',
                        ].join(' ')}
                      />
                      <button
                        type="button"
                        onClick={handleValidateReferral}
                        disabled={referralValidating || !referralInput.trim()}
                        className={[
                          'h-9 px-3 rounded-lg text-[11px] font-medium flex items-center gap-1 shrink-0 transition-colors',
                          referralValidating || !referralInput.trim()
                            ? 'bg-[#e5e7eb] text-[#9ca3af] cursor-not-allowed'
                            : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white',
                        ].join(' ')}
                      >
                        {referralValidating ? <Loader2 size={11} className="animate-spin" /> : null}
                        {t('booking.manualReferralApply')}
                      </button>
                    </div>
                    {referralError ? (
                      <p className="text-[11px] text-[#dc2626] flex items-center gap-1 mt-1.5">
                        <X size={11} className="shrink-0" />
                        {referralError}
                      </p>
                    ) : null}
                  </div>
                )}
              </SummaryCard>
            ) : null}

            {hasSelectedPackages ? (
              <SummaryCard title={t('booking.manualStepPayment')} icon={CreditCard}>
                <div className="space-y-1.5">
                  {paymentOptions.map((opt) => {
                    const active = paymentOption === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPaymentOption(opt.value)}
                        className={[
                          'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg border text-left transition-colors',
                          active
                            ? 'border-[#1d4ed8] bg-[#eff6ff]'
                            : 'border-[#e8edf2] bg-white hover:border-[#bfdbfe] hover:bg-[#fafbfc]',
                        ].join(' ')}
                      >
                        <span
                          className={[
                            'w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0',
                            active ? 'border-[#1d4ed8]' : 'border-[#cbd5e1]',
                          ].join(' ')}
                        >
                          {active ? <span className="w-1.5 h-1.5 rounded-full bg-[#1d4ed8]" /> : null}
                        </span>
                        <span className="flex-1 min-w-0 flex items-center justify-between gap-2">
                          <span className={`text-[12px] ${active ? 'font-medium text-[#1e40af]' : 'font-normal text-[#374151]'}`}>
                            {t(opt.labelKey)}
                          </span>
                          <span className={`text-[12px] tabular-nums shrink-0 ${active ? 'text-[#1d4ed8]' : 'text-[#64748b]'}`}>
                            {isSummaryPricingPending ? (
                              <Skeleton className="h-3 w-12" rounded="md" aria-hidden />
                            ) : isSummaryPricingReady ? (
                              formatPrice(
                                paymentOptionAmountsWithExtras[opt.value],
                                summaryCurrencyCode,
                                tenantDefaults.currencyCode,
                              )
                            ) : (
                              '—'
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </SummaryCard>
            ) : null}
          </div>

          <div className="px-3 py-3 border-t border-[#e9edef] bg-white shrink-0">
            {isSummaryPricingPending && hasSelectedPackages ? (
              <p className="text-[10px] text-center text-[#64748b] leading-snug mb-2">
                {t('booking.manualSummaryHoldHint')}
              </p>
            ) : null}
            <button
              type="button"
              disabled={
                submitting
                || !hasSelectedPackages
                || !clientName.trim()
                || !localMobile.trim()
                || !scheduledStart
                || isSummaryPricingPending
                || (hasSelectedPackages && !isSummaryPricingReady)
              }
              onClick={isPastSessionDate ? handleSubmitPastBooking : handleProceedToPayment}
              className={`w-full h-10 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                !hasSelectedPackages
                || !clientName.trim()
                || !localMobile.trim()
                || !scheduledStart
                || isSummaryPricingPending
                || (hasSelectedPackages && !isSummaryPricingReady)
                  ? 'bg-[#e5e7eb] text-[#9ca3af] cursor-not-allowed'
                  : 'bg-[#1d4ed8] hover:bg-[#1e40af] text-white shadow-sm active:scale-[0.99]'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  {t('booking.manualCreatingBooking')}
                </>
              ) : isSummaryPricingPending ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  {t('booking.manualSummaryLoading')}
                </>
              ) : isPastSessionDate ? (
                <>
                  {t('booking.manualSubmitBooking')}
                  <CheckCircle2 size={13} strokeWidth={2.5} />
                </>
              ) : (
                <>
                  {t('booking.manualProceedPayment')}
                  <ArrowRight size={13} strokeWidth={2.5} />
                </>
              )}
            </button>
          </div>
        </aside>
      </div>

      <ManualBookingOtherItemsModal
        isOpen={extraItemsModalOpen}
        onClose={() => setExtraItemsModalOpen(false)}
        onAdd={handleAddExtraItem}
        currencyCode={summaryCurrencyCode || tenantDefaults.currencyCode}
      />

      <ManualBookingPaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        orderId={paymentOrderId}
        paymentOption={paymentOption}
        pricing={effectivePricing}
        qrUrl={paymentQrUrl}
        paymentLinkUrl={paymentLinkUrl}
        summaryRequest={paymentModalSummaryRequest}
        bookingSummary={{
          clientName: clientName.trim(),
          serviceName: selectedServiceLabels.join(', ') || primaryService?.serviceName || '',
          packageName: selectedPackageLabels.join(', '),
          slot: scheduledStart
            ? `${scheduledDate} · ${formatSlotTime12(scheduledStart)}`
            : '',
        }}
        countryCode={tenantDefaults.countryCode}
        onSuccess={handlePaymentSuccess}
      />
    </PageWrapper>
  );
};

export default ManualBookingPage;