import React from "react";

interface DurationCellProps {
  /** Duration value in seconds */
  value: string | number | undefined;
}

/**
 * Formats seconds into "X м. Y с." format
 */
const formatDuration = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) {
    return `${remainingSeconds} с.`;
  }

  if (remainingSeconds === 0) {
    return `${minutes} м.`;
  }

  return `${minutes} м. ${remainingSeconds} с.`;
};

/**
 * Component for rendering duration values in "X м. Y с." format
 * Numbers are displayed in #31415F color, units in #7685A1 color
 */
export const DurationCell: React.FC<DurationCellProps> = ({ value }) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const seconds = typeof value === "number" ? value : parseFloat(String(value));

  if (isNaN(seconds)) {
    return null;
  }

  const formattedDuration = formatDuration(seconds);

  // Parse formatted string into parts: numbers and units
  // Format: "X м. Y с." or "X м." or "Y с."
  const parts: React.ReactNode[] = [];
  const regex = /(\d+) ([мс]\.)/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(formattedDuration)) !== null) {
    // Add text before match (including spaces)
    if (match.index > lastIndex) {
      const beforeText = formattedDuration.substring(lastIndex, match.index);
      parts.push(beforeText);
    }

    // Add number with #31415F color
    parts.push(
      <span key={`num-${match.index}`} style={{ color: "#31415F" }}>
        {match[1]}
      </span>
    );

    // Add space and unit with #7685A1 color
    parts.push(
      <span key={`unit-${match.index}`} style={{ color: "#7685A1" }}>
        {" "}{match[2]}
      </span>
    );

    lastIndex = regex.lastIndex;
  }

  // Add remaining text (if any)
  if (lastIndex < formattedDuration.length) {
    const remainingText = formattedDuration.substring(lastIndex);
    parts.push(remainingText);
  }

  return (
    <div className="w-full h-full flex items-center justify-center">
      <span className="font-['Montserrat'] font-medium text-[14px] leading-[120%]">
        {parts.length > 0 ? parts : formattedDuration}
      </span>
    </div>
  );
};
