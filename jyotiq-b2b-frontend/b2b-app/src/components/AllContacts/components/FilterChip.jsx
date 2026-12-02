import { X } from 'lucide-react';

const FilterChip = ({ label, onRemove }) => (
  <div className="flex items-center gap-1 bg-[#dbeafe] text-[#1e40af] px-2.5 py-1 rounded-full text-[11px] font-semibold">
    {label}
    <button onClick={onRemove} className="hover:text-[#f15c6d] transition-colors"><X size={10} strokeWidth={3} /></button>
  </div>
);

export default FilterChip;
