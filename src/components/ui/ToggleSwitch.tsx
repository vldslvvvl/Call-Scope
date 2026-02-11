import React from 'react';

interface ToggleSwitchProps {
  isOn: boolean;
  onToggle: () => void;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ isOn, onToggle }) => {
  return (
    <div className="flex items-center">
      <div className="h-[30px] w-[55px] bg-[#EFF6FF] rounded-[8px] flex items-center p-[3px] relative cursor-pointer" onClick={onToggle}>
        <div 
          className={`absolute h-[24px] w-[24px] rounded-[8px] transition-all duration-300 ${isOn ? 'bg-[#0177FB] right-[3px]' : 'bg-[#FF4C00] left-[3px]'}`} 
        />
        <div 
          className={`flex-grow h-full flex items-center justify-center text-[10px] font-medium z-[1] ${isOn ? 'text-[#B3C4E4]' : 'text-white'}`}
        >
          off
        </div>
        <div 
          className={`flex-grow h-full flex items-center justify-center text-[10px] font-medium z-[1] ${isOn ? 'text-white' : 'text-[#B3C4E4]'}`}
        >
          on
        </div>
      </div>
    </div>
  );
};

export default ToggleSwitch; 