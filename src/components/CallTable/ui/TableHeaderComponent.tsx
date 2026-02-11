import React, { useRef } from "react";
import { ArrowIcon, SearchIcon, FilterIcon } from "./Icons";
import { Divider } from "./Divider";
import expandedActiveIcon from "../../../assets/icons/Outline/expanded_active.svg";

interface TableHeaderComponentProps {
  reportName: string;
  onReportNameClick?: () => void;
  onFilterClick?: () => void;
  renderReportSelectPopover?: (buttonRef: React.RefObject<HTMLDivElement>) => React.ReactNode;
  onExpandAllRows?: () => void;
  isAllRowsExpanded?: boolean;
  onBackClick?: () => void;
  onEditModeToggle?: () => void;
  showEditButton?: boolean;
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  isReportSelectOpen?: boolean;
}

export const TableHeaderComponent: React.FC<TableHeaderComponentProps> = ({
  reportName,
  onReportNameClick,
  onFilterClick,
  renderReportSelectPopover,
  onExpandAllRows,
  isAllRowsExpanded,
  onBackClick,
  onEditModeToggle,
  showEditButton = false,
  searchQuery = "",
  onSearchQueryChange,
  isReportSelectOpen = false,
}) => {
  const reportButtonRef = useRef<HTMLDivElement>(null);

  return (
  <div className="flex items-center mb-[20px] pr-[10px]">
    <div className="flex-grow">
      {/* Все элементы в одной строке */}
      <div className="flex items-center w-full h-[46px]">
        {/* Левая часть с заголовком */}
        <div className="flex items-center bg-[#FFFFFF] h-[46px] rounded-[10px] overflow-hidden flex-shrink-0">
          <div
            className="w-[46px] h-[46px] min-w-[46px] flex items-center justify-center hover:bg-[#D9E7FF] transition-colors cursor-pointer group"
            onClick={onBackClick}
          >
            <ArrowIcon className="w-[18px] h-[18px] text-[#415170] group-hover:text-[#2B5CE6] transition-colors" />
          </div>

          <Divider />
          <div
            ref={reportButtonRef}
            className="px-[10px] flex items-center h-full text-[#415170] hover:bg-[#D9E7FF] hover:text-[#0177FB] transition-colors cursor-pointer whitespace-nowrap relative"
            onClick={onReportNameClick}
          >
            <span
              className={`font-['Montserrat'] font-semibold text-[13px] leading-[100%] mr-2 whitespace-nowrap`}
            >
              {reportName}
            </span>
            <div className="w-[18px] h-[18px] flex items-center justify-center flex-shrink-0">
              <ArrowIcon 
                className={`w-[18px] h-[18px] text-[#415170] transition-transform duration-200 ${
                  isReportSelectOpen ? 'rotate-90' : 'rotate-[270deg]'
                }`} 
              />
            </div>

            {/* Pop-over выбора отчета */}
            {renderReportSelectPopover && renderReportSelectPopover(reportButtonRef)}
          </div>
        </div>

        {/* Поисковая строка */}
        <div className="flex-1 flex items-center bg-[#FFFFFF] h-[46px] rounded-[10px] overflow-hidden ml-[4px] pl-[4px] pr-[8px]">
          <div className="flex-grow flex items-center h-[38px] bg-[#F6F6F6] rounded-md px-[10px]">
            <SearchIcon className="w-[18px] h-[18px] mr-2 text-[#0177FB]" />
            <input
              type="text"
              placeholder="Поиск..."
              value={searchQuery}
              onChange={(e) => onSearchQueryChange?.(e.target.value)}
              className="bg-transparent border-none outline-none w-full text-[13px] font-medium text-[#415170]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange?.('')}
                className="ml-1 w-[24px] h-[24px] flex items-center justify-center text-[#9CA3AF] hover:text-[#415170] hover:bg-[#E5E7EB] rounded-[6px] transition-all cursor-pointer bg-transparent border-none"
                aria-label="Очистить поиск"
              >
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>
          <Divider className="mx-[10px]" />
          {/* Иконки после поиска */}
          <div className="flex items-center gap-[6px]">
            <div
              onClick={onFilterClick}
              className="px-[6px] h-[34px] flex items-center justify-center bg-[#F6F6F6] rounded-[8px] hover:bg-[#D9E7FF] transition-colors cursor-pointer group"
            >
              <FilterIcon className="w-[16px] h-[16px] text-[#415170] group-hover:text-[#0177FB] transition-colors" />
              <p className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170] whitespace-nowrap ml-[4px]">
                Виды
              </p>
            </div>
            {/* <div className="w-[34px] h-[34px] flex items-center justify-center bg-[#F6F6F6] rounded-[8px] hover:bg-[#D9E7FF] transition-colors cursor-pointer group">
              <MessageIcon className="w-[18px] h-[18px] text-[#FFBB38] group-hover:text-[#E6A532] transition-colors" />
            </div> */}
          </div>
        </div>
      </div>
    </div>
    {/* Вторая секция иконок */}
    <div className="px-[8px] h-[46px] gap-[6px] ml-[4px] bg-[#FFFFFF] rounded-[8px] flex items-center justify-center">
      <div
        className={`w-[34px] h-[34px] rounded-[8px] flex items-center justify-center transition-colors cursor-pointer group ${
          isAllRowsExpanded ? "bg-[#0177FB]" : "bg-[#EFF6FF] hover:bg-[#D9E7FF]"
        }`}
        onClick={onExpandAllRows}
      >
        {isAllRowsExpanded ? (
          <img 
            src={expandedActiveIcon} 
            alt="Expanded" 
            className="w-[20px] h-[20px]"
          />
        ) : (
          <svg
            width="23"
            height="22"
            viewBox="0 0 23 22"
            fill="none"
            className="w-[20px] h-[20px] text-[#415170] group-hover:text-[#0177FB] transition-colors"
          >
            <path
              d="M13.5647 15.3752L16.3047 15.2868M16.3047 15.2868L16.3931 12.5468M16.3047 15.2868C16.3047 15.2868 14.2773 13.2594 13.1697 12.1518"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M10.0581 6.32766L7.31809 6.41604M7.31809 6.41604L7.2297 9.15608M7.31809 6.41604C7.31809 6.41604 9.34549 8.44345 10.4531 9.55107"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M7.23 12.5471L7.31839 15.2871M7.31839 15.2871L10.0584 15.3755M7.31839 15.2871C7.31839 15.2871 9.3458 13.2597 10.4534 12.1521"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      {showEditButton && onEditModeToggle && (
        <button
          onClick={onEditModeToggle}
          className="flex bg-[#0177FB] rounded-[8px] items-center justify-center px-[11px] py-[10px] text-[12px] leading-[100%] text-[#FFFFFF] hover:bg-[#0159C7] transition-colors cursor-pointer font-['Montserrat'] font-medium"
        >
          <span>Редактировать отчет</span>
        </button>
      )}
    </div>
  </div>
  );
};
