import React from "react";
import MultiReportSelector from "../MultiReportSelector";

const PlusIcon = ({ className = "w-[18px] h-[18px]", ...props }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    {...props}
  >
    <path
      d="M9 3.75V14.25M3.75 9H14.25"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface ChartHeaderProps {
  reportName: string;
  onAddChart: () => void;
  showAddButton?: boolean;
  // Пропсы для дропдауна отчетов
  userReports?: any[];
  isLoadingReports?: boolean;
  reportsError?: string | null;
  selectedReportIds?: number[];
  onReportSelect?: (reportIds: number[]) => void;
  onSelectAllReports?: () => void;
  isAllReportsSelected?: boolean;
}

const ChartHeader: React.FC<ChartHeaderProps> = ({
  reportName,
  onAddChart,
  showAddButton = true,
  userReports = [],
  isLoadingReports = false,
  reportsError = null,
  selectedReportIds = [],
  onReportSelect,
  onSelectAllReports,
  isAllReportsSelected = false,
}) => {
  return (
    <div className="flex items-center justify-between mb-[10px] p-[4px] bg-[#FFFFFF] rounded-[10px]">
      {/* Левая часть с выбором отчетов */}
      <div className="flex items-center">
        {onReportSelect ? (
          <MultiReportSelector
            selectedReportIds={selectedReportIds}
            onReportSelect={onReportSelect}
            onSelectAllReports={onSelectAllReports}
            isAllReportsSelected={isAllReportsSelected}
            userReports={userReports}
            isLoadingReports={isLoadingReports}
            reportsError={reportsError}
          />
        ) : (
          <div className="px-[14px] flex items-center h-[38px] text-[#415170] rounded-[10px]">
            <span className="font-['Montserrat'] font-semibold text-[14px] leading-[100%]">
              {reportName}
            </span>
          </div>
        )}
      </div>

      {/* Правая часть с кнопкой "Добавить график" */}
      {showAddButton && (
        <button
          onClick={onAddChart}
          className="flex items-center gap-[4px] px-[14px] h-[38px] bg-[#0177FB] text-white rounded-[10px] hover:bg-[#0164D1] transition-colors font-['Montserrat'] font-medium text-[12px]"
        >
          <PlusIcon className="w-[18px] h-[18px]" />
          Добавить график
        </button>
      )}
    </div>
  );
};

export default ChartHeader;
