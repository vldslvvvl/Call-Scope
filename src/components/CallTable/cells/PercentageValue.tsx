import React from "react";
import { EmptyValue } from "../ui/EmptyValue";
import { isEmptyValue } from "../utils/isEmptyValue";

interface PercentageValueProps {
  value: string;
  backgroundColor?: string;
  columnWidth?: number;
}

export const PercentageValue: React.FC<PercentageValueProps> = ({
  value,
  backgroundColor,
  columnWidth,
}) => {
  if (isEmptyValue(value)) {
    return (
      <div style={{ backgroundColor: "transparent" }}>
        <EmptyValue columnWidth={columnWidth} />
      </div>
    );
  }

  // Проверяем, является ли значение числом - только для чисел добавляем %
  const trimmedValue = value.trim();
  let displayValue = trimmedValue;
  
  // Если значение не содержит %, проверяем, является ли оно числом
  if (!trimmedValue.includes("%")) {
    const cleanValue = trimmedValue.replace(/%/g, "").trim();
    // Добавляем % только если это число (целое или с десятичной точкой)
    if (/^-?\d+(?:\.\d+)?$/.test(cleanValue)) {
      displayValue = `${cleanValue}%`;
    }
    // Если это не число (строка), не добавляем %
  }

  // Если значение не пустое, отображаем его
  return (
    <div
      className="w-full h-full rounded flex items-center justify-center"
      style={{ backgroundColor: backgroundColor || "#FFFFFF" }}
    >
      <span className="font-['Montserrat'] font-semibold text-[14px] text-[rgba(17,17,17,0.9)]">
        {displayValue}
      </span>
    </div>
  );
};
