import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { formatAllContactsText } from '../utils/allContactsText';

const CollapsibleFormSection = ({
  title,
  optional = false,
  defaultOpen = false,
  children,
  badge,
}) => {
  const { t } = useLanguage();
  const optionalLabel = formatAllContactsText(t, 'form.optional');
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-[#e9edef] bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full flex items-center gap-2 px-3.5 py-2.5 text-left hover:bg-[#f8fafc] transition-colors"
      >
        <ChevronDown
          size={14}
          className={`shrink-0 text-[#94a3b8] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
        <span className="flex-1 min-w-0 text-[12px] font-semibold text-[#111b21] truncate">
          {title}
          {optional && (
            <span className="font-normal text-[#94a3b8] ml-1.5">{optionalLabel}</span>
          )}
        </span>
        {badge && (
          <span className="shrink-0 text-[10px] font-medium text-[#64748b] bg-[#f1f5f9] px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </button>
      {open && (
        <div className="px-3.5 pb-3.5 pt-0 border-t border-[#f0f2f5]">
          <div className="pt-3">{children}</div>
        </div>
      )}
    </div>
  );
};

export default CollapsibleFormSection;
