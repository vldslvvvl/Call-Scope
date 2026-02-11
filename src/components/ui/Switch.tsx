import React from 'react';

interface SwitchProps {
  isOn: boolean;
  onToggle: () => void;
  disabled?: boolean;
  showBorders?: boolean;
}

const Switch: React.FC<SwitchProps> = ({ isOn, onToggle, disabled = false, showBorders = true }) => {
  return (
    <div
      className={`w-[55px] h-full flex items-center justify-center cursor-pointer ${showBorders ? 'border-l-[2px] border-r-[2px] border-[#F6F6F6]' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) {
          onToggle();
        }
      }}
    >
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) {
            onToggle();
          }
        }}
        disabled={disabled}
        className={`
          relative inline-flex items-center h-[18px] w-[35px] shrink-0 cursor-pointer rounded-full 
          transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 
          focus:ring-[#0177FB] focus:ring-offset-2
          ${isOn ? 'bg-[#D9E7FF]' : 'bg-[#D9E7FF]'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <span
          className={`
            pointer-events-none inline-block h-[16px] w-[16px] transform rounded-full 
            shadow-lg ring-0 transition duration-200 ease-in-out
            ${isOn ? 'bg-[#0177FB] translate-x-[17px]' : 'bg-[#B3C4E4] translate-x-[1px]'}
          `}
        />
      </button>
    </div>
  );
};

export default Switch;

