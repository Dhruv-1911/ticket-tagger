import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

interface SelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export default function Select({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select option',
  disabled = false,
  className = '',
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (val: string) => {
    if (disabled) return;
    onChange(val);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`} id={id}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full gap-2 px-3.5 py-2 text-sm font-medium text-text-primary bg-bg-panel border border-border-subtle rounded-xl shadow-xs transition-all duration-150 cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent-indigo/20 focus:border-accent-indigo hover:border-border-hover hover:bg-bg-hover disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <span className="flex items-center gap-2 truncate">
          {selectedOption?.icon}
          {selectedOption ? selectedOption.label : <span className="text-text-disabled">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-text-disabled transition-transform duration-200 flex-shrink-0 ${
            isOpen ? 'rotate-180 text-accent-indigo-hover' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute z-50 w-full min-w-[200px] mt-1.5 bg-bg-panel border border-border-subtle rounded-xl shadow-xl focus:outline-none overflow-hidden max-h-64 overflow-y-auto py-1"
          >
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    onClick={() => handleSelect(option.value)}
                    className={`flex items-center justify-between w-full px-3.5 py-2.5 text-sm text-left transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-accent-indigo/10 text-accent-indigo-hover font-semibold'
                        : 'text-text-primary hover:bg-bg-hover'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {option.icon}
                      {option.label}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-accent-indigo-hover flex-shrink-0" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
