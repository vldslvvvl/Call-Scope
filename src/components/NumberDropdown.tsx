import React, { useState, useEffect, useRef } from 'react';
import arrowIcon from '../assets/icons/arrow.svg';
import checkIcon from '../assets/icons/check.svg';

interface NumberDropdownProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

const NumberDropdown: React.FC<NumberDropdownProps> = ({ 
  value, 
  onChange, 
  min = 1, 
  max = 9 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Создаем массив чисел от min до max
  const numbers = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  // Обработчик клика вне дропдауна для его закрытия
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Кнопка дропдауна */}
      <div 
        className="flex items-center justify-between h-[38px] border border-[#0177FB] rounded-[8px] px-[10px] cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="text-[12px] font-medium text-[#415170]">{value}</span>
        <img 
          src={arrowIcon} 
          alt="Открыть" 
          className={`w-[22px] h-[22px] transform ${isOpen ? 'rotate-90' : '-rotate-90'}`} 
          style={{ filter: 'invert(29%) sepia(91%) saturate(1954%) hue-rotate(202deg) brightness(95%) contrast(98%)' }}
        />
      </div>

      {/* Выпадающий список */}
      {isOpen && (
        <div className="absolute left-0 right-0 z-10 border border-[#EFF6FF] rounded-[8px] bg-white mt-[2px] shadow-md pl-[6px] pr-[10px]">
          <div 
            className="max-h-[200px] overflow-y-auto custom-scrollbar"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: '#0177FB #EFF6FF'
            }}
          >
            <style>
              {`
              .custom-scrollbar::-webkit-scrollbar {
                width: 4px;
                border-radius: 9999px;
              }
              .custom-scrollbar::-webkit-scrollbar-track {
                background: #EFF6FF;
                border-radius: 9999px;
              }
              .custom-scrollbar::-webkit-scrollbar-thumb {
                background-color: #0177FB;
                border-radius: 9999px;
              }
              `}
            </style>
            {numbers.map((num) => (
              <div 
                key={num}
                className={`flex items-center justify-between py-[8px] px-[6px] cursor-pointer rounded-[8px] ${
                  value === num ? 'bg-[#0177FB]' : 'hover:bg-[#EFF6FF]'
                }`}
                onClick={() => {
                  onChange(num);
                  setIsOpen(false);
                }}
              >
                <span className={`text-[12px] font-medium ${value === num ? 'text-white' : 'text-[#415170]'}`}>
                  {num}
                </span>
                {value === num && (
                  <img src={checkIcon} alt="Выбрано" className="w-[6px] h-[5px]" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NumberDropdown; 