import React from "react";

interface WarningBannerProps {
  /**
   * Показывать ли предупреждение
   */
  show: boolean;
  /**
   * Текст предупреждения
   */
  message: string;
  /**
   * Тип предупреждения: warn (обычное) или criticalWarn (критическое)
   * По умолчанию 'warn'
   */
  variant?: "warn" | "criticalWarn";
  /**
   * Цвет фона плашки (по умолчанию зависит от variant)
   */
  backgroundColor?: string;
  /**
   * Показывать ли иконку предупреждения (по умолчанию true)
   */
  showIcon?: boolean;
}

/**
 * Универсальный компонент плашки предупреждения.
 * Показывает плашку с иконкой предупреждения и настраиваемым текстом.
 * Можно использовать для любых предупреждений в приложении.
 * Поддерживает два режима: warn (обычное) и criticalWarn (критическое).
 */
const WarningBanner: React.FC<WarningBannerProps> = ({
  show,
  message,
  variant = "warn",
  backgroundColor,
  showIcon = true,
}) => {
  if (!show) {
    return null;
  }

  // Определяем цвета в зависимости от варианта
  const isCritical = variant === "criticalWarn";
  const defaultBackgroundColor = isCritical ? "#FF4C0030" : "#FFBB3830";
  const borderColor = isCritical ? "#FF4C00" : "#FFBB38";
  const finalBackgroundColor = backgroundColor || defaultBackgroundColor;

  return (
    <div
      className="mt-[4px] flex items-center gap-[4px] px-[6px] py-[8px] rounded-[6px] border"
      style={{ 
        backgroundColor: finalBackgroundColor,
        borderColor: borderColor
      }}
    >
      {showIcon && (
        <svg width="16" height="16" viewBox="0 0 20 21" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M17.9386 15.6725L10.7218 3.17253C10.401 2.61697 9.59913 2.61697 9.27838 3.17253L2.0615 15.6725C1.74075 16.2281 2.14168 16.9225 2.78318 16.9225H17.2169C17.8584 16.9225 18.2594 16.2281 17.9386 15.6725Z" stroke="#415170" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M9.9585 13.5892H10.0418V13.6726H9.9585V13.5892Z" stroke="#415170" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M10 7.75586V11.0892" stroke="#415170" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        
      )}
      <span className="text-[11px] font-['Montserrat'] text-[#415170] leading-[120%]">
        {message}
      </span>
    </div>
  );
};

export default WarningBanner;

