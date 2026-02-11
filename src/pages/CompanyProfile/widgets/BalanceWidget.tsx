import React from "react";
import { useCompany } from "../CompanyContext";

/**
 * Виджет баланса минут
 * Отображает текущий баланс и кнопку пополнения
 */
const BalanceWidget: React.FC = () => {
  const { company, isLoading: isCompanyLoading } = useCompany();

  if (isCompanyLoading) {
    return (
      <div className="bg-white rounded-[10px] p-[10px] w-full h-full">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-16 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="bg-white rounded-[10px] p-[10px] w-full h-full">
        <p className="text-[#7685A1] text-[14px]">
          Информация о балансе недоступна
        </p>
      </div>
    );
  }

  const currentBalanceMinutes = Math.floor(
    (company.seconds_balance || 0) / 60
  );

  return (
    <div className="bg-white rounded-[10px] p-[10px] w-full h-full flex flex-col">
      {/* Заголовок */}
      <div className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170] mb-[10px]">
        Баланс минут
      </div>
      <div className="w-full h-[1px] bg-[#EBEDF1]"></div>

      {/* Основное количество минут - выровнено по центру */}
      <div className="flex-1 flex items-center justify-center">
        <div className="font-['Montserrat'] font-bold text-[36px] text-[#415170] leading-none">
          {currentBalanceMinutes.toLocaleString("ru-RU")}
          <span className="font-['Montserrat'] font-normal text-[16px] text-[#7F8899] ml-[6px]">
            мин
          </span>
        </div>
      </div>

      {/* Кнопка пополнить */}
      <button className="w-full bg-[#0177FB] hover:bg-[#0166DA] transition-colors text-white font-['Montserrat'] font-medium text-[13px] py-[10px] rounded-[6px]">
        Пополнить
      </button>
    </div>
  );
};

export default BalanceWidget;
