import { EMPTY_CELL } from '../constants/contactColumns';
import ContactAvatar from './ContactAvatar';

const ContactNameCell = ({ contact, showEmail = false }) => {
  const name = (contact?.contact_name ?? '').trim();
  const email = (contact?.contact_email ?? '').trim();

  if (!name) {
    return <span className="text-[#94a3b8]">{EMPTY_CELL}</span>;
  }

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <ContactAvatar contact={contact} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-[#111b21]">{name}</p>
        {showEmail && email ? (
          <p className="truncate text-[11px] text-[#667781]">{email}</p>
        ) : null}
      </div>
    </div>
  );
};

export default ContactNameCell;
