/**
 * Format slot date/time for POST /product-catalog/booking/reschedule.
 * Example date: "28 May 2026", time: "10:00 PM - 11:00 PM"
 */
export function formatCatalogRescheduleDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatCatalogRescheduleTime(slot) {
  if (!slot) return '';
  const start = slot.formatted_start_time || '';
  const end = slot.formatted_end_time || '';
  if (start && end) return `${start} - ${end}`;
  return start || end || '';
}

export function buildCatalogReschedulePayload(booking, slots, advisorName, tenantId) {
  const [s1, s2, s3] = slots;
  const mobile =
    booking?.booking_user_mobile_no ||
    booking?.client_mobile ||
    booking?.phone ||
    booking?.w_phone ||
    '';

  return {
    customer_name: (booking?.name && String(booking.name).trim()) || 'Client',
    advisor_name:
      (booking?.provider_name && String(booking.provider_name).trim()) ||
      (advisorName && String(advisorName).trim()) ||
      '',
    first_slot_date: formatCatalogRescheduleDate(s1?.date),
    first_slot_time: formatCatalogRescheduleTime(s1),
    second_slot_date: formatCatalogRescheduleDate(s2?.date),
    second_slot_time: formatCatalogRescheduleTime(s2),
    third_slot_date: formatCatalogRescheduleDate(s3?.date),
    third_slot_time: formatCatalogRescheduleTime(s3),
    mobileNumber: String(mobile).replace(/\D/g, '') || String(mobile),
    tenantId: Number(tenantId) || 1,
  };
}
