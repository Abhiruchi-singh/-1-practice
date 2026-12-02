import { X } from 'lucide-react';

const TabPanelHeader = ({ icon, title, subtitle, onClose, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-[#e9edef] shrink-0">
    <div className="flex items-center gap-3 min-w-0">
      <div className="w-10 h-10 rounded-xl bg-[#dbeafe] flex items-center justify-center text-[#1e40af] shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-[#111b21]">{title}</h2>
        {subtitle && <p className="text-[12px] text-[#667781]">{subtitle}</p>}
      </div>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      {actions}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-full text-[#667781] hover:bg-[#f0f2f5] transition-colors"
        >
          <X size={16} />
        </button>
      )}
    </div>
  </div>
);

const TabPanelFooter = ({ children }) => (
  <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-[#e9edef] bg-[#fafbfc] shrink-0">
    {children}
  </div>
);

export { TabPanelHeader, TabPanelFooter };
