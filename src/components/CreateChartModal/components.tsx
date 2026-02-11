import React from "react";

/**
 * Унифицированная кнопка удаления
 */
interface DeleteButtonProps {
  onClick: () => void;
  disabled?: boolean;
  variant?: "icon" | "text"; // icon - маленькая иконка, text - с текстом "Удалить"
  className?: string;
}

export const DeleteButton: React.FC<DeleteButtonProps> = ({
  onClick,
  disabled = false,
  variant = "icon",
  className = "",
}) => {
  const iconSvg = (
<svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.3722 7.17188H7.37215V15.3385C7.37215 15.6607 7.63332 15.9219 7.95548 15.9219H13.7888C14.111 15.9219 14.3722 15.6607 14.3722 15.3385V7.17188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M6.20614 7.17188H15.5395" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M12.6215 5.42188H9.1215C8.79933 5.42188 8.53817 5.68304 8.53817 6.00521V7.17188H13.2048V6.00521C13.2048 5.68304 12.9437 5.42188 12.6215 5.42188Z" stroke="#FF4C00" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
  );

  if (variant === "text") {
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className={`flex items-center gap-[6px] bg-[#FFF0F0] w-full justify-center py-[8px] text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033] rounded-[6px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      >
        Удалить
        {iconSvg}
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`ml-[6px] flex items-center bg-[#FFF0F0] w-[38px] h-[38px] justify-center text-[12px] font-medium text-[#FF4B55] hover:text-[#FF3333] hover:bg-[#FF4C0033] rounded-[6px] transition-colors disabled:hidden disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent ${className}`}
    >
      {iconSvg}
    </button>
  );
};

/**
 * Шапка параметра с логикой раскрытия
 */
interface ParameterHeaderProps {
  parameterId: number;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
  selectedQuestionText?: string | null;
  selectedColor?: string;
  isLast: boolean;
}

export const ParameterHeader: React.FC<ParameterHeaderProps> = ({
  index,
  isExpanded,
  onToggle,
  selectedQuestionText,
  selectedColor,
}) => {
  return (
    <div
      className="h-[40px] flex items-center justify-between p-[10px] bg-[#F3F7FF] cursor-pointer hover:bg-[#EFF6FF] transition-colors"
      onClick={onToggle}
      style={{
        boxShadow: "0px -1px 4px 0px #0177FB33",
      }}
    >
      <div className="flex items-center gap-[4px]">
        <span className="text-[14px] font-semibold text-[#415170]">
          Параметр графика {index + 1}:{" "}
        </span>
        {selectedQuestionText && (
          <span className="text-[12px] font-regular text-[#67758F]">
            {selectedQuestionText}
          </span>
        )}
        {selectedColor && (
          <div
            className="w-[12px] h-[12px] rounded-full border border-[#FFFFFF]"
            style={{
              backgroundColor: selectedColor,
            }}
          />
        )}
      </div>
      <svg
        width="23"
        height="22"
        viewBox="0 0 23 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          transform: isExpanded ? "rotate(90deg)" : "rotate(270deg)",
          transition: "transform 0.2s ease-in-out",
        }}
      >
        <path
          d="M14.9043 5L8.9043 11L14.9043 17"
          stroke="#415170"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

/**
 * Шапка фильтра с логикой раскрытия
 */
interface FilterHeaderProps {
  filterId: number;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
  selectedQuestionText?: string | null;
  isLast: boolean;
}

export const FilterHeader: React.FC<FilterHeaderProps> = ({
  index,
  isExpanded,
  onToggle,
  selectedQuestionText,
  isLast,
}) => {
  return (
    <div
      className={`h-[30px] border border-[#D9E7FF] rounded-[8px] flex items-center justify-between p-[10px] cursor-pointer hover:bg-[#EFF6FF] transition-colors ${
        isExpanded
          ? "bg-transparent hover:bg-[#EFF6FF] rounded-b-[0px]"
          : "bg-[#F6F6F6] hover:bg-[#EFF6FF]"
      } ${
        !isExpanded && !isLast ? "border-b border-[#D9E7FF]" : ""
      }`}
      onClick={onToggle}
    >
      <div className="flex items-center gap-[4px]">
        <span className="text-[14px] font-medium text-[#415170] leading-[100%]">
          Фильтр {index + 1}
        </span>
        {selectedQuestionText && (
          <span className="text-[12px] font-regular text-[#67758F]">
            {selectedQuestionText}
          </span>
        )}
      </div>
      <div
        className={`w-[17px] h-[12px] rounded-[4px] flex items-center justify-center ${
          isExpanded ? "bg-[#D9E7FF]" : "bg-transparent"
        }`}
      >
        <svg
          width="23"
          height="22"
          viewBox="0 0 23 22"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{
            transform: isExpanded ? "rotate(90deg)" : "rotate(270deg)",
            transition: "transform 0.2s ease-in-out",
          }}
        >
          <path
            d="M14.9043 5L8.9043 11L14.9043 17"
            stroke="#0177FB"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};

/**
 * Кнопка выбора цвета (базовая версия, расширенная версия с color picker будет в отдельном компоненте)
 */
interface ColorPickerButtonProps {
  parameterId: number;
  selectedColor?: string;
  onClick: () => void;
  isOpen: boolean;
  className?: string;
}

export const ColorPickerButton: React.FC<ColorPickerButtonProps> = ({
  selectedColor,
  onClick,
  isOpen,
  className = "",
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`bg-[#EFF6FF] w-full px-[10px] py-[10px] border border-[#D9E7FF] rounded-[8px] focus:outline-none focus:border-[#0177FB] text-[12px] font-regular text-[#415170] cursor-pointer flex items-center justify-between ${className}`}
    >
      <div className="flex items-center gap-[8px]">
        {selectedColor ? (
          <div
            className="w-[16px] h-[16px] rounded-full border border-[#FFFFFF]"
            style={{
              backgroundColor: selectedColor,
            }}
          />
        ) : (
          <span className="text-[12px] font-medium text-[#7685A1]">Цвет</span>
        )}
      </div>
      <svg
        width="16"
        height="16"
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
      >
        <path
          d="M3 4.5L6 7.5L9 4.5"
          stroke="#0177FB"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
};

