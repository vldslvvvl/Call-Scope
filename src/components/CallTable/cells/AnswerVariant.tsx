import React from "react";
import { getContrastTextColor } from "../utils/colorUtils";
import { EmptyValue } from "../ui/EmptyValue";
import { isEmptyValue } from "../utils/isEmptyValue";
import { logger } from "../../../utils/logger";

interface AnswerVariantProps {
  value: string;
  variantColors?: string | null;
  columnWidth?: number;
}

export const AnswerVariant: React.FC<AnswerVariantProps> = ({
  value,
  variantColors,
  columnWidth,
}) => {
  if (isEmptyValue(value)) {
    return (
      <div style={{ backgroundColor: "transparent" }}>
        <EmptyValue columnWidth={columnWidth} />
      </div>
    );
  }

  let backgroundColor = "#F6F6F6";
  let textColor = "#415170";

  // Парсим цвета вариантов если они есть
  if (variantColors) {
    try {
      const colors = JSON.parse(variantColors.replace(/'/g, '"'));
      if (colors[value]) {
        backgroundColor = colors[value];
        // Динамически определяем цвет текста на основе яркости фона
        textColor = getContrastTextColor(backgroundColor);
      }
    } catch (error) {
      logger.error("Ошибка парсинга цветов вариантов:", error);
    }
  }

  return (
    <div
      className="w-full h-full rounded font-medium flex items-center justify-center px-2"
      style={{
        backgroundColor: backgroundColor,
      }}
    >
      <span
        className="font-['Montserrat'] font-semibold text-[14px] text-center"
        style={{
          color: textColor,
        }}
      >
        {value}
      </span>
    </div>
  );
};
