import React from 'react';
import { WidgetType } from '../../types/dashboard';

interface SelectWidgetTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectType: (type: WidgetType) => void;
}

/**
 * Модалка выбора типа виджета (График или Цифра)
 */
export const SelectWidgetTypeModal: React.FC<SelectWidgetTypeModalProps> = ({
  isOpen,
  onClose,
  onSelectType,
}) => {
  if (!isOpen) {
    return null;
  }

  const handleSelectChart = () => {
    onSelectType('chart');
    onClose();
  };

  const handleSelectNumber = () => {
    onSelectType('number');
    onClose();
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-[12px] shadow-lg p-[32px] w-[620px] max-w-[90vw]">
        {/* Заголовок */}
        <h2 className="font-['Montserrat'] text-[20px] font-semibold text-[#415170] mb-[24px]">
          Выберите тип виджета
        </h2>

        {/* Карточки выбора */}
        <div className="grid grid-cols-2 gap-[16px] mb-[24px]">
          {/* Карточка "График" */}
          <button
            onClick={handleSelectChart}
            className="flex flex-col items-center justify-center p-[24px] border-2 border-[#E5E7EB] rounded-[8px] hover:border-[#0177FB] hover:bg-[#F0F7FF] transition-all cursor-pointer group"
          >
            {/* Иконка графика */}
            <svg
              width="48"
              height="48"
              viewBox="0 0 48 48"
              fill="none"
              className="mb-[12px]"
            >
              <rect
                x="8"
                y="32"
                width="8"
                height="12"
                rx="2"
                className="fill-[#0177FB] opacity-70"
              />
              <rect
                x="20"
                y="20"
                width="8"
                height="24"
                rx="2"
                className="fill-[#0177FB]"
              />
              <rect
                x="32"
                y="12"
                width="8"
                height="32"
                rx="2"
                className="fill-[#0177FB] opacity-70"
              />
            </svg>
            <span className="font-['Montserrat'] text-[16px] font-medium text-[#415170] group-hover:text-[#0177FB]">
              График
            </span>
            <span className="font-['Montserrat'] text-[12px] text-[#7F8899] mt-[4px]">
              Временной ряд данных
            </span>
          </button>

          {/* Карточка "Цифра" */}
          <button
            onClick={handleSelectNumber}
            className="flex flex-col items-center justify-center p-[24px] border-2 border-[#E5E7EB] rounded-[8px] hover:border-[#0177FB] hover:bg-[#F0F7FF] transition-all cursor-pointer group"
          >
            {/* Иконка цифры */}
            <svg
              width="48"
              height="48"
              viewBox="0 0 48 48"
              fill="none"
              className="mb-[12px]"
            >
              <text
                x="24"
                y="34"
                textAnchor="middle"
                className="font-['Montserrat'] font-bold text-[32px] fill-[#0177FB]"
              >
                42
              </text>
            </svg>
            <span className="font-['Montserrat'] text-[16px] font-medium text-[#415170] group-hover:text-[#0177FB]">
              Цифра
            </span>
            <span className="font-['Montserrat'] text-[12px] text-[#7F8899] mt-[4px]">
              Одна метрика
            </span>
          </button>
        </div>

        {/* Кнопка отмены */}
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-[16px] py-[8px] text-[14px] font-['Montserrat'] text-[#7F8899] hover:text-[#415170] transition-colors"
          >
            Отмена
          </button>
        </div>
      </div>
    </div>
  );
};
