import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2, Trash2, X } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { CONTACT_TABLE_GRID } from '../constants/contactColumns';
import { formatAllContactsText } from '../utils/allContactsText';
import { ContactPhoneDisplay } from './ContactPhoneDisplay';
import ContactNameCell from './ContactNameCell';
import ContactQuickActions from './ContactQuickActions';
import ContactTableActions from './ContactTableActions';

const ContactRow = ({
  contact,
  serialNumber,
  selected,
  onSelect,
  onEdit,
  onAddTag,
  onRemoveFromGroup,
  removingFromGroup = false,
}) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const [showTagInput, setShowTagInput] = useState(false);
  const [tagVal, setTagVal] = useState('');

  const closeTagInput = () => {
    setTagVal('');
    setShowTagInput(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`${CONTACT_TABLE_GRID} min-w-[720px] items-center border-b border-[#f0f2f5] px-4 py-2.5 cursor-pointer transition-colors hover:bg-[#f5f6f6] ${
        selected ? 'bg-[#f0faf7]' : ''
      }`}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
    >
      <p className="text-[12px] font-medium text-[#667781] tabular-nums text-center">
        {serialNumber}
      </p>

      <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
        <div
          onClick={(e) => { e.stopPropagation(); onSelect(); }}
          className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-all cursor-pointer ${
            selected ? 'bg-[#1d4ed8] border-[#1d4ed8]' : 'border-[#aebac1] hover:border-[#1d4ed8]'
          }`}
        >
          {selected && <Check size={10} className="text-white" strokeWidth={3} />}
        </div>
      </div>

      <div className="flex items-center pr-3" onClick={(e) => e.stopPropagation()}>
        <ContactQuickActions contact={contact} onEdit={() => onEdit()} />
      </div>

      <div className="min-w-0 pl-1 pr-4">
        <ContactNameCell contact={contact} showEmail />
      </div>

      <div className="flex items-center min-w-0 pr-2">
        <ContactPhoneDisplay contact={contact} />
      </div>

      <div className="flex items-center gap-1.5 flex-wrap" onClick={(e) => e.stopPropagation()}>
        {(() => {
          const opt = contact.opt_in ?? contact.optIn;
          const isOptedIn = opt === 1 || opt === '1' || opt === true;
          const isOptedOut = opt === 0 || opt === '0' || opt === false;
          const label = isOptedIn ? 'Opted In' : isOptedOut ? 'Opted Out' : 'Pending';
          const badgeClass = isOptedIn
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : isOptedOut
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-amber-50 text-amber-700 border-amber-200';
          const dotClass = isOptedIn ? 'bg-emerald-500' : isOptedOut ? 'bg-rose-500' : 'bg-amber-500';
          return (
            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${badgeClass}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
              {label}
            </span>
          );
        })()}
        {contact.tags?.slice(0, 2).map((tag, idx) => (
          <span key={idx} className="bg-[#dbeafe] text-[#1e40af] px-2 py-0.5 rounded-full text-[10px] font-semibold">
            {tag}
          </span>
        ))}
        {contact.tags?.length > 2 && (
          <span className="text-[10px] text-[#667781]">+{contact.tags.length - 2}</span>
        )}
        <div className="relative">
          {showTagInput ? (
            <div className="flex items-center gap-1 bg-white border border-[#e9edef] rounded-lg px-2 py-1 shadow-lg absolute right-0 top-1/2 -translate-y-1/2 z-20 min-w-[150px]">
              <input
                autoFocus
                value={tagVal}
                onChange={(e) => setTagVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && tagVal) { onAddTag(tagVal); closeTagInput(); }
                  if (e.key === 'Escape') closeTagInput();
                }}
                placeholder={ac('tagsField.tagNamePlaceholder')}
                className="bg-transparent text-[11px] outline-none flex-1 text-[#111b21] placeholder:text-[#aebac1]"
              />
              <button
                type="button"
                onClick={closeTagInput}
                className="p-1 rounded-md text-[#667781] hover:text-[#f15c6d] hover:bg-[#f0f2f5] transition-colors"
                aria-label={ac('form.cancel')}
              >
                <X size={10} strokeWidth={3} />
              </button>
              <button
                type="button"
                onClick={() => { if (tagVal) { onAddTag(tagVal); closeTagInput(); } }}
                className="bg-[#1d4ed8] text-white p-1 rounded-md"
                aria-label={ac('tagsField.addTag')}
              >
                <Check size={10} strokeWidth={3} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowTagInput(true)}
              className="text-[10px] text-[#667781] hover:text-[#1d4ed8] transition-colors px-2 py-0.5 rounded border border-[#e9edef] hover:border-[#1d4ed8]"
            >{ac('tagsField.plusTag')}</button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        <ContactTableActions
          contact={contact}
          onEdit={() => onEdit()}
        />
        {onRemoveFromGroup && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onRemoveFromGroup(); }}
            disabled={removingFromGroup}
            title={ac('bulkBar.removeFromGroup')}
            aria-label={ac('bulkBar.removeFromGroup')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#f15c6d] border border-[#fecdd3] bg-[#fff1f2] hover:bg-[#ffe4e6] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {removingFromGroup ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Trash2 size={12} />
            )}
            {ac('tagsField.remove')}
          </button>
        )}
      </div>
    </motion.div>
  );
};

export default ContactRow;
