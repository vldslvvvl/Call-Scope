import React from "react";
import { isEmptyValue } from "../utils/isEmptyValue";

interface DateTimeCellProps {
  /** Date value in format "DD.MM.YYYY HH:MM:SS" or similar */
  value: string | undefined;
}

/**
 * Component for rendering date and time values
 * Date is displayed in #415170 color, time (without seconds) in #7685A1 color
 *
 * Input format: "01.12.2002 9:41:30"
 * Output: Date on first line, time (HH:MM) on second line
 */
export const DateTimeCell: React.FC<DateTimeCellProps> = ({ value }) => {
  if (!value || isEmptyValue(value)) {
    return null;
  }

  const dateValue = value.trim();
  // Split by space
  const parts = dateValue.split(" ");
  let datePart = "";
  let timePart = "";

  if (parts.length >= 1) {
    datePart = parts[0]; // "01.12.2002"
  }

  if (parts.length >= 2) {
    // Remove seconds from time "10:16:04" -> "10:16"
    const timeWithSeconds = parts[1];
    const timeParts = timeWithSeconds.split(":");
    if (timeParts.length >= 2) {
      timePart = `${timeParts[0]}:${timeParts[1]}`; // "10:16"
    } else {
      timePart = timeWithSeconds;
    }
  }

  return (
    <div className="flex flex-col gap-[4px] justify-center min-w-0 w-full">
      {datePart && (
        <span className="font-['Montserrat'] font-medium text-[14px] leading-[100%] text-[#415170] truncate">
          {datePart}
        </span>
      )}
      {timePart && (
        <span className="font-['Montserrat'] font-medium text-[14px] leading-[100%] text-[#7685A1] truncate">
          {timePart}
        </span>
      )}
    </div>
  );
};
