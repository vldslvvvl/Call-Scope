import React from "react";

interface EmptyValueProps {
  columnWidth?: number;
}

export const EmptyValue: React.FC<EmptyValueProps> = ({ columnWidth }) => {
  const width = columnWidth ? `${Math.max(columnWidth * 0.33, 20)}px` : "33%";
  
  return (
    <div className="flex items-center justify-center" style={{ width: "100%", height: "100%" }}>
      <div style={{ width: width, minWidth: "20px", height: "3px", backgroundColor: "#B3C4E4" }} />
    </div>
  );
};
