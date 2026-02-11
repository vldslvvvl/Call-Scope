import React from "react";

interface AddColumnButtonProps {
  onClick?: () => void;
}

export const AddColumnButton: React.FC<AddColumnButtonProps> = ({
  onClick,
}) => (
  <div
    onClick={onClick}
    className="flex flex-col items-center justify-center h-[87px] w-[180px] border-2 border-dashed border-[#D9E7FF] bg-white hover:bg-[#F8FBFF] transition-colors cursor-pointer"
  >
    <div className="w-[24px] h-[24px] flex items-center justify-center mb-[8px]">
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M6 1V11M1 6H11"
          stroke="#0177FB"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
    <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#000000]">
      Добавить
    </span>
    <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#000000]">
      столбец
    </span>
  </div>
);
