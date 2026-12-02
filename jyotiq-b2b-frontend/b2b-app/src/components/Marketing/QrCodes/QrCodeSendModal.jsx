import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, Send, User } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import marketingService from '../../../services/marketingService';
import { SELECTION_CONTACTS_LIMIT } from '../../AllContacts/constants/pagination';
import ContactAvatar from '../../AllContacts/components/ContactAvatar';
import ModalShell from '../../AllContacts/components/ModalShell';
import { formatContactPhoneTitle } from '../../AllContacts/components/ContactPhoneDisplay';
import { normalizeContact } from '../../AllContacts/utils/contactNormalize';

import { normalizePhoneE164 } from '../../../constants/countryCodes';

function fillI18nTemplate(str, vars) {
  if (!str) return '';
  return String(str).replace(/\{(\w+)\}/g, (_, key) => (vars[key] != null ? String(vars[key]) : ''));
}

function buildContactMobileNumber(contact) {
  const cleanMobile = String(contact?.contact_number ?? contact?.contactNumber ?? contact?.mobile ?? '')
    .replace(/\D/g, '');
  if (!cleanMobile) return '';

  const countryCode = String(contact?.country_code ?? contact?.countryCode ?? '91').replace(/\D/g, '') || '91';
  const { fullMobile } = normalizePhoneE164(cleanMobile, countryCode);
  return fullMobile;
}

const QrCodeSendModal = ({
  open,
  qrCode,
  sending = false,
  onClose,
  onSend,
}) => {
  const { t } = useLanguage();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);

  useEffect(() => {
    if (!open) {
      setSearchQuery('');
      setSelectedContact(null);
      setLoadError('');
      return undefined;
    }

    let cancelled = false;

    const loadContacts = async () => {
      try {
        setLoading(true);
        setLoadError('');

        const data = await marketingService.getContacts(1, SELECTION_CONTACTS_LIMIT);
        if (cancelled) return;

        const success =
          data?.responseCode === '00'
          || data?.success === true
          || Array.isArray(data?.data);

        if (!success) {
          setLoadError(data?.responseMessage || t('whatsappQrCodes.sendQrLoadContactsError'));
          setContacts([]);
          return;
        }

        const raw = Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.contacts)
            ? data.contacts
            : [];

        setContacts(
          raw
            .map(normalizeContact)
            .filter((contact) => contact.id != null && buildContactMobileNumber(contact)),
        );
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load contacts for Send QR:', err);
          setLoadError(t('whatsappQrCodes.sendQrLoadContactsError'));
          setContacts([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadContacts();
    return () => { cancelled = true; };
  }, [open, t]);

  const filteredContacts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return contacts;

    return contacts.filter((contact) => {
      const name = String(contact.contact_name || '').toLowerCase();
      const phone = String(contact.contact_number || '').toLowerCase();
      const email = String(contact.contact_email || '').toLowerCase();
      return name.includes(query) || phone.includes(query) || email.includes(query);
    });
  }, [contacts, searchQuery]);

  const handleConfirm = () => {
    if (!selectedContact) return;
    const mobileNumber = buildContactMobileNumber(selectedContact);
    if (!mobileNumber) return;
    onSend?.(selectedContact, mobileNumber);
  };

  if (!open) return null;

  const qrLabel = qrCode?.id ? `#${qrCode.id}` : '';

  return (
    <ModalShell
      title={t('whatsappQrCodes.sendQrTitle')}
      subtitle={fillI18nTemplate(t('whatsappQrCodes.sendQrDesc'), { id: qrLabel })}
      icon={<Send size={16} />}
      onClose={onClose}
      closeDisabled={sending}
      maxWidthClass="max-w-md"
      bodyClassName="p-0"
      footer={(
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="inline-flex h-9 items-center rounded-lg border border-[#e9edef] px-3.5 text-[12px] font-semibold text-[#374151] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t('whatsappQrCodes.sendQrCancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedContact || sending}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {sending ? t('whatsappQrCodes.sendQrSending') : t('whatsappQrCodes.sendQrConfirm')}
          </button>
        </div>
      )}
    >
      <div className="sticky top-0 z-10 border-b border-[#e9edef] bg-[#fafbfc] px-3 py-2.5">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={t('whatsappQrCodes.sendQrSearchPlaceholder')}
            disabled={loading || Boolean(loadError)}
            className="w-full rounded-lg border border-[#e9edef] bg-white py-2 pl-8 pr-3 text-[12px] text-[#111b21] placeholder:text-[#94a3b8] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15 disabled:opacity-60"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Loader2 size={24} className="mb-2 animate-spin text-[#1d4ed8]" />
          <p className="text-[12px] font-medium text-[#667781]">{t('whatsappQrCodes.sendQrLoadingContacts')}</p>
        </div>
      ) : loadError ? (
        <div className="px-4 py-10 text-center">
          <p className="text-[12px] font-medium text-[#b91c1c]">{loadError}</p>
        </div>
      ) : filteredContacts.length === 0 ? (
        <div className="px-4 py-10 text-center">
          <p className="text-[12px] font-medium text-[#667781]">
            {searchQuery.trim()
              ? t('whatsappQrCodes.sendQrNoContactsFound')
              : t('whatsappQrCodes.sendQrNoContacts')}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#f0f2f5]">
          {filteredContacts.map((contact) => {
            const isSelected = String(selectedContact?.id) === String(contact.id);
            const phoneTitle = formatContactPhoneTitle(contact);

            return (
              <button
                key={contact.id}
                type="button"
                onClick={() => setSelectedContact(contact)}
                className={`group flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors ${
                  isSelected ? 'bg-[#eff6ff]' : 'hover:bg-[#f0f9ff] active:bg-[#dbeafe]'
                }`}
              >
                <ContactAvatar contact={contact} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-[#111b21]">
                    {contact.contact_name || t('whatsappQrCodes.sendQrUnnamedContact')}
                  </p>
                  <p className="truncate text-[10px] text-[#667781]">
                    {phoneTitle || contact.contact_number}
                  </p>
                </div>
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    isSelected
                      ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                      : 'border-[#cbd5e1] bg-white text-transparent group-hover:border-[#93c5fd]'
                  }`}
                >
                  <User size={9} />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

export default QrCodeSendModal;
