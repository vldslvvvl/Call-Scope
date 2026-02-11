import React from 'react';
import plusPrimeIcon from '../../assets/icons/plus-prime.svg';

interface DashboardsHeaderProps {
  onCreateDashboard: () => void;
}

export const DashboardsHeader: React.FC<DashboardsHeaderProps> = ({
  onCreateDashboard,
}) => {
  return (
    <div className="bg-white rounded-[10px] px-[16px] flex items-center justify-between mb-[10px] h-[44px]">
      <div className="flex items-center gap-[20px]">
        <span className="font-['Montserrat'] font-semibold text-[16px] leading-[100%] text-[#415170]">
          Дашборды
        </span>
      </div>
      <button
        onClick={onCreateDashboard}
        className="bg-[#0177FB] text-white h-[34px] px-[14px] rounded-[8px] text-[12px] flex items-center gap-[8px] font-['Montserrat'] font-semibold transition-colors hover:bg-[#0159C7]"
      >
        <img src={plusPrimeIcon} alt="" className="w-[20px] h-[20px] brightness-0 invert" />
        Создать дашборд
      </button>
    </div>
  );
};
