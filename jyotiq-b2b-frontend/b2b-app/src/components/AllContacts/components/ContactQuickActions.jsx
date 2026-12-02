import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Sparkles } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { formatCampaignMemberMobile } from '../../../constants/countryCodes';
import { buildClientChatOpenUrl } from '../../ClientChat/routes';
import { formatAllContactsText } from '../utils/allContactsText';
import {
  getContactDisplayName,
  getContactEmail,
  getContactId,
} from '../utils/contactQuickActionUtils';
import ContactActionNoticeModal from './ContactActionNoticeModal';

const EMAIL_SEND_PATH = '/dashboard/email/send';

const ICON_CLASS = 'h-4 w-4';

const SQUARE_BTN =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#e8ecef] bg-white transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1';

const WhatsAppOutlineIcon = ({ className = ICON_CLASS }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
    <path d="M12 2.1a9.85 9.85 0 0 0-8.53 14.8L2 22l5.25-1.37A9.9 9.9 0 1 0 12 2.1Zm0 17.9c-1.5 0-2.9-.4-4.1-1.1l-.3-.18-3.1.8.84-3.03-.2-.32A7.9 7.9 0 1 1 12 20Zm4.34-5.73c-.24-.12-1.45-.71-1.67-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06-.24-.12-1-.36-1.9-1.16-.7-.62-1.18-1.38-1.32-1.62-.14-.24-.01-.37.1-.48.1-.1.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.48-.4-.41-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.68 2.56 4.08 3.58.57.24 1.02.38 1.37.48.58.18 1.1.16 1.52.1.46-.07 1.45-.59 1.66-1.15.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
  </svg>
);

const WhatsAppGlyph = ({ className = 'h-[26px] w-[26px]' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
    <path d="M12 2.1a9.85 9.85 0 0 0-8.53 14.8L2 22l5.25-1.37A9.9 9.9 0 1 0 12 2.1Zm0 17.9c-1.5 0-2.9-.4-4.1-1.1l-.3-.18-3.1.8.84-3.03-.2-.32A7.9 7.9 0 1 1 12 20Zm4.34-5.73c-.24-.12-1.45-.71-1.67-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06-.24-.12-1-.36-1.9-1.16-.7-.62-1.18-1.38-1.32-1.62-.14-.24-.01-.37.1-.48.1-.1.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.48-.4-.41-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.68 2.56 4.08 3.58.57.24 1.02.38 1.37.48.58.18 1.1.16 1.52.1.46-.07 1.45-.59 1.66-1.15.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
  </svg>
);

const SmsOutlineIcon = ({ className = ICON_CLASS }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21 15a4 4 0 0 1-4 4H7l-4 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"
    />
    <circle cx="9" cy="12" r="0.75" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="0.75" fill="currentColor" stroke="none" />
    <circle cx="15" cy="12" r="0.75" fill="currentColor" stroke="none" />
  </svg>
);

const NOTICE_CONFIG = {
  'no-email': {
    variant: 'email',
    icon: <Mail size={26} strokeWidth={1.8} />,
    titleKey: 'quickActions.noEmailTitle',
    messageKey: 'quickActions.noEmailMessage',
    showEdit: true,
  },
  'no-phone': {
    variant: 'phone',
    icon: <WhatsAppGlyph />,
    titleKey: 'quickActions.noPhoneTitle',
    messageKey: 'quickActions.noPhoneMessage',
    showEdit: true,
  },
  'coming-soon': {
    variant: 'soon',
    icon: <Sparkles size={26} strokeWidth={1.8} />,
    titleKey: 'quickActions.comingSoonTitle',
    messageKey: 'quickActions.comingSoonMessage',
    showEdit: false,
  },
};

const ContactQuickActions = ({ contact, onEdit, className = '' }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const [notice, setNotice] = useState(null);

  const contactName = getContactDisplayName(contact);

  const handleWhatsApp = (event) => {
    event.stopPropagation();
    const phone = formatCampaignMemberMobile(contact);
    const contactId = getContactId(contact);
    if (!phone && !contactId) {
      setNotice('no-phone');
      return;
    }
    navigate(
      buildClientChatOpenUrl({
        contact: phone || undefined,
        contactId: contactId || undefined,
        name: contactName || undefined,
      }),
    );
  };

  const handleEmail = (event) => {
    event.stopPropagation();
    const email = getContactEmail(contact);
    if (!email) {
      setNotice('no-email');
      return;
    }
    navigate(EMAIL_SEND_PATH, {
      state: {
        toEmail: email,
        toName: contactName,
        contactId: getContactId(contact) || undefined,
      },
    });
  };

  const handleSms = (event) => {
    event.stopPropagation();
    setNotice('coming-soon');
  };

  const handleEditFromNotice = () => {
    setNotice(null);
    onEdit?.(contact);
  };

  const noticeConfig = notice ? NOTICE_CONFIG[notice] : null;

  return (
    <>
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <button
          type="button"
          onClick={handleWhatsApp}
          title={ac('quickActions.whatsapp')}
          aria-label={ac('quickActions.whatsapp')}
          className={`${SQUARE_BTN} text-[#22c55e] hover:border-[#bbf7d0] hover:bg-[#f0fdf4] focus-visible:ring-[#22c55e]`}
        >
          <WhatsAppOutlineIcon />
        </button>

        <button
          type="button"
          onClick={handleEmail}
          title={ac('quickActions.email')}
          aria-label={ac('quickActions.email')}
          className={`${SQUARE_BTN} text-[#3b82f6] hover:border-[#bfdbfe] hover:bg-[#eff6ff] focus-visible:ring-[#3b82f6]`}
        >
          <Mail className={ICON_CLASS} strokeWidth={1.75} aria-hidden />
        </button>

        <button
          type="button"
          onClick={handleSms}
          title={ac('quickActions.smsLocked')}
          aria-label={ac('quickActions.smsLocked')}
          className={`${SQUARE_BTN} text-[#8b5cf6] hover:border-[#ddd6fe] hover:bg-[#f5f3ff] focus-visible:ring-[#8b5cf6]`}
        >
          <SmsOutlineIcon />
        </button>
      </div>

      {noticeConfig && (
        <ContactActionNoticeModal
          variant={noticeConfig.variant}
          title={ac(noticeConfig.titleKey)}
          message={ac(noticeConfig.messageKey)}
          contactName={contactName || undefined}
          icon={noticeConfig.icon}
          showEdit={noticeConfig.showEdit}
          onEdit={handleEditFromNotice}
          onClose={() => setNotice(null)}
        />
      )}
    </>
  );
};

export default ContactQuickActions;
