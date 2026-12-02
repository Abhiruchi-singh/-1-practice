// utils/timezone.util.js
const { DateTime } = require('luxon'); // npm install luxon

/**
 * Convert a local date+time string to UTC
 * @param {string} date       - 'YYYY-MM-DD' in local timezone
 * @param {string} time       - 'HH:MM' in local timezone
 * @param {string} timezone   - IANA e.g. 'Asia/Kolkata', 'America/Sao_Paulo'
 * @returns {{ utcDate: string, utcTime: string }}
 */
function localToUTC(date, time, timezone) {
  const dt = DateTime.fromISO(`${date}T${time}:00`, { zone: timezone });
  const utc = dt.toUTC();
  return {
    utcDate: utc.toFormat('yyyy-MM-dd'),
    utcTime: utc.toFormat('HH:mm')
  };
}

/**
 * Convert a UTC date+time to a local timezone
 * @param {string|Date} date  - 'YYYY-MM-DD' or JS Date (UTC)
 * @param {string} time       - 'HH:MM:SS' UTC
 * @param {string} timezone   - IANA timezone
 * @returns {{ localDate: string, localTime: string, isoString: string, offset: string }}
 */
function utcToLocal(date, time, timezone) {
  const dateStr  = typeof date === 'string' ? date : date.toISOString().split('T')[0];
  const timeStr  = typeof time === 'string' ? time : time;
  const dt = DateTime.fromISO(`${dateStr}T${timeStr}`, { zone: 'UTC' }).setZone(timezone);
  return {
    localDate:  dt.toFormat('yyyy-MM-dd'),
    localTime:  dt.toFormat('HH:mm'),
    isoString:  dt.toISO(),
    offset:     dt.toFormat('ZZ')      // e.g. '+05:30'
  };
}

/**
 * Get UTC date range that covers an entire local day
 * (needed for queries: a local day can span 2 UTC dates)
 * @param {string} localDate  - 'YYYY-MM-DD'
 * @param {string} timezone   - IANA timezone
 * @returns {{ utcFrom: string, utcTo: string }}
 */
function localDayToUTCRange(localDate, timezone) {
  const startOfDay = DateTime.fromISO(`${localDate}T00:00:00`, { zone: timezone }).toUTC();
  const endOfDay   = DateTime.fromISO(`${localDate}T23:59:59`, { zone: timezone }).toUTC();
  return {
    utcFrom: startOfDay.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
    utcTo:   endOfDay.toFormat("yyyy-MM-dd'T'HH:mm:ss")
  };
}

/**
 * Attach localTime fields to a booking/slot object
 * @param {Object} row       - DB row with start_time_utc, end_time_utc, booking_date, booking_timezone
 * @returns {Object}         - original row + local_* fields
 */
function attachLocalTimes(row) {
  const tz = row.booking_timezone || row.resource_timezone || 'UTC';
  const date = row.booking_date;

  const localStart = utcToLocal(date, row.start_time_utc || row.start_time, tz);
  const localEnd   = utcToLocal(date, row.end_time_utc   || row.end_time,   tz);

  return {
    ...row,
    timezone:        tz,
    start_time_utc:  row.start_time_utc || row.start_time,
    end_time_utc:    row.end_time_utc   || row.end_time,
    local_date:      localStart.localDate,
    local_start:     localStart.localTime,
    local_end:       localEnd.localTime,
    local_start_iso: localStart.isoString,
    local_end_iso:   localEnd.isoString,
    utc_offset:      localStart.offset
  };
}

module.exports = { localToUTC, utcToLocal, localDayToUTCRange, attachLocalTimes };