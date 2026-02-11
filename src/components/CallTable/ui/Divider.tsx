import React from "react";

interface DividerProps {
  className?: string;
}

export const Divider: React.FC<DividerProps> = ({ className = "" }) => (
  <div className={`w-[1px] h-[20px] bg-[#E6E8EB] ${className}`}></div>
);
