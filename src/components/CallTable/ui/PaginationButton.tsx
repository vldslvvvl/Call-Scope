import React from "react";

interface PaginationButtonProps {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export const PaginationButton: React.FC<PaginationButtonProps> = ({
  children,
  active = false,
  disabled = false,
  onClick,
}) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        font-['Montserrat'] font-medium text-[14px] leading-[100%] px-[6px] h-[18px] flex items-center justify-center rounded-[4px] transition-colors
        ${
          active
            ? "bg-[#0177FB] text-white"
            : "bg-[#EFF6FF] text-[#415170] hover:bg-[#D9E7FF]"
        }
        ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
      `}
    >
      {children}
    </button>
  );
};
