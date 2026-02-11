import React from "react";
import { EmptyValue } from "../ui/EmptyValue";
import { isEmptyValue } from "../utils/isEmptyValue";

interface NumberValueProps {
  value: string;
  backgroundColor?: string;
  columnWidth?: number;
}

export const NumberValue: React.FC<NumberValueProps> = ({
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

  return (
    <div
      className="w-full h-full rounded font-medium text-[rgba(17,17,17,0.9)] flex items-center justify-center px-2"
      style={{ backgroundColor: backgroundColor || "#FFFFFF" }}
    >
      <span
        className={`font-['Montserrat'] font-semibold text-[14px] text-[#415170] text-center`}
      >
        {value}
      </span>
    </div>
  );
};
