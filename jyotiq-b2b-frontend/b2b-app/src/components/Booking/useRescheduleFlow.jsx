import { useState, useCallback, useRef, useEffect } from 'react';
import React from 'react';
import bookingService from '../../services/bookingService';
import { getAuthItem } from '../../utils/authSessionStorage.js';
import { buildCatalogReschedulePayload } from './reschedulePayload';
import { useToast } from '../shared/Toast';

const isCatalogueBooking = (booking) => booking?.booking_source === 'catalogue';

function getTenantIdFromBusiness() {
  try {
    const raw = getAuthItem('business');
    const b = raw ? JSON.parse(raw) : null;
    return b?.id ?? b?.tenantId ?? b?.tenant_id ?? 1;
  } catch {
    return 1;
  }
}

/**
 * Shared reschedule flow (3 alternative slots) for Booking dashboard and Reschedule page.
 * Catalogue bookings → product-catalog API; app bookings → WhatsApp template.
 * `onAfterSend` may change each render; latest callback is always used.
 */
export function useRescheduleFlow(onAfterSend, { advisorName = '' } = {}) {
  const toast = useToast();
  const onAfterSendRef = useRef(onAfterSend);
  useEffect(() => {
    onAfterSendRef.current = onAfterSend;
  }, [onAfterSend]);
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [selectedBookingForReschedule, setSelectedBookingForReschedule] = useState(null);
  const [rescheduleStep, setRescheduleStep] = useState(1);
  const [selectedSlots, setSelectedSlots] = useState([null, null, null]);
  const [currentRescheduleDate, setCurrentRescheduleDate] = useState('');
  const [viewDate, setViewDate] = useState(new Date());
  const [availableSlots, setAvailableSlots] = useState({
    morning_slots: [],
    afternoon_slots: [],
    evening_slots: [],
  });
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [isSubmittingReschedule, setIsSubmittingReschedule] = useState(false);
  const [rescheduleMode, setRescheduleMode] = useState('whatsapp');

  const closeReschedule = useCallback(() => {
    setIsRescheduleModalOpen(false);
  }, []);

  const openReschedule = useCallback((booking) => {
    setSelectedBookingForReschedule(booking);
    setRescheduleMode(isCatalogueBooking(booking) ? 'catalog' : 'whatsapp');
    setRescheduleStep(1);
    setSelectedSlots([null, null, null]);
    setCurrentRescheduleDate('');
    setViewDate(new Date());
    setAvailableSlots({ morning_slots: [], afternoon_slots: [], evening_slots: [] });
    setIsRescheduleModalOpen(true);
  }, []);

  const handleRescheduleDateChange = async (dateStr) => {
    setCurrentRescheduleDate(dateStr);
    if (!dateStr || !selectedBookingForReschedule) return;
    setSlotsLoading(true);
    try {
      const response = await bookingService.fetchAvailableSlots({
        country_code: '+91',
        date: dateStr,
        current_time: '00:00',
        duration: selectedBookingForReschedule.duration || 90,
        astrologer_id: Number(getAuthItem('karmeq_id')) ,
      });
      if (response.status === 0 && response.data?.slots_by_date) {
        setAvailableSlots({
          morning_slots: response.data.slots_by_date.morning_slots || [],
          afternoon_slots: response.data.slots_by_date.afternoon_slots || [],
          evening_slots: response.data.slots_by_date.evening_slots || [],
        });
      } else {
        setAvailableSlots({ morning_slots: [], afternoon_slots: [], evening_slots: [] });
      }
    } catch {
      /* silent */
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleSlotSelect = (slot) => {
    const next = [...selectedSlots];
    next[rescheduleStep - 1] = { ...slot, date: currentRescheduleDate };
    setSelectedSlots(next);
  };

  const handleNextStep = () => {
    if (rescheduleStep < 3) {
      setRescheduleStep(rescheduleStep + 1);
      setCurrentRescheduleDate('');
      setAvailableSlots({ morning_slots: [], afternoon_slots: [], evening_slots: [] });
    } else {
      setRescheduleStep('review');
    }
  };

  const handlePrevStep = (targetStep) => {
    if (typeof targetStep === 'number') {
      setRescheduleStep(targetStep);
      setCurrentRescheduleDate(selectedSlots[targetStep - 1]?.date || '');
    } else if (rescheduleStep === 'review') {
      setRescheduleStep(3);
      setCurrentRescheduleDate(selectedSlots[2]?.date || '');
    } else if (rescheduleStep > 1) {
      const prev = rescheduleStep - 1;
      setRescheduleStep(prev);
      setCurrentRescheduleDate(selectedSlots[prev - 1]?.date || '');
    }
  };

  const handleSubmitReschedule = async () => {
    if (!selectedBookingForReschedule || selectedSlots.includes(null)) {
      toast.error('Please select all 3 alternative slots before submitting.');
      return;
    }
    setIsSubmittingReschedule(true);
    try {
      if (rescheduleMode === 'catalog') {
        const payload = buildCatalogReschedulePayload(
          selectedBookingForReschedule,
          selectedSlots,
          advisorName,
          getTenantIdFromBusiness(),
        );
        if (!payload.mobileNumber) {
          toast.error('Client mobile number is missing for this booking.');
          return;
        }
        await bookingService.rescheduleCatalogBooking(payload);
        toast.success(
          `Reschedule request submitted for ${selectedBookingForReschedule.name || 'the client'}.`,
        );
        setIsRescheduleModalOpen(false);
        onAfterSendRef.current?.();
        return;
      }

      const fmt = (slot) => {
        if (!slot) return 'N/A';
        const d = new Date(slot.date);
        return `${d.toLocaleDateString('en-US', { weekday: 'long' })}, ${d.toLocaleDateString('en-US', { day: 'numeric', month: 'long' })} (${slot.formatted_start_time} - ${slot.formatted_end_time})`;
      };
      let userid = 'A1001';
      let secret = 'string';
      try {
        const u = JSON.parse(getAuthItem('user') || '{}');
        userid = u.prmoto_id || userid;
        secret = u.prmoto_access_token || secret;
      } catch {
        /* use defaults */
      }
      const result = await bookingService.sendRescheduleWhatsapp({
        userid,
        secret,
        templateName: 'astrologer_booking_reschedule',
        templateID: '1819941648979389',
        languageCode: 'en',
        messaging_product: 'whatsapp',
        contacts: [
          selectedBookingForReschedule.w_phone ||
            selectedBookingForReschedule.booking_user_phone ||
            selectedBookingForReschedule.phone ||
            '9168805979',
        ],
        headerParams: [],
        bodyParams: [
          selectedBookingForReschedule.name || 'Customer',
          fmt(selectedSlots[0]),
          fmt(selectedSlots[1]),
          fmt(selectedSlots[2]),
          'None Of the above',
        ],
        type: 'template',
        execute_type: 'N',
      });
      if (
        result.status === 'success' ||
        result.message === 'Template Executed Successfully' ||
        result.status === 200
      ) {
        toast.success(
          `Reschedule request sent to ${selectedBookingForReschedule.name || 'the client'} via WhatsApp!`,
        );
        setIsRescheduleModalOpen(false);
        onAfterSendRef.current?.();
      } else {
        toast.error(result.message || 'Failed to send. Please try again.');
      }
    } catch (err) {
      console.error('Reschedule error:', err);
      toast.error(err?.message || 'An error occurred while sending the reschedule request.');
    } finally {
      setIsSubmittingReschedule(false);
    }
  };

  const renderRescheduleCalendar = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(<div key={`b-${i}`} className="h-9" />);
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const isSelected = currentRescheduleDate === dStr;
      const isPast = d < today;
      days.push(
        <button
          key={i}
          type="button"
          disabled={isPast}
          onClick={() => handleRescheduleDateChange(dStr)}
          className={`h-9 w-9 flex items-center justify-center rounded-full text-[12px] font-medium transition-all ${
            isSelected
              ? 'bg-[#1e40af] text-white shadow-sm'
              : isPast
                ? 'text-slate-300 cursor-not-allowed'
                : 'text-slate-700 hover:bg-[#dbeafe] hover:text-[#1e40af]'
          }`}
        >
          {i}
        </button>
      );
    }
    return days;
  };

  const rescheduleModalProps = {
    isOpen: isRescheduleModalOpen,
    onClose: closeReschedule,
    booking: selectedBookingForReschedule,
    step: rescheduleStep,
    selectedSlots,
    onNext: handleNextStep,
    onPrev: handlePrevStep,
    onSlotSelect: handleSlotSelect,
    currentDate: currentRescheduleDate,
    viewDate,
    setViewDate,
    renderCalendar: renderRescheduleCalendar,
    availableSlots,
    slotsLoading,
    onSubmit: handleSubmitReschedule,
    isSubmitting: isSubmittingReschedule,
    submitMode: rescheduleMode,
  };

  return {
    isRescheduleModalOpen,
    openReschedule,
    closeReschedule,
    rescheduleModalProps,
  };
}
