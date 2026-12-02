const SidebarNavBtn = ({ active, onClick, icon, label, count }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors text-left ${
      active
        ? 'bg-[#f0f2f5]'
        : 'hover:bg-[#f7f8fa]'
    }`}
  >
    <div className="flex items-center gap-2.5 min-w-0 flex-1">
      <span className={`shrink-0 ${active ? 'text-[#1e40af]' : 'text-[#667781]'}`}>{icon}</span>
      <span className={`text-[13px] font-medium truncate ${active ? 'text-[#1e40af] font-semibold' : 'text-[#111b21]'}`}>{label}</span>
    </div>
    {count !== undefined && (
      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
        active ? 'bg-[#1e40af] text-white' : 'bg-[#e9edef] text-[#667781]'
      }`}>{count}</span>
    )}
  </button>
);

export default SidebarNavBtn;
