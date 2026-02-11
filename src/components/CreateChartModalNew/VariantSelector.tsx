import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSmartDropdownPosition } from '../../hooks/useSmartDropdownPosition';

interface VariantSelectorProps {
  options: string[];
  selectedVariants: string[];
  onToggle: (variant: string) => void;
}

/**
 * Компонент выбора вариантов ответа для multiple_choice параметров
 * Показывает dropdown с чекбоксами для множественного выбора
 */
const VariantSelector: React.FC<VariantSelectorProps> = ({
  options: rawOptions,
  selectedVariants: rawSelectedVariants,
  onToggle,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  // Фильтруем пустые/null значения из опций и выбранных вариантов
  const options = (rawOptions || []).filter((opt): opt is string => typeof opt === 'string' && opt.length > 0);
  const selectedVariants = (rawSelectedVariants || []).filter((v): v is string => typeof v === 'string' && v.length > 0);

  // Умное позиционирование dropdown
  const dropdownPosition = useSmartDropdownPosition({
    triggerRef: buttonRef,
    dropdownRef: portalRef,
    isOpen,
    dimensions: { height: 200, minWidth: 180, maxWidth: 280, matchTriggerWidth: false, offset: 4 },
  });

  // Отслеживаем монтирование
  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  // Закрытие при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsideButton = buttonRef.current?.contains(target);
      const isClickInsidePortal = portalRef.current?.contains(target);

      if (!isClickInsideButton && !isClickInsidePortal) {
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

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  // Доступные (ещё не выбранные) варианты
  const availableOptions = options.filter(opt => !selectedVariants.includes(opt));

  // Если все варианты выбраны, не показываем кнопку
  if (availableOptions.length === 0 && selectedVariants.length > 0) {
    return null;
  }

  return (
    <>
      <button
        ref={buttonRef}
        onClick={handleToggle}
        className={`h-[28px] px-[10px] border rounded-[4px] font-['Montserrat'] text-[10px] transition-colors ${
          isOpen
            ? 'border-[#0177FB] bg-[#EFF6FF] text-[#0177FB]'
            : 'border-dashed border-[#D1D5DB] text-[#7F8899] hover:border-[#0177FB] hover:text-[#0177FB]'
        }`}
      >
        {selectedVariants.length === 0 ? 'выберите вариант' : '+ вариант'}
      </button>

      {isOpen && isMounted && dropdownPosition && createPortal(
        <div
          ref={portalRef}
          className={`fixed z-[9999] bg-white rounded-[6px] shadow-[0px_4px_12px_rgba(0,0,0,0.1)] border border-[#EDEDED] overflow-hidden min-w-[180px] max-w-[280px] ${
            dropdownPosition.placement === 'up' ? 'origin-bottom' : 'origin-top'
          }`}
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
          }}
        >
          <div className="max-h-[200px] overflow-y-auto py-[4px]">
            {options.map((option) => {
              const isSelected = selectedVariants.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onToggle(option)}
                  className={`w-full flex items-center gap-[8px] px-[12px] py-[8px] font-['Montserrat'] text-[12px] text-left transition-colors ${
                    isSelected
                      ? 'bg-[#EFF6FF] text-[#0177FB]'
                      : 'text-[#415170] hover:bg-[#F9FAFB]'
                  }`}
                >
                  {/* Чекбокс */}
                  <div className={`w-[16px] h-[16px] flex items-center justify-center rounded-[3px] border transition-colors ${
                    isSelected
                      ? 'bg-[#0177FB] border-[#0177FB]'
                      : 'bg-white border-[#D1D5DB]'
                  }`}>
                    {isSelected && (
                      <svg width="10" height="10" viewBox="0 0 14 14" fill="none">
                        <path
                          d="M2 7L5.5 10.5L12 4"
                          stroke="white"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>

                  {/* Текст варианта */}
                  <span className="flex-1 truncate">{option}</span>
                </button>
              );
            })}

            {options.length === 0 && (
              <div className="px-[12px] py-[16px] text-center font-['Montserrat'] text-[12px] text-[#BCBCBC]">
                Нет доступных вариантов
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default VariantSelector;
