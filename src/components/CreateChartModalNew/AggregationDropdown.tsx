import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSmartDropdownPosition } from '../../hooks/useSmartDropdownPosition';

export interface AggregationOption {
  value: string;
  label: string;
  hint?: string; // Excel-формула (AVG, SUM, etc.)
}

interface AggregationDropdownProps {
  value: string;
  options: AggregationOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

/**
 * Dropdown для выбора типа агрегации (без поиска)
 * Использует Portal для рендера выпадающего списка
 */
const AggregationDropdown: React.FC<AggregationDropdownProps> = ({
  value,
  options,
  onChange,
  placeholder = 'Выберите агрегацию',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(opt => opt.value === value);

  // Умное позиционирование dropdown
  const dropdownPosition = useSmartDropdownPosition({
    triggerRef,
    dropdownRef: portalRef,
    isOpen,
    dimensions: { height: 150, matchTriggerWidth: true, offset: 4 },
  });

  // Закрытие при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsideTrigger = triggerRef.current?.contains(target);
      const isClickInsidePortal = portalRef.current?.contains(target);

      if (!isClickInsideTrigger && !isClickInsidePortal) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen(!isOpen);
  };

  return (
    <div ref={triggerRef} className="relative">
      {/* Триггер */}
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`flex-1 min-w-0 h-[36px] pl-[8px] pr-[24px] bg-white border border-[#EDEDED] font-['Montserrat'] rounded-[4px] text-[12px] focus:outline-none focus:ring-1 focus:ring-[#0177FB] appearance-none flex items-center gap-[6px] transition-colors w-full ${
          disabled
            ? 'bg-[#F9FAFB] cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:bg-[#F9FAFB] hover:border-[#0177FB]/30'
        }`}
      >
        <span className="text-[#415170] truncate text-left flex-1">
          {selectedOption?.label || placeholder}
        </span>
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          className={`absolute right-[8px] top-1/2 -translate-y-1/2 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path d="M1 1L5 5L9 1" stroke="#7F8899" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Выпадающий список через портал */}
      {isOpen && dropdownPosition && createPortal(
        <div
          ref={portalRef}
          className={`fixed z-[9999] bg-white rounded-[6px] shadow-[0px_4px_12px_rgba(0,0,0,0.1)] border border-[#EDEDED] overflow-hidden ${
            dropdownPosition.placement === 'up' ? 'origin-bottom' : 'origin-top'
          }`}
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: dropdownPosition.width === 'auto'
              ? 'auto'
              : `${dropdownPosition.width}px`
          }}
        >
          {/* Список опций без поиска */}
          <div className="max-h-[200px] overflow-y-auto">
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleSelect(option.value)}
                  className={`w-full flex items-center gap-[8px] px-[12px] py-[8px] font-['Montserrat'] text-[12px] text-left transition-colors ${
                    isSelected
                      ? 'bg-[#0177FB] text-white'
                      : 'text-[#415170] hover:bg-[#F9FAFB]'
                  }`}
                >
                  {/* Текст и hint */}
                  <span className="flex-1 flex items-center gap-[6px]">
                    {option.label}
                    {option.hint && (
                      <span className={`text-[10px] ${isSelected ? 'text-white/60' : 'text-[#9CA3AF]'}`}>
                        {option.hint}
                      </span>
                    )}
                  </span>

                  {/* Галочка для выбранного */}
                  {isSelected && (
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path
                        d="M2 7L5.5 10.5L12 4"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default AggregationDropdown;
