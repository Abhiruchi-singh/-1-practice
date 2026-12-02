import React from 'react';
import {
  ArrowLeft,
  Play,
  Video,
  Calendar,
  Clock,
  Save,
  CheckCircle2,
  Mail,
  XCircle,
  Loader2,
  Phone,
  Hash,
  Banknote,
  ChevronRight,
  MessageCircle,
  Star,
  AlertCircle,
  Trash2,
  Globe,
  CreditCard,
  User,
  UserRound,
  FileText,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import bookingService, {
  normalizeBookingsContainer,
  normalizeBookingRow,
  findBookingRowById,
  isTerminalCatalogOrderStatus,
  getCatalogPaymentStatusMeta,
  normalizeCatalogPaymentStatus,
} from '../../services/bookingService';
import {
  fetchSessionNotesByBooking,
  createSessionNote,
  updateSessionNote,
  deleteSessionNote,
} from '../../services/sessionNotesService';
import { Card } from '../ui';
import { getAuthItem } from '../../utils/authSessionStorage.js';
import { useToast } from '../shared/Toast';
import CatalogCustomerDetailsModal from './CatalogCustomerDetailsModal';
import CatalogPaymentDetailsModal from './CatalogPaymentDetailsModal';
import CatalogOrderStatusModal from './CatalogOrderStatusModal';
import { useLanguage } from '../../i18n';

/* ─── helpers ─── */
const AVATAR_PALETTE = [
  'bg-[#dbeafe] text-[#1e40af]',
  'bg-violet-50 text-violet-600',
  'bg-indigo-50 text-indigo-700',
  'bg-orange-50 text-orange-600',
  'bg-pink-50 text-pink-600',
  'bg-sky-50 text-sky-700',
  'bg-amber-50 text-amber-700',
  'bg-cyan-50 text-cyan-700',
];
const avatarColor = (name = '') =>
  AVATAR_PALETTE[(name.charCodeAt(0) || 0) % AVATAR_PALETTE.length];

/** Amount without currency symbol; optional code suffix if present and not INR */
const formatAmountPlain = (price, currency) => {
  const n = Number.parseFloat(price ?? 0);
  if (Number.isNaN(n)) return '—';
  const num = n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  const c = (currency || '').trim();
  if (!c || c.toUpperCase() === 'INR') return num;
  return `${num} ${c}`;
};

const InfoRow = ({ label, value, icon: Icon, accent, sentenceCaseLabel, inGrid }) => (
  <div
    className={`flex items-start gap-3 ${inGrid ? 'min-h-0 flex-1' : 'py-3 border-b border-slate-50 last:border-0'}`}
  >
    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${accent || 'bg-slate-50'}`}>
      <Icon size={13} className="text-slate-400" />
    </div>
    <div className="min-w-0 flex-1">
      <p
        className={`mb-0.5 ${
          sentenceCaseLabel
            ? 'text-[10px] font-semibold text-slate-500 tracking-tight'
            : 'text-[9px] font-bold text-slate-400 uppercase tracking-widest'
        }`}
      >
        {label}
      </p>
      <p className="text-[12px] font-semibold text-slate-900 leading-snug break-words">{value || '—'}</p>
    </div>
  </div>
);

/** Session info grid cell — pairs into rows without leaving empty grid slots */
const SessionInfoCell = ({ children, spanFull }) => (
  <div
    className={`flex min-h-0 min-w-0 bg-white px-4 py-3 ${spanFull ? 'md:col-span-2' : ''}`}
  >
    <div className="flex min-h-0 w-full flex-1 flex-col">{children}</div>
  </div>
);

const formatApiDateTime = (iso) => {
  if (!iso || typeof iso !== 'string') return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
};

const paidStatusDisplay = (ps) => {
  if (ps === null || ps === undefined || ps === '') return 'Pending';
  if (String(ps).toLowerCase() === 'success') return 'Paid';
  return String(ps);
};

/* ─── main component ─── */
const SessionDetails = () => {
  const location = useLocation();
  const navigate  = useNavigate();
  const toast = useToast();
  const { t } = useLanguage();
  const { booking } = location.state || {};

  const [currentBooking, setCurrentBooking] = React.useState(() =>
    booking ? normalizeBookingRow(booking) : null
  );
  const [pastBookings, setPastBookings]     = React.useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = React.useState(true);
  const [selectedHistoryId, setSelectedHistoryId] = React.useState(() => {
    const b = booking ? normalizeBookingRow(booking) : null;
    return b?.booking_id ?? b?.s_no ?? b?.pk_id ?? null;
  });
  const [isUpdatingStatus, setIsUpdatingStatus] = React.useState(false);
  const [customerModalOpen, setCustomerModalOpen] = React.useState(false);
  const [customerModalSubmitting, setCustomerModalSubmitting] = React.useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = React.useState(false);
  const [paymentModalSubmitting, setPaymentModalSubmitting] = React.useState(false);
  const [catalogStatusOpen, setCatalogStatusOpen] = React.useState(false);
  const [catalogStatusSubmitting, setCatalogStatusSubmitting] = React.useState(false);
  const [sessionNotes, setSessionNotes] = React.useState([]);
  const [sessionNotesLoading, setSessionNotesLoading] = React.useState(false);
  const [sessionNotesError, setSessionNotesError] = React.useState(null);
  const [newNoteText, setNewNoteText] = React.useState('');
  const [isSavingNewNote, setIsSavingNewNote] = React.useState(false);
  const [editingNoteId, setEditingNoteId] = React.useState(null);
  const [editNoteText, setEditNoteText] = React.useState('');
  const [isSavingEdit, setIsSavingEdit] = React.useState(false);
  const [deletingNoteId, setDeletingNoteId] = React.useState(null);
  const historyLoadedRef = React.useRef(false);

  React.useEffect(() => {
    if (!booking) {
      setCurrentBooking(null);
      return;
    }
    setCurrentBooking(normalizeBookingRow(booking));
  }, [booking]);

  /** Refresh this session from POST /astrologer-appointments so UI matches latest API fields */
  React.useEffect(() => {
    const bid = booking?.booking_id ?? booking?.s_no ?? booking?.pk_id;
    if (bid == null || bid === '') return;
    let cancelled = false;
    (async () => {
      try {
        const res = await bookingService.fetchAppointments();
        if (cancelled || res.status !== 0 || !res.data?.bookings) return;
        const raw = findBookingRowById(res.data.bookings, bid);
        if (raw && !cancelled) setCurrentBooking(normalizeBookingRow(raw));
      } catch {
        /* keep route state on failure */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [booking?.booking_id, booking?.s_no, booking?.pk_id]);

  /* ── handlers ── */
  const getCatalogOrderId = (row) => {
    const candidates = [row?.order_id, row?.orderId, row?.id, row?.booking_id];
    for (const c of candidates) {
      if (c === undefined || c === null || c === '') continue;
      const n = Number(c);
      if (Number.isInteger(n) && n > 0) return n;
    }
    return null;
  };

  const isCatalogueSession = currentBooking?.booking_source === 'catalogue';

  const applyLocalCatalogPatch = (patch) => {
    setCurrentBooking((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      if (patch.client_name != null) next.name = patch.client_name;
      if (patch.client_email != null) next.booking_user_email = patch.client_email;
      if (patch.client_mobile != null) {
        next.booking_user_mobile_no = patch.client_mobile;
        next.phone = patch.client_mobile;
      }
      if (patch.order_status != null || patch.catalog_status != null) {
        const status = String(patch.order_status || patch.catalog_status).toUpperCase();
        next.catalog_status = status;
        next.booking_status = status;
        next.order_status = status;
        next.is_completed = status === 'COMPLETED' ? 'completed' : 'pending';
      }
      if (patch.payment_status != null) {
        const paymentStatus = normalizeCatalogPaymentStatus(patch.payment_status);
        const meta = getCatalogPaymentStatusMeta(paymentStatus);
        next.payment_status = paymentStatus;
        next.catalog_payment_status = paymentStatus;
        next.paid_status = meta.paid_status;
      }
      return next;
    });
  };

  const handleMarkDone = async () => {
    if (!currentBooking) return;

    if (isCatalogueSession) {
      if (isTerminalCatalogOrderStatus(currentBooking.catalog_status)) return;
      try {
        setIsUpdatingStatus(true);
        const orderId = getCatalogOrderId(currentBooking);
        if (!orderId) {
          toast.error(t('booking.catalogStatusUpdateError'));
          return;
        }
        await bookingService.updateTenantCatalogOrderStatus(orderId, 'COMPLETED');
        applyLocalCatalogPatch({ catalog_status: 'COMPLETED', order_status: 'COMPLETED' });
        toast.success(t('booking.catalogStatusUpdated'));
      } catch (err) {
        toast.error(err?.message || t('booking.catalogStatusUpdateError'));
      } finally {
        setIsUpdatingStatus(false);
      }
      return;
    }

    if (currentBooking.is_completed === 'completed') return;
    try {
      setIsUpdatingStatus(true);
      const result = await bookingService.updateBookingStatus({
        order_id:      currentBooking.topup_order_id,
        user_id:       currentBooking.user_id,
        service_type:  currentBooking.service_type?.toLowerCase() || 'consultancy',
        service_id:    currentBooking.service_id,
        astrologer_id: getAuthItem('karmeq_id') ,
        status:        'done',
        mode:          'online',
        duration:      currentBooking.duration ?? 0,
      });
      if (result.status === 0) {
        setCurrentBooking(prev => ({ ...prev, is_completed: 'completed' }));
        alert('Session marked as completed!');
      } else {
        alert(result.message || 'Failed to update status');
      }
    } catch { alert('Error updating status'); }
    finally { setIsUpdatingStatus(false); }
  };

  const handleCustomerDetailsSubmit = async (payload) => {
    if (!currentBooking) return;
    setCustomerModalSubmitting(true);
    try {
      const orderId = getCatalogOrderId(currentBooking);
      if (!orderId) {
        toast.error(t('booking.catalogCustomerUpdateError'));
        return;
      }
      await bookingService.updateCatalogCustomerDetails(orderId, payload);
      applyLocalCatalogPatch(payload);
      toast.success(t('booking.catalogCustomerUpdated'));
      setCustomerModalOpen(false);
    } catch (err) {
      toast.error(err?.message || t('booking.catalogCustomerUpdateError'));
    } finally {
      setCustomerModalSubmitting(false);
    }
  };

  const handlePaymentDetailsSubmit = async (payload) => {
    if (!currentBooking) return;
    setPaymentModalSubmitting(true);
    try {
      const orderId = getCatalogOrderId(currentBooking);
      if (!orderId) {
        toast.error(t('booking.catalogPaymentUpdateError'));
        return;
      }
      await bookingService.updateCatalogPaymentDetails(orderId, payload);
      applyLocalCatalogPatch(payload);
      toast.success(t('booking.catalogPaymentUpdated'));
      setPaymentModalOpen(false);
    } catch (err) {
      toast.error(err?.message || t('booking.catalogPaymentUpdateError'));
    } finally {
      setPaymentModalSubmitting(false);
    }
  };

  const handleCatalogStatusSubmit = async (orderStatus) => {
    if (!currentBooking) return;
    setCatalogStatusSubmitting(true);
    try {
      const orderId = getCatalogOrderId(currentBooking);
      if (!orderId) {
        toast.error(t('booking.catalogStatusUpdateError'));
        return;
      }
      await bookingService.updateTenantCatalogOrderStatus(orderId, orderStatus);
      applyLocalCatalogPatch({ catalog_status: orderStatus, order_status: orderStatus });
      toast.success(t('booking.catalogStatusUpdated'));
      setCatalogStatusOpen(false);
    } catch (err) {
      toast.error(err?.message || t('booking.catalogStatusUpdateError'));
    } finally {
      setCatalogStatusSubmitting(false);
    }
  };

  const sortNotesDesc = (rows) =>
    [...rows].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });

  /** @param {{ silent?: boolean }} [opts] silent=true skips full-section loading state (e.g. after save) */
  const loadSessionNotes = React.useCallback(
    async (opts = {}) => {
      const { silent = false } = opts;
      const bid = currentBooking?.booking_id;
      if (!bid) return;
      if (!silent) {
        setSessionNotesLoading(true);
        setSessionNotesError(null);
      }
      try {
        const rows = await fetchSessionNotesByBooking(bid);
        setSessionNotes(sortNotesDesc(rows));
      } catch (e) {
        if (!silent) setSessionNotesError(e?.message || 'Could not load session notes');
      } finally {
        if (!silent) setSessionNotesLoading(false);
      }
    },
    [currentBooking?.booking_id],
  );

  const handleAddSessionNote = async () => {
    const bid = currentBooking?.booking_id;
    const text = newNoteText.trim();
    if (!bid || !text) return;
    setIsSavingNewNote(true);
    setSessionNotesError(null);
    try {
      await createSessionNote({ bookingId: bid, content: text });
      setNewNoteText('');
      await loadSessionNotes({ silent: true });
    } catch (e) {
      setSessionNotesError(e?.message || 'Failed to save note');
    } finally {
      setIsSavingNewNote(false);
    }
  };

  const handleStartEditNote = (note) => {
    setEditingNoteId(note.id != null ? Number(note.id) : null);
    setEditNoteText(note.content || '');
  };

  const handleCancelEditNote = () => {
    setEditingNoteId(null);
    setEditNoteText('');
  };

  const handleSaveEditNote = async () => {
    const text = editNoteText.trim();
    if (editingNoteId == null || !text) return;
    setIsSavingEdit(true);
    setSessionNotesError(null);
    try {
      await updateSessionNote(Number(editingNoteId), { content: text });
      handleCancelEditNote();
      await loadSessionNotes({ silent: true });
    } catch (e) {
      setSessionNotesError(e?.message || 'Failed to update note');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteSessionNote = async (noteId) => {
    if (!window.confirm('Delete this session note?')) return;
    setDeletingNoteId(noteId);
    setSessionNotesError(null);
    try {
      await deleteSessionNote(noteId);
      if (editingNoteId != null && Number(editingNoteId) === Number(noteId)) handleCancelEditNote();
      await loadSessionNotes({ silent: true });
    } catch (e) {
      setSessionNotesError(e?.message || 'Failed to delete note');
    } finally {
      setDeletingNoteId(null);
    }
  };

  /* ── fetch history ── */
  React.useEffect(() => {
    if (historyLoadedRef.current) return;

    if (!currentBooking) {
      setPastBookings([]);
      setIsLoadingHistory(false);
      historyLoadedRef.current = true;
      return;
    }

    const isCatalogueSession = currentBooking.booking_source === 'catalogue';
    const canFetchAppHistory =
      !isCatalogueSession && currentBooking.user_id && currentBooking.scheduled_date;

    if (!canFetchAppHistory) {
      if (!isCatalogueSession) {
        setPastBookings([]);
        setIsLoadingHistory(false);
        historyLoadedRef.current = true;
        return;
      }

      let cancelled = false;
      (async () => {
        try {
          setIsLoadingHistory(true);
          const rows = await bookingService.fetchCatalogBookings();
          if (cancelled) return;

          const email = (currentBooking.booking_user_email || '').trim().toLowerCase();
          const phone = String(
            currentBooking.booking_user_mobile_no || currentBooking.phone || '',
          ).replace(/\D/g, '');
          const selfId = String(currentBooking.booking_id ?? currentBooking.id ?? '');

          const related = rows.filter((row) => {
            const rowEmail = (row.booking_user_email || row.client_email || '')
              .trim()
              .toLowerCase();
            const rowPhone = String(row.booking_user_mobile_no || row.client_mobile || '').replace(
              /\D/g,
              '',
            );
            if (email && rowEmail && rowEmail === email) return true;
            if (phone && rowPhone && (rowPhone === phone || rowPhone.endsWith(phone) || phone.endsWith(rowPhone))) {
              return true;
            }
            return String(row.booking_id ?? row.id) === selfId;
          });

          const sorted = [...(related.length ? related : [currentBooking])].sort((a, b) => {
            const da = new Date(a.scheduled_date || a.booking_date || 0).getTime();
            const db = new Date(b.scheduled_date || b.booking_date || 0).getTime();
            return db - da;
          });
          setPastBookings(sorted);
        } catch {
          if (!cancelled) setPastBookings([currentBooking]);
        } finally {
          if (!cancelled) {
            historyLoadedRef.current = true;
            setIsLoadingHistory(false);
          }
        }
      })();

      return () => {
        cancelled = true;
      };
    }

    let cancelled = false;
    (async () => {
      try {
        setIsLoadingHistory(true);
        const response = await bookingService.fetchUserPastBookings({
          astrologer_id: getAuthItem('karmeq_id'),
          user_id: currentBooking.user_id,
          current_date: currentBooking.scheduled_date,
        });
        if (cancelled) return;
        if (response.status === 0 && response.data?.bookings) {
          const bookings = normalizeBookingsContainer(response.data.bookings);
          const all = [
            ...(bookings.consultation_bookings || []),
            ...(bookings.muhurat_bookings || []),
            ...(bookings.ritual_bookings || []),
            ...(bookings.katha_bookings || []),
            ...(bookings.web_consultation_bookings || []),
          ].sort((a, b) => new Date(b.scheduled_date) - new Date(a.scheduled_date));
          setPastBookings(all);
        } else {
          setPastBookings([]);
        }
      } catch {
        if (!cancelled) setPastBookings([]);
      } finally {
        if (!cancelled) {
          historyLoadedRef.current = true;
          setIsLoadingHistory(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    currentBooking?.booking_source,
    currentBooking?.user_id,
    currentBooking?.scheduled_date,
    currentBooking?.booking_id,
    currentBooking?.booking_user_email,
    currentBooking?.booking_user_mobile_no,
  ]);

  const handleSelectHistoryBooking = (row) => {
    const normalized = normalizeBookingRow(row);
    const id = normalized?.booking_id ?? normalized?.s_no ?? normalized?.pk_id ?? null;
    setSelectedHistoryId(id);
    setCurrentBooking(normalized);
  };

  /* ── session notes (initial load; cancel stale in-flight when booking changes) ── */
  React.useEffect(() => {
    if (!currentBooking?.booking_id) {
      setSessionNotes([]);
      setSessionNotesError(null);
      return;
    }
    let cancelled = false;
    (async () => {
      setSessionNotesLoading(true);
      setSessionNotesError(null);
      try {
        const rows = await fetchSessionNotesByBooking(currentBooking.booking_id);
        if (cancelled) return;
        setSessionNotes(sortNotesDesc(rows));
      } catch (e) {
        if (!cancelled) setSessionNotesError(e?.message || 'Could not load session notes');
      } finally {
        if (!cancelled) setSessionNotesLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [currentBooking?.booking_id]);

  const sessionModeLabel = React.useMemo(() => {
    if (!currentBooking) return '';
    const ct = currentBooking.consultation_type;
    if (ct && String(ct).trim()) return String(ct).trim();
    if (currentBooking.timezone) {
      return `Online · ${String(currentBooking.timezone).replace(/_/g, ' ')}`;
    }
    return 'Online video consultation';
  }, [currentBooking]);

  const birthSummary = React.useMemo(() => {
    if (!currentBooking) return '';
    const bits = [];
    if (currentBooking.gender) bits.push(String(currentBooking.gender));
    if (currentBooking.birth_date) bits.push(`Birth date ${currentBooking.birth_date}`);
    if (currentBooking.birth_time) bits.push(String(currentBooking.birth_time));
    const place = [currentBooking.birth_city, currentBooking.birth_country].filter(Boolean).join(', ');
    if (place) bits.push(place);
    return bits.join(' · ');
  }, [currentBooking]);

  const orderRef = React.useMemo(() => {
    if (!currentBooking) return '';
    const v = currentBooking.topup_order_id;
    return v != null && String(v).trim() !== '' ? String(v).trim() : '';
  }, [currentBooking]);

  const createdLabel = React.useMemo(
    () => (currentBooking?.created_at ? formatApiDateTime(currentBooking.created_at) : ''),
    [currentBooking?.created_at],
  );
  const updatedLabel = React.useMemo(
    () => (currentBooking?.updated_at ? formatApiDateTime(currentBooking.updated_at) : ''),
    [currentBooking?.updated_at],
  );
  const showUpdatedRow =
    Boolean(updatedLabel) &&
    (!createdLabel ||
      String(currentBooking?.updated_at || '') !== String(currentBooking?.created_at || ''));

  const sessionInfoFields = React.useMemo(() => {
    if (!currentBooking) return [];

    const fields = [
      { label: 'Service', value: currentBooking.service_name, icon: Star },
      { label: 'Session type', value: sessionModeLabel, icon: Video },
    ];

    const contact = currentBooking.phone || currentBooking.booking_user_mobile_no;
    if (contact) fields.push({ label: 'Contact number', value: contact, icon: Phone });

    fields.push(
      { label: 'Scheduled date', value: currentBooking.scheduled_date, icon: Calendar },
      {
        label: 'Scheduled time',
        value: currentBooking.scheduled_time || 'To be confirmed',
        icon: Clock,
      },
    );

    if (currentBooking.timezone) {
      fields.push({
        label: 'Timezone',
        value: String(currentBooking.timezone).replace(/_/g, ' '),
        icon: Globe,
      });
    }

    const d = Number(currentBooking.duration);
    if (Number.isFinite(d) && d > 0) {
      fields.push({ label: 'Duration', value: `${d} minutes`, icon: Clock });
    } else if (currentBooking.duration === 0 || currentBooking.duration === '0') {
      fields.push({
        label: 'Duration',
        value: 'Flexible / to be confirmed',
        icon: Clock,
      });
    }

    if (currentBooking.price != null && currentBooking.price !== '') {
      fields.push({
        label: 'Amount',
        value: formatAmountPlain(currentBooking.price, currentBooking.currency),
        icon: Banknote,
      });
    }

    if (currentBooking.payment_type) {
      fields.push({ label: 'Payment method', value: currentBooking.payment_type, icon: CreditCard });
    }

    fields.push({
      label: 'Payment status',
      value: paidStatusDisplay(currentBooking.paid_status),
      icon: Banknote,
    });

    if (currentBooking.donation) {
      fields.push({ label: 'Donation', value: 'Yes', icon: Star });
    }

    const bookingRef =
      currentBooking.booking_id ?? currentBooking.s_no ?? currentBooking.pk_id;
    if (bookingRef != null) {
      fields.push({ label: 'Booking reference', value: String(bookingRef), icon: Hash });
    }

    if (orderRef) fields.push({ label: 'Order reference', value: orderRef, icon: Hash });
    if (createdLabel) fields.push({ label: 'Booked on', value: createdLabel, icon: Calendar });
    if (showUpdatedRow) fields.push({ label: 'Last updated', value: updatedLabel, icon: Clock });
    if (birthSummary) fields.push({ label: 'Birth details', value: birthSummary, icon: User, wide: true });
    if (currentBooking.comments) {
      fields.push({ label: 'Comments', value: currentBooking.comments, icon: FileText, wide: true });
    }
    if (currentBooking.major_events) {
      fields.push({ label: 'Major events', value: currentBooking.major_events, icon: FileText, wide: true });
    }
    if (currentBooking.notes) {
      fields.push({ label: 'Notes', value: currentBooking.notes, icon: FileText, wide: true });
    }

    return fields;
  }, [
    currentBooking,
    sessionModeLabel,
    birthSummary,
    orderRef,
    createdLabel,
    updatedLabel,
    showUpdatedRow,
  ]);

  const sessionInfoRows = React.useMemo(() => {
    const rows = [];
    let i = 0;
    while (i < sessionInfoFields.length) {
      const current = sessionInfoFields[i];
      const next = sessionInfoFields[i + 1];
      if (current.wide) {
        if (next?.wide) {
          rows.push([current, next]);
          i += 2;
        } else {
          rows.push([current]);
          i += 1;
        }
      } else if (next && !next.wide) {
        rows.push([current, next]);
        i += 2;
      } else {
        rows.push([current]);
        i += 1;
      }
    }
    return rows;
  }, [sessionInfoFields]);

  /* ── no booking guard (after hooks) ── */
  if (!booking || !currentBooking) {
    return (
      <div className="flex flex-col h-full items-center justify-center gap-4 bg-white">
        <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center">
          <Calendar size={24} className="text-slate-300" />
        </div>
        <p className="text-[13px] font-semibold text-slate-500">No booking selected</p>
        <button
          onClick={() => navigate('/dashboard/booking')}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#1e40af] text-white rounded-xl text-[12px] font-semibold hover:bg-[#1e3a8a] transition-all shadow-sm"
        >
          <ArrowLeft size={14} /> Back to Dashboard
        </button>
      </div>
    );
  }

  /* ── derived state ── */
  const isIncomplete = currentBooking.paid_status === null && !currentBooking.donation;
  const isCompleted  = isCatalogueSession
    ? isTerminalCatalogOrderStatus(currentBooking.catalog_status) &&
      String(currentBooking.catalog_status || '').toUpperCase() === 'COMPLETED'
    : currentBooking.is_completed === 'completed';
  const canMarkDone = isCatalogueSession
    ? !isTerminalCatalogOrderStatus(currentBooking.catalog_status)
    : !isCompleted;
  const isPending    = !isIncomplete && !isCompleted;

  const statusCfg = isIncomplete
    ? { label: 'Incomplete', bg: 'bg-red-50',     text: 'text-red-500',     dot: 'bg-red-400',     icon: XCircle      }
    : isCompleted
      ? { label: 'Completed',  bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', dot: 'bg-[#1d4ed8]', icon: CheckCircle2 }
      : { label: 'Active',     bg: 'bg-blue-50',    text: 'text-[#1e40af]',    dot: 'bg-blue-500',    icon: AlertCircle  };

  const clientColor = avatarColor(currentBooking.name);

  return (
    <div className="flex flex-col h-full bg-white text-slate-900 overflow-hidden">

      {/* ── HEADER ── */}
      <div className="shrink-0 px-5 py-3 bg-gradient-to-b from-[#f8fafc] to-[#f1f5f9] border-b border-slate-200/90 flex items-center justify-between gap-3 z-10">
        {/* Left — back + title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => navigate(-1)}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-white border border-transparent hover:border-slate-200 text-slate-500 hover:text-slate-900 transition-all shrink-0 shadow-sm"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="min-w-0">
            <h1 className="text-[19px] font-semibold text-slate-900 tracking-tight truncate leading-none">
              Session Details
            </h1>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Booking #{currentBooking.booking_id}
            </p>
          </div>
        </div>

        {/* Right — status + actions */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
          <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${statusCfg.bg} ${statusCfg.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
            {statusCfg.label}
          </span>

          {isCatalogueSession && !isTerminalCatalogOrderStatus(currentBooking.catalog_status) && (
            <button
              type="button"
              onClick={() => setCatalogStatusOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-semibold bg-[#dbeafe] border border-[#bfdbfe] text-[#1d4ed8] hover:bg-[#bfdbfe] transition-all shadow-sm"
            >
              {t('booking.updateCatalogStatus')}
            </button>
          )}

          {canMarkDone && (
            <button
              onClick={handleMarkDone}
              disabled={isUpdatingStatus}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-semibold bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm disabled:opacity-50"
            >
              {isUpdatingStatus
                ? <Loader2 size={13} className="animate-spin" />
                : <CheckCircle2 size={13} />}
              Mark Done
            </button>
          )}

          {isPending && currentBooking.meet_link && (
            <button
              onClick={() => window.open(currentBooking.meet_link, '_blank')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[11px] font-bold bg-[#1d4ed8] text-white hover:bg-[#1e40af] transition-all shadow-sm"
            >
              <Play size={12} fill="currentColor" /> Start Session
            </button>
          )}
        </div>
      </div>

      {/* ── BODY — split panel ── */}
      <div className="flex-1 flex overflow-hidden">

        {/* ── LEFT SIDEBAR — client profile + history ── */}
        <div className="w-[300px] shrink-0 border-r border-slate-200 flex flex-col overflow-hidden bg-white">

          {/* Client profile block */}
          <div className="px-4 pt-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-[18px] shrink-0 shadow-sm ${clientColor}`}>
                {currentBooking.name?.charAt(0)?.toUpperCase() || '?'}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[14px] font-semibold text-slate-900 leading-tight truncate tracking-tight">
                  {currentBooking.name}
                </h2>
                <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                  {currentBooking.booking_user_email}
                </p>
              </div>
            </div>

            {/* Quick contact chips */}
            <div className="flex flex-col gap-1.5">
              {currentBooking.booking_user_email && (
                <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                  <Mail size={11} className="text-slate-400 shrink-0" />
                  <span className="text-[10px] text-slate-600 font-medium truncate">{currentBooking.booking_user_email}</span>
                </div>
              )}
              {(currentBooking.phone || currentBooking.booking_user_mobile_no) && (
                <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                  <Phone size={11} className="text-slate-400 shrink-0" />
                  <span className="text-[10px] text-slate-600 font-medium">
                    {currentBooking.phone || currentBooking.booking_user_mobile_no}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                <Hash size={11} className="text-slate-400 shrink-0" />
                <span className="text-[10px] text-slate-600 font-medium">Booking #{currentBooking.booking_id}</span>
              </div>
            </div>

            {isCatalogueSession && (
              <button
                type="button"
                onClick={() => setCustomerModalOpen(true)}
                className="mt-3 w-full flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-[11px] font-semibold bg-violet-50 border border-violet-200 text-violet-800 hover:bg-violet-100 transition-all"
              >
                <UserRound size={13} />
                {t('booking.editCustomer')}
              </button>
            )}
          </div>

          {/* Session History */}
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-slate-100 bg-[#f0f2f5]">
              <p className="text-[10px] font-semibold text-slate-500 tracking-tight">Session History</p>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {isLoadingHistory ? (
                <div className="flex flex-col items-center justify-center py-16 gap-2">
                  <Loader2 size={22} className="animate-spin text-[#1e40af]" />
                  <p className="text-[10px] font-medium text-slate-400">Loading history…</p>
                </div>
              ) : pastBookings.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-2 opacity-60">
                  <Star size={28} className="text-slate-200" strokeWidth={1} />
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No past sessions</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {pastBookings.map((item, i) => (
                    <div
                      key={item.booking_id ?? item.s_no ?? item.pk_id ?? i}
                      onClick={() => handleSelectHistoryBooking(item)}
                      className={`flex items-center gap-3 px-4 py-3 transition-colors cursor-pointer group ${
                        (item.booking_id ?? item.s_no ?? item.pk_id) === selectedHistoryId
                          ? 'bg-[#dbeafe]/40'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-[#dbeafe] flex items-center justify-center shrink-0">
                        <Calendar size={13} className="text-[#1e40af]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-semibold text-slate-800 leading-tight truncate">{item.service_name}</p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                          <p className="text-[10px] text-slate-400 font-medium">
                            {item.scheduled_date
                              ? new Date(item.scheduled_date).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '—'}
                            {item.scheduled_time ? ` · ${item.scheduled_time}` : ''}
                          </p>
                          <span className="text-slate-200">•</span>
                          <p className="text-[10px] font-semibold text-slate-500 tabular-nums">
                            #{item.booking_id ?? item.s_no ?? item.pk_id}
                          </p>
                        </div>
                      </div>
                      <ChevronRight size={13} className="text-slate-300 group-hover:text-[#1e40af] shrink-0 transition-colors" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL — session details ── */}
        <div className="flex-1 overflow-y-auto px-5 py-4 custom-scrollbar bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.05),_rgba(255,255,255,0.7)_30%,_transparent_70%)]">
          <div className="w-full max-w-6xl space-y-3">

            {/* ── Main: Session details (left) + Session notes (top-right) ── */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:items-start">
              <div className="space-y-3 lg:col-span-2">
                {/* ── Status cards (above Session Information only) ── */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-stretch">
                  <Card padding="md" className="relative flex h-full min-h-0 flex-col overflow-hidden shadow-[0_4px_16px_-8px_rgba(15,23,42,0.12)]">
                    <div
                      className={`pointer-events-none absolute inset-x-0 top-0 z-[1] h-0.5 ${isIncomplete ? 'bg-red-400' : 'bg-gradient-to-r from-blue-500 to-sky-400'}`}
                    />
                    <div className="relative flex flex-1 items-start justify-between gap-3 pt-0.5">
                      <div className="min-w-0">
                        <p className="mb-1.5 text-[10px] font-semibold tracking-tight text-[#667781]">Payment</p>
                        <p className="mb-1 text-[15px] font-semibold leading-none text-slate-900">
                          {isIncomplete ? 'Incomplete' : currentBooking.paid_status || 'Paid'}
                        </p>
                        <p className="text-[10px] font-medium text-slate-500">
                          {isIncomplete
                            ? 'Action required'
                            : formatAmountPlain(currentBooking.price, currentBooking.currency)}
                        </p>
                      </div>
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isIncomplete ? 'bg-red-50 text-red-500' : 'bg-[#dbeafe] text-[#1e40af]'}`}
                      >
                        {isIncomplete ? <XCircle size={17} /> : <CheckCircle2 size={17} />}
                      </div>
                    </div>
                    {isCatalogueSession && (
                      <button
                        type="button"
                        onClick={() => setPaymentModalOpen(true)}
                        className="relative mt-3 w-full flex items-center justify-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-semibold bg-teal-50 border border-teal-200 text-teal-800 hover:bg-teal-100 transition-all"
                      >
                        <Banknote size={13} />
                        {t('booking.updatePayment')}
                      </button>
                    )}
                  </Card>

                  <Card padding="md" className="relative flex h-full min-h-0 flex-col overflow-hidden shadow-[0_4px_16px_-8px_rgba(15,23,42,0.12)]">
                    <div
                      className={`pointer-events-none absolute inset-x-0 top-0 z-[1] h-0.5 ${
                        isCompleted ? 'bg-gradient-to-r from-blue-500 to-sky-400' : isPending ? 'bg-gradient-to-r from-blue-400 to-sky-400' : 'bg-red-400'
                      }`}
                    />
                    <div className="relative flex flex-1 items-start justify-between gap-3 pt-0.5">
                      <div className="min-w-0">
                        <p className="mb-1.5 text-[10px] font-semibold tracking-tight text-[#667781]">Session</p>
                        <p className="mb-1 text-[15px] font-semibold leading-none text-slate-900">
                          {isCompleted ? 'Completed' : isPending ? 'Scheduled' : 'Pending'}
                        </p>
                        <p className="text-[10px] font-medium text-slate-500">
                          {currentBooking.scheduled_date}
                          {currentBooking.scheduled_time ? ` · ${currentBooking.scheduled_time}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleMarkDone}
                        disabled={isUpdatingStatus || isCompleted || isIncomplete}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all ${
                          isCompleted
                            ? 'cursor-default border-blue-100 bg-[#dbeafe] text-[#1e40af]'
                            : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-[#bfdbfe] hover:bg-[#dbeafe] hover:text-[#1e40af] disabled:cursor-not-allowed disabled:opacity-40'
                        }`}
                        title={isCompleted ? 'Completed' : 'Mark as done'}
                      >
                        {isUpdatingStatus ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                      </button>
                    </div>
                  </Card>
                </div>

                {/* ── Row 2: Session info card ── */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-[0_4px_16px_-8px_rgba(15,23,42,0.3)] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#f0f2f5] border-b border-slate-200 flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#dbeafe] flex items-center justify-center shrink-0">
                      <Video size={12} className="text-[#1e40af]" />
                    </div>
                    <p className="text-[11px] font-semibold text-slate-700">Session Information</p>
                  </div>
                  <div className="grid grid-cols-1 gap-px bg-slate-200/90 p-px md:grid-cols-2">
                    {sessionInfoRows.map((row, rowIdx) =>
                      row.map((field, colIdx) => (
                        <SessionInfoCell
                          key={`${field.label}-${rowIdx}-${colIdx}`}
                          spanFull={row.length === 1}
                        >
                          <InfoRow
                            inGrid
                            sentenceCaseLabel
                            label={field.label}
                            value={field.value}
                            icon={field.icon}
                          />
                        </SessionInfoCell>
                      )),
                    )}
                  </div>
                </div>

                {/* ── Row 3: Meet link card (if available) ── */}
                {currentBooking.meet_link && isPending && (
                  <div className="bg-white border border-slate-200 rounded-xl shadow-[0_4px_16px_-8px_rgba(15,23,42,0.3)] overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#f0f2f5] border-b border-slate-200 flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                        <MessageCircle size={12} className="text-[#1e40af]" />
                      </div>
                      <p className="text-[11px] font-semibold text-slate-700">Meeting Link</p>
                    </div>
                    <div className="px-4 py-3 flex items-center justify-between gap-3">
                      <p className="text-[11px] text-slate-500 font-medium truncate">{currentBooking.meet_link}</p>
                      <button
                        onClick={() => window.open(currentBooking.meet_link, '_blank')}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[11px] font-bold bg-[#1d4ed8] text-white hover:bg-[#1e40af] transition-all shadow-sm shadow-sm shrink-0"
                      >
                        <Play size={11} fill="currentColor" /> Join Now
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Row 4: Session notes (API) — top-right on large screens ── */}
              <div className="lg:col-span-1">
                <div className="bg-white border border-slate-200 rounded-xl shadow-[0_4px_16px_-8px_rgba(15,23,42,0.3)] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#f0f2f5] border-b border-slate-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-lg bg-[#dbeafe] flex items-center justify-center shrink-0">
                        <Save size={12} className="text-[#1e40af]" />
                      </div>
                      <p className="text-[11px] font-semibold text-slate-700 truncate">Session Notes</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => loadSessionNotes()}
                      disabled={sessionNotesLoading}
                      className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all disabled:opacity-50"
                    >
                      {sessionNotesLoading ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : null}
                      Refresh
                    </button>
                  </div>
                  <div className="p-4 space-y-4">
                    {sessionNotesError && (
                      <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-[11px] text-red-700 font-medium">
                        <AlertCircle size={14} className="shrink-0 mt-0.5" />
                        <span className="min-w-0">{sessionNotesError}</span>
                      </div>
                    )}

                    {sessionNotesLoading && sessionNotes.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-10 gap-2">
                        <Loader2 size={22} className="animate-spin text-[#1e40af]" />
                        <p className="text-[10px] font-medium text-slate-400">Loading notes…</p>
                      </div>
                    ) : sessionNotes.length === 0 && !sessionNotesLoading ? (
                      <p className="text-[11px] text-slate-400 font-medium text-center py-2">
                        No notes yet. Add one below.
                      </p>
                    ) : (
                      <ul className="space-y-3">
                        {sessionNotes.map((note) => (
                          <li
                            key={note.id}
                            className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5"
                          >
                            {editingNoteId != null && note.id != null && Number(editingNoteId) === Number(note.id) ? (
                              <div className="space-y-2">
                                <textarea
                                  value={editNoteText}
                                  onChange={(e) => setEditNoteText(e.target.value)}
                                  rows={4}
                                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-[12px] text-slate-700 font-medium leading-relaxed resize-none focus:ring-0 focus:outline-none focus:border-[#1e40af] transition-all"
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={handleCancelEditNote}
                                    disabled={isSavingEdit}
                                    className="px-3 py-1.5 rounded-lg text-[10px] font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleSaveEditNote}
                                    disabled={isSavingEdit || !editNoteText.trim()}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-semibold bg-[#1e40af] text-white hover:bg-[#1e3a8a] disabled:opacity-50"
                                  >
                                    {isSavingEdit ? (
                                      <Loader2 size={11} className="animate-spin" />
                                    ) : (
                                      <Save size={11} />
                                    )}
                                    Save
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <p className="text-[12px] text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
                                  {note.content || '—'}
                                </p>
                                <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100">
                                  <p className="text-[9px] text-slate-400 font-semibold tracking-wide">
                                    {note.createdAt
                                      ? new Date(note.createdAt).toLocaleString('en-IN', {
                                          day: 'numeric',
                                          month: 'short',
                                          year: 'numeric',
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })
                                      : `Note #${note.id}`}
                                  </p>
                                  {/* Edit (Pencil) hidden until update API is finalized */}
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSessionNote(note.id)}
                                      disabled={deletingNoteId != null}
                                      className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 border border-transparent hover:border-red-100 transition-all disabled:opacity-40"
                                      title="Delete"
                                    >
                                      {deletingNoteId != null && Number(deletingNoteId) === Number(note.id) ? (
                                        <Loader2 size={13} className="animate-spin text-red-500" />
                                      ) : (
                                        <Trash2 size={13} />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              </>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="border-t border-slate-100 pt-4 space-y-2">
                      <p className="text-[9px] font-bold text-slate-400 tracking-widest">Add note</p>
                      <textarea
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                        placeholder="Intake notes, observations, or follow-up for this session…"
                        rows={4}
                        className="w-full bg-slate-50/60 border border-slate-100 rounded-xl px-4 py-3 text-[12px] text-slate-700 font-medium leading-relaxed resize-none focus:ring-0 focus:outline-none focus:border-[#1e40af] focus:bg-white transition-all placeholder:text-slate-300"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleAddSessionNote}
                          disabled={isSavingNewNote || !newNoteText.trim() || sessionNotesLoading}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[11px] font-bold bg-[#1d4ed8] text-white hover:bg-[#1e40af] transition-all shadow-sm disabled:opacity-50"
                        >
                          {isSavingNewNote ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <Save size={12} />
                          )}
                          Save note
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      <CatalogCustomerDetailsModal
        isOpen={customerModalOpen}
        booking={currentBooking}
        onClose={() => {
          if (customerModalSubmitting) return;
          setCustomerModalOpen(false);
        }}
        onSubmit={handleCustomerDetailsSubmit}
        isSubmitting={customerModalSubmitting}
      />

      <CatalogPaymentDetailsModal
        isOpen={paymentModalOpen}
        booking={currentBooking}
        onClose={() => {
          if (paymentModalSubmitting) return;
          setPaymentModalOpen(false);
        }}
        onSubmit={handlePaymentDetailsSubmit}
        isSubmitting={paymentModalSubmitting}
      />

      <CatalogOrderStatusModal
        isOpen={catalogStatusOpen}
        booking={currentBooking}
        onClose={() => {
          if (catalogStatusSubmitting) return;
          setCatalogStatusOpen(false);
        }}
        onSubmit={handleCatalogStatusSubmit}
        isSubmitting={catalogStatusSubmitting}
      />
    </div>
  );
};

export default SessionDetails;
