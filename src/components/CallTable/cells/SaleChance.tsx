import React from "react";

interface SaleChanceProps {
  value: number;
}

export const SaleChance: React.FC<SaleChanceProps> = ({ value }) => {
  const getColor = (rating: number) => {
    if (rating >= 80) return "text-[#10B981]";
    if (rating >= 60) return "text-[#F59E0B]";
    if (rating >= 40) return "text-[#F97316]";
    return "text-[#EF4444]";
  };

  return (
    <div className="flex items-center gap-[4px]">
      <div
        className={`font-['Montserrat'] font-semibold text-[12px] ${getColor(
          value
        )}`}
      >
        {value}%
      </div>
    </div>
  );
};
