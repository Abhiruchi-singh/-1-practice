const FormField = ({ label, required, children, compact = false }) => (
  <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
    <label
      className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-semibold text-[#667781] flex items-center gap-1`}
    >
      {label}
      {required && <span className="text-[#f15c6d]">*</span>}
    </label>
    {children}
  </div>
);

export default FormField;
