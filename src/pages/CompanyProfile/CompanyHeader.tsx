import React from "react";
import { useCompany } from "./CompanyContext";
import { useLocation } from "react-router-dom";
import { getSectionIcon, getSectionLabel } from "./sectionsConfig";
import { useCompanyHeader } from "./CompanyHeaderContext";

/**
 * Компонент шапки профиля компании
 * Отображает название компании и опциональные кнопки
 */
const CompanyHeader: React.FC = () => {
  const { isLoading, error } = useCompany();
  const location = useLocation();
  const { headerButtons } = useCompanyHeader();

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
        <div className="flex items-center">
          <svg
            className="w-5 h-5 text-red-500 mr-2"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <p className="text-red-700 font-medium">{error}</p>
        </div>
      </div>
    );
  }

  const sectionLabel = getSectionLabel(location.pathname);
  const sectionIcon = getSectionIcon(location.pathname, "#415170", 22);

  return (
    <div className="bg-white rounded-[10px] px-[10px] flex items-center justify-between mb-[10px] h-[44px]">
      <div className="flex items-center gap-[10px]">
        {isLoading ? (
          <div className="animate-pulse">
            <div className="h-4 w-48 bg-gray-200 rounded"></div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-center w-[22px] h-[22px]">
              {sectionIcon}
            </div>
            <span className="font-['Montserrat'] font-medium text-[16px] leading-[100%] text-[#415170]">
              {sectionLabel}
            </span>
          </>
        )}
      </div>
      {headerButtons && (
        <div className="flex items-center">
          {headerButtons}
        </div>
      )}
    </div>
  );
};

export default CompanyHeader;