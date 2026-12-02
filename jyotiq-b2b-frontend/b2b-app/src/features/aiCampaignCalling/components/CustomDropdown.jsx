import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function CustomDropdown({ 
  value, 
  onChange, 
  options, 
  placeholder = 'Select an option',
  className = '' 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);

  const selectedOption = options.find(opt => opt.value === value);
  const displayValue = selectedOption?.label || placeholder;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - buttonRect.bottom;
      const dropdownHeight = Math.min(options.length * 40, 200); // Estimate dropdown height
      
      // If there's not enough space below, open upward
      if (spaceBelow < dropdownHeight + 20) {
        setDropUp(true);
      } else {
        setDropUp(false);
      }
    }
  }, [isOpen, options.length]);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="h-12 w-full appearance-none rounded-xl border-2 border-[#e2e8f0] bg-white px-4 pr-12 text-[14px] text-[#0f172a] outline-none transition-all duration-200 shadow-sm focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/10 focus:shadow-md hover:border-[#6366f1] hover:shadow-md cursor-pointer font-medium text-left flex items-center justify-between"
      >
        <span className={value ? 'text-[#0f172a]' : 'text-[#64748b]'}>{displayValue}</span>
        <ChevronDown 
          size={18} 
          className={`text-[#64748b] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
        />
      </button>

      {isOpen && (
        <div className={`absolute z-50 w-full rounded-xl border-2 border-[#e2e8f0] bg-white shadow-xl shadow-[#0f172a]/10 overflow-hidden ${
          dropUp ? 'bottom-full mb-2' : 'mt-2'
        }`}>
          <div className="max-h-48 overflow-y-auto">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleSelect(option.value)}
                className={`w-full px-4 py-2.5 text-left text-[13px] transition-all duration-150 flex items-center justify-between ${
                  value === option.value
                    ? 'bg-gradient-to-r from-[#eff6ff] to-[#f8fafc] text-[#0f172a] font-semibold'
                    : 'bg-white text-[#64748b] hover:bg-[#f8fafc] hover:text-[#0f172a] font-medium'
                }`}
              >
                <span>{option.label}</span>
                {value === option.value && (
                  <Check size={14} className="text-[#6366f1]" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}