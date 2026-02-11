import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

interface StepModeSelectorProps {
  stepMode: 'days' | 'weeks' | 'months';
  onStepModeChange: (mode: 'days' | 'weeks' | 'months') => void;
  availableOptions: Array<'days' | 'weeks' | 'months'>;
  visible: boolean;
}

const StepModeSelector: React.FC<StepModeSelectorProps> = ({
  stepMode,
  onStepModeChange,
  availableOptions,
  visible,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const stepModeLabels: Record<'days' | 'weeks' | 'months', string> = {
    days: 'По дням',
    weeks: 'По неделям',
    months: 'По месяцам',
  };

  const calculateDropdownPosition = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const dropdownWidth = 150;
      const viewportWidth = window.innerWidth;
      const padding = 8;

      let left = rect.left;
      if (left + dropdownWidth > viewportWidth - padding) {
        left = viewportWidth - dropdownWidth - padding;
      }
      if (left < padding) {
        left = padding;
      }

      setDropdownPosition({
        top: rect.bottom + 4,
        left: left,
        width: Math.max(rect.width, dropdownWidth),
      });
    }
  };

  const toggleDropdown = () => {
    if (isOpen) {
      setIsOpen(false);
      setDropdownPosition(null);
    } else {
      setIsOpen(true);
      calculateDropdownPosition();
    }
  };

  const handleOptionSelect = (option: 'days' | 'weeks' | 'months') => {
    onStepModeChange(option);
    setIsOpen(false);
    setDropdownPosition(null);
  };

  // Обработчик клика вне области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (
        isOpen &&
        !target.closest(".step-mode-selector") &&
        !target.closest(".step-mode-dropdown")
      ) {
        setIsOpen(false);
        setDropdownPosition(null);
      }
    };

    if (isOpen) {
      const timeoutId = setTimeout(() => {
        document.addEventListener("mousedown", handleClickOutside);
      }, 0);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isOpen]);

  if (!visible) {
    return null;
  }

  return (
    <>
      <button
        ref={buttonRef}
        onClick={toggleDropdown}
        className={`step-mode-selector rounded-[8px] h-[31px] px-[10px] transition-colors flex items-center gap-[8px] overflow-hidden justify-between ${
          isOpen ? 'border border-[#0177FB] bg-white' : 'bg-[#EFF6FF] hover:bg-[#E5F2FF]'
        }`}
      >
        <span className="text-[12px] font-medium text-[#415170] whitespace-nowrap">
          {stepModeLabels[stepMode]}
        </span>
        <svg
          width="9"
          height="5"
          viewBox="0 0 9 5"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`transition-transform flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`}
        >
          <path
            d="M1 1L4.5 4L8 1"
            stroke="#415170"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Дропдаун */}
      {isOpen &&
        dropdownPosition &&
        createPortal(
          <div
            className="step-mode-dropdown fixed bg-white border border-[#0177FB] rounded-[8px] shadow-lg z-50 overflow-hidden"
            style={{
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              width: 130,
            }}
          >
            {availableOptions.map((option) => (
              <button
                key={option}
                onClick={() => handleOptionSelect(option)}
                className={`w-full px-[12px] py-[8px] text-left text-[12px] font-medium transition-colors whitespace-nowrap ${
                  stepMode === option
                    ? "bg-[#EFF6FF] text-[#0177FB]"
                    : "text-[#415170] hover:bg-[#F6F6F6]"
                }`}
              >
                {stepModeLabels[option]}
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  );
};

export default StepModeSelector;

