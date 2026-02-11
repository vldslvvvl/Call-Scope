import React from "react";
import { useNavigate } from "react-router-dom";

interface EmptyColumnsStateProps {
  reportName: string;
  selectedReportId?: number;
}

export const EmptyColumnsState: React.FC<EmptyColumnsStateProps> = ({
  reportName,
  selectedReportId,
}) => {
  const navigate = useNavigate();

  const handleConfigureReport = () => {
    if (selectedReportId) {
      navigate(`/reports/${selectedReportId}?mode=edit`);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-white">
      <div className="text-center">
        <div className="mb-6"></div>
        <p className="font-['Montserrat'] font-semibold text-[16px] text-[#415170] mb-2">
          Для отчета "{reportName}" нет колонок
        </p>
        <p className="font-['Montserrat'] text-[14px] text-[#67758F] mb-6">
          Настройте отчет и добавьте колонки для анализа звонков
        </p>
        <button
          onClick={handleConfigureReport}
          className="bg-[#0177FB] hover:bg-[#0159C7] text-white font-['Montserrat'] font-medium text-[14px] px-[12px] py-[6px] rounded-[6px] transition-colors"
        >
          Настроить отчет
        </button>
      </div>
    </div>
  );
};
