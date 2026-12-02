import { useState, useRef, useCallback, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpDown, Check } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import {
  ALL_CONTACTS_COLUMNS,
  ALL_CONTACTS_HEAD_CELL,
  ALL_CONTACTS_BODY_CELL,
  ALL_CONTACTS_STICKY_CORNER_HEAD,
  ALL_CONTACTS_STICKY_CORNER_BODY,
  EMPTY_CELL,
} from '../constants/contactColumns';
import { getContactSerialNumber } from '../utils/pagination';
import { getContactColumnValue } from '../utils/contactFormatters';
import { formatAllContactsText } from '../utils/allContactsText';
import { ContactPhoneDisplay, formatContactPhoneTitle } from './ContactPhoneDisplay';
import ContactNameCell from './ContactNameCell';
import ContactQuickActions from './ContactQuickActions';
import ContactTableActions from './ContactTableActions';

const GENDER_LABEL_KEYS = {
  Male: 'form.genderMale',
  Female: 'form.genderFemale',
  Other: 'form.genderOther',
};

const CONTACTS_H_TRACK_WRAP_CLASS =
  'contacts-table-h-track-wrap border-t border-[#e2e8f0] bg-[#f8fafc]/95 backdrop-blur-sm px-4 py-2.5';

const AllContactsTable = ({
  scrollContainerRef,
  contacts,
  currentPage,
  pageSize,
  usePaginatedSerial,
  selectedIds,
  visibleColumns = ALL_CONTACTS_COLUMNS,
  onSort,
  onSelect,
  onEdit,
}) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const columns = visibleColumns?.length ? visibleColumns : ALL_CONTACTS_COLUMNS;
  const columnLabel = (column) => (column.labelKey ? ac(column.labelKey) : column.label || column.id);
  const shellRef = useRef(null);
  const bodyRef = useRef(null);
  const trackRef = useRef(null);
  const fixedTrackRef = useRef(null);
  const trackAnchorRef = useRef(null);
  const tableRef = useRef(null);
  const isSyncingScroll = useRef(false);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [useFixedTrack, setUseFixedTrack] = useState(false);
  const [trackLayout, setTrackLayout] = useState({ left: 0, width: 0, bottom: 0 });

  const measureTableWidth = useCallback(() => {
    if (tableRef.current) {
      setScrollWidth(tableRef.current.scrollWidth);
    }
  }, []);

  useLayoutEffect(() => {
    measureTableWidth();
    const tableEl = tableRef.current;
    if (!tableEl) return undefined;

    const observer = new ResizeObserver(measureTableWidth);
    observer.observe(tableEl);
    window.addEventListener('resize', measureTableWidth);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measureTableWidth);
    };
  }, [contacts, measureTableWidth]);

  const syncHorizontalScroll = useCallback((source, scrollLeft) => {
    if (source !== 'body' && bodyRef.current && Math.abs(bodyRef.current.scrollLeft - scrollLeft) > 1) {
      bodyRef.current.scrollLeft = scrollLeft;
    }
    if (source !== 'track' && trackRef.current && Math.abs(trackRef.current.scrollLeft - scrollLeft) > 1) {
      trackRef.current.scrollLeft = scrollLeft;
    }
    if (source !== 'fixed' && fixedTrackRef.current && Math.abs(fixedTrackRef.current.scrollLeft - scrollLeft) > 1) {
      fixedTrackRef.current.scrollLeft = scrollLeft;
    }
  }, []);

  const updateTrackPlacement = useCallback(() => {
    const scrollEl = scrollContainerRef?.current;
    const shellEl = shellRef.current;
    const anchorEl = trackAnchorRef.current;
    if (!scrollEl || !shellEl || !anchorEl) {
      setUseFixedTrack(false);
      return;
    }

    const scrollRect = scrollEl.getBoundingClientRect();
    const shellRect = shellEl.getBoundingClientRect();
    const anchorRect = anchorEl.getBoundingClientRect();

    const tableInView = shellRect.top < scrollRect.bottom && shellRect.bottom > scrollRect.top;
    const anchorBelowViewport = anchorRect.top >= scrollRect.bottom - 2;

    setUseFixedTrack(tableInView && anchorBelowViewport);
    setTrackLayout((prev) => {
      const nextLeft = anchorRect.left;
      const nextWidth = anchorRect.width;
      const nextBottom = Math.max(0, window.innerHeight - scrollRect.bottom);
      if (prev.left === nextLeft && prev.width === nextWidth && prev.bottom === nextBottom) {
        return prev;
      }
      return { left: nextLeft, width: nextWidth, bottom: nextBottom };
    });
  }, [scrollContainerRef]);

  useLayoutEffect(() => {
    updateTrackPlacement();
    const scrollEl = scrollContainerRef?.current;
    const shellEl = shellRef.current;
    if (!scrollEl) return undefined;

    scrollEl.addEventListener('scroll', updateTrackPlacement, { passive: true });
    window.addEventListener('resize', updateTrackPlacement);

    let shellObserver;
    if (shellEl) {
      shellObserver = new ResizeObserver(updateTrackPlacement);
      shellObserver.observe(shellEl);
    }

    return () => {
      scrollEl.removeEventListener('scroll', updateTrackPlacement);
      window.removeEventListener('resize', updateTrackPlacement);
      shellObserver?.disconnect();
    };
  }, [scrollContainerRef, updateTrackPlacement, contacts]);

  useLayoutEffect(() => {
    const scrollLeft = bodyRef.current?.scrollLeft ?? 0;
    if (useFixedTrack && fixedTrackRef.current) {
      fixedTrackRef.current.scrollLeft = scrollLeft;
    } else if (!useFixedTrack && trackRef.current) {
      trackRef.current.scrollLeft = scrollLeft;
    }
  }, [useFixedTrack, scrollWidth]);

  const renderHorizontalTrack = (ref, source) => (
    <div
      ref={ref}
      className="contacts-table-h-track"
      onScroll={(event) => syncHorizontalScroll(source, event.currentTarget.scrollLeft)}
      role="scrollbar"
      aria-orientation="horizontal"
      aria-label={ac('table.scrollColumns')}
    >
      <div style={{ width: scrollWidth || '100%', height: 1 }} aria-hidden />
    </div>
  );

  return (
    <div ref={shellRef} className="contacts-table-shell w-full overflow-hidden">
      <div
        ref={bodyRef}
        className="contacts-table-body-scroll w-full overflow-x-auto"
        onScroll={(event) => syncHorizontalScroll('body', event.currentTarget.scrollLeft)}
      >
        <table ref={tableRef} className="contacts-table-grid min-w-max w-full border-collapse">
          <thead>
            <tr>
              <th
                className={`${ALL_CONTACTS_STICKY_CORNER_HEAD} left-0 w-[48px] min-w-[48px] text-center shadow-[4px_0_8px_-4px_rgba(15,23,42,0.08)]`}
                scope="col"
              >
                #
              </th>
              <th
                className={`${ALL_CONTACTS_STICKY_CORNER_HEAD} left-[48px] w-[44px] min-w-[44px] shadow-[4px_0_8px_-4px_rgba(15,23,42,0.08)]`}
                scope="col"
                aria-label={ac('table.select')}
              />
              <th
                className={`${ALL_CONTACTS_HEAD_CELL} sticky top-0 z-20 text-left min-w-[152px] bg-[#f8fafc]`}
                scope="col"
              >
                {ac('table.conversation')}
              </th>
              {columns.map((column) => (
                <th
                  key={column.id}
                  className={`${ALL_CONTACTS_HEAD_CELL} sticky top-0 z-20 text-left bg-[#f8fafc]`}
                  style={{ minWidth: column.minWidth }}
                  scope="col"
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      onClick={() => onSort(column.id)}
                      className="inline-flex items-center gap-1 hover:text-[#111b21] transition-colors"
                    >
                      {columnLabel(column)}
                      <ArrowUpDown size={10} />
                    </button>
                  ) : (
                    columnLabel(column)
                  )}
                </th>
              ))}
              <th
                className={`${ALL_CONTACTS_HEAD_CELL} sticky top-0 z-20 text-left min-w-[88px] bg-[#f8fafc]`}
                scope="col"
              >
                {ac('table.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((contact, index) => {
              const serialNumber = getContactSerialNumber(index, currentPage, pageSize, usePaginatedSerial);
              const selected = selectedIds.includes(contact.id);
              const rowBg = selected ? 'bg-[#f0faf7]' : index % 2 === 1 ? 'bg-[#fafbfc]' : 'bg-white';

              return (
                <tr
                  key={contact.id}
                  onClick={() => onSelect(contact.id)}
                  className={`cursor-pointer transition-colors ${rowBg}`}
                >
                  <td className={`${ALL_CONTACTS_STICKY_CORNER_BODY} left-0 w-[48px] min-w-[48px] text-center tabular-nums text-[#667781] shadow-[4px_0_8px_-4px_rgba(15,23,42,0.08)] ${rowBg}`}>
                    {serialNumber}
                  </td>
                  <td
                    className={`${ALL_CONTACTS_STICKY_CORNER_BODY} left-[48px] w-[44px] min-w-[44px] shadow-[4px_0_8px_-4px_rgba(15,23,42,0.08)] ${rowBg}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-center">
                      <div
                        onClick={() => onSelect(contact.id)}
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all cursor-pointer ${
                          selected ? 'bg-[#1d4ed8] border-[#1d4ed8]' : 'border-[#aebac1] hover:border-[#1d4ed8]'
                        }`}
                      >
                        {selected && <Check size={10} className="text-white" strokeWidth={3} />}
                      </div>
                    </div>
                  </td>
                  <td
                    className={`${ALL_CONTACTS_BODY_CELL} min-w-[152px] pr-5 ${rowBg}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ContactQuickActions contact={contact} onEdit={onEdit} />
                  </td>
                  {columns.map((column) => {
                    if (column.format === 'phone') {
                      return (
                        <td
                          key={`${contact.id}-${column.id}`}
                          className={`${ALL_CONTACTS_BODY_CELL} min-w-[200px]`}
                          title={formatContactPhoneTitle(contact)}
                        >
                          <ContactPhoneDisplay contact={contact} />
                        </td>
                      );
                    }

                    if (column.id === 'contact_name') {
                      const name = (contact.contact_name ?? '').trim();
                      return (
                        <td
                          key={`${contact.id}-${column.id}`}
                          className={`${ALL_CONTACTS_BODY_CELL} min-w-[180px] max-w-[280px]`}
                          title={name || undefined}
                        >
                          <ContactNameCell contact={contact} />
                        </td>
                      );
                    }

                    if (column.id === 'opt_in' || column.format === 'optIn') {
                      const opt = contact.opt_in ?? contact.optIn;
                      const isOptedIn = opt === 1 || opt === '1' || opt === true;
                      const isOptedOut = opt === 0 || opt === '0' || opt === false;
                      const label = isOptedIn ? 'Opted In' : isOptedOut ? 'Opted Out' : 'Pending';
                      const badgeClass = isOptedIn
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isOptedOut
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200';
                      const dotClass = isOptedIn
                        ? 'bg-emerald-500'
                        : isOptedOut
                          ? 'bg-rose-500'
                          : 'bg-amber-500';

                      return (
                        <td
                          key={`${contact.id}-${column.id}`}
                          className={`${ALL_CONTACTS_BODY_CELL} min-w-[130px]`}
                        >
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${badgeClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                            {label}
                          </span>
                        </td>
                      );
                    }

                    const rawValue = getContactColumnValue(contact, column);
                    const genderKey = column.id === 'gender' ? GENDER_LABEL_KEYS[rawValue] : null;
                    const value = genderKey ? ac(genderKey) : rawValue;
                    const isEmpty = rawValue === EMPTY_CELL;
                    return (
                      <td
                        key={`${contact.id}-${column.id}`}
                        className={`${ALL_CONTACTS_BODY_CELL} max-w-[280px] truncate ${isEmpty ? 'text-[#94a3b8]' : 'text-[#111b21]'}`}
                        title={isEmpty ? undefined : value}
                      >
                        {value}
                      </td>
                    );
                  })}
                  <td
                    className={`${ALL_CONTACTS_BODY_CELL} min-w-[88px]`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ContactTableActions contact={contact} onEdit={onEdit} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div
        ref={trackAnchorRef}
        className={`${CONTACTS_H_TRACK_WRAP_CLASS} ${useFixedTrack ? 'invisible' : ''}`}
      >
        {!useFixedTrack ? (
          renderHorizontalTrack(trackRef, 'track')
        ) : (
          <div className="contacts-table-h-track" aria-hidden>
            <div style={{ width: scrollWidth || '100%', height: 1 }} />
          </div>
        )}
      </div>

      {useFixedTrack && typeof document !== 'undefined' && createPortal(
        <div
          className={`${CONTACTS_H_TRACK_WRAP_CLASS} contacts-table-h-track-wrap--fixed`}
          style={{
            position: 'fixed',
            left: trackLayout.left,
            width: trackLayout.width,
            bottom: trackLayout.bottom,
            zIndex: 40,
          }}
        >
          {renderHorizontalTrack(fixedTrackRef, 'fixed')}
        </div>,
        document.body,
      )}
    </div>
  );
};

export default AllContactsTable;
