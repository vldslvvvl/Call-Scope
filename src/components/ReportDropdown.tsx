import React, { useRef, useEffect } from "react";

// Импорт логотипов интеграций
import bitrixLogo from "../assets/integrations/logos/bitrix.svg";
import amoLogo from "../assets/integrations/logos/amocrm.svg";
import beelineLogo from "../assets/integrations/logos/beeline.svg";
import sipuniLogo from "../assets/integrations/logos/sipuni.svg";
import mangoLogo from "../assets/integrations/logos/mango.svg";
import zoomLogo from "../assets/integrations/logos/zoom.svg";
import telegramLogo from "../assets/integrations/logos/telegram.svg";
import apiLogo from "../assets/integrations/logos/api.svg";

// Интерфейс для отчета
export interface ReportItem {
  id: number;
  name: string;
  description?: string;
  created?: string;
  type?: string;
  integration?: {
    id: number;
    service_name: "bitrix24" | "amocrm" | "beeline" | "sipuni" | "mango" | "zoom" | "onlinepbx" | "telegram" | "custom";
  };
}

// Интерфейс для пропсов компонента
interface ReportDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  selectedReportId?: number;
  onReportSelect: (reportId: number | null, reportName?: string) => void;
  userReports?: ReportItem[];
  isLoadingReports?: boolean;
  reportsError?: string | null;
  className?: string;
}

const ReportDropdown: React.FC<ReportDropdownProps> = ({
  isOpen,
  onClose,
  selectedReportId,
  onReportSelect,
  userReports = [],
  isLoadingReports = false,
  reportsError = null,
  className = "",
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Получаем логотипы отчетов
  const reportLogos: Record<string, string> = {
    bitrix24: bitrixLogo,
    amocrm: amoLogo,
    beeline: beelineLogo,
    sipuni: sipuniLogo,
    mango: mangoLogo,
    zoom: zoomLogo,
    telegram: telegramLogo,
    custom: apiLogo,
  };

  // Закрываем дропдаун при клике вне его (как в других дропдаунах)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={dropdownRef}
      className={`absolute top-full left-0 mt-1 bg-white rounded-[8px] shadow-lg border border-[#EBEDF1] z-50 min-w-[300px] max-w-[400px] overflow-hidden ${className}`}
    >
      {/* Заголовок дропдауна */}
      <div className="px-[16px] py-[12px] border-b border-[#EBEDF1] bg-[#F8FBFF]">
        <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170]">
          Выберите отчет
        </h3>
      </div>

      {/* Список отчетов */}
      <div className="max-h-[300px] overflow-y-auto">
        {isLoadingReports ? (
          <div className="px-[16px] py-[12px] text-center">
            <div className="flex items-center justify-center mb-[8px]">
              <svg
                className="animate-spin h-4 w-4 text-[#0177FB] mr-[8px]"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span className="font-['Montserrat'] text-[12px] text-[#BCBCBC]">
                Загрузка отчетов...
              </span>
            </div>
          </div>
        ) : reportsError ? (
          <div className="px-[16px] py-[12px] text-center">
            <p className="font-['Montserrat'] text-[12px] text-[#FF4B55] mb-[8px]">
              {reportsError}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-[#0177FB] hover:bg-[#0159C7] text-white font-['Montserrat'] font-medium text-[12px] px-[12px] py-[6px] rounded-[6px] transition-colors"
            >
              Попробовать снова
            </button>
          </div>
        ) : userReports.length === 0 ? (
          <div className="px-[16px] py-[12px] text-center">
            <p className="font-['Montserrat'] text-[12px] text-[#BCBCBC] mb-[8px]">
              Отчеты не найдены
            </p>
            <p className="font-['Montserrat'] text-[11px] text-[#BCBCBC] mb-[12px]">
              Перейдите на страницу отчетов для создания нового
            </p>
            <button
              onClick={() => {
                onClose();
                window.location.href = "/reports";
              }}
              className="bg-[#0177FB] hover:bg-[#0159C7] text-white font-['Montserrat'] font-medium text-[12px] px-[12px] py-[6px] rounded-[6px] transition-colors"
            >
              Перейти к отчетам
            </button>
          </div>
        ) : (
          <>
            {/* Опция "Все отчеты" */}
            <div
              onClick={() => onReportSelect(null, "Все отчеты")}
              className={`p-[12px] cursor-pointer transition-colors hover:bg-[#F8FBFF] ${
                selectedReportId === undefined ? "bg-[#EFF6FF]" : ""
              }`}
            >
              <div className="flex items-center gap-[12px]">
                {/* Иконка для всех отчетов */}
                <div className="w-[32px] h-[20px] bg-[#F6F6F6] rounded-[4px] flex items-center justify-center flex-shrink-0">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M3 7V5C3 3.89543 3.89543 3 5 3H19C20.1046 3 21 3.89543 21 5V7M3 7V19C3 20.1046 3.89543 21 5 21H19C20.1046 21 21 20.1046 21 19V7M3 7H21M8 11H16M8 15H16"
                      stroke="#67758F"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {/* Информация */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-[8px] mb-[2px]">
                    <span className="font-['Montserrat'] text-[12px] text-[#67758F]">
                      Все отчеты
                    </span>
                    {selectedReportId === undefined && (
                      <div className="w-[16px] h-[16px] flex items-center justify-center">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 16 16"
                          fill="none"
                        >
                          <path
                            d="M13 4L6 11L3 8"
                            stroke="#0177FB"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                  <p className="font-['Montserrat'] text-[12px] text-[#415170] truncate">
                    Показать графики всех отчетов компании
                  </p>
                </div>
              </div>
            </div>

            {/* Разделитель */}
            <div className="h-[1px] bg-[#EBEDF1] mx-[12px] my-[4px]" />

            {/* Список конкретных отчетов */}
            {userReports.map((report) => (
              <div
              key={report.id}
              onClick={() => onReportSelect(report.id, report.name)}
              className={`p-[12px] cursor-pointer transition-colors hover:bg-[#F8FBFF] ${
                selectedReportId === report.id ? "bg-[#EFF6FF]" : ""
              }`}
            >
              <div className="flex items-center gap-[12px]">
                {/* Лого отчета */}
                <div className="w-[32px] h-[20px] bg-[#F6F6F6] rounded-[4px] flex items-center justify-center flex-shrink-0">
                  <img
                    src={reportLogos[report.type || "custom"]}
                    alt={report.type || "report"}
                    className="h-[16px] max-w-[24px] object-contain"
                  />
                </div>

                {/* Информация об отчете */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-[8px] mb-[2px]">
                    <span className="font-['Montserrat'] text-[12px] text-[#67758F]">
                      ID: {report.id}
                    </span>
                    {selectedReportId === report.id && (
                      <div className="w-[16px] h-[16px] flex items-center justify-center">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 16 16"
                          fill="none"
                        >
                          <path
                            d="M13 4L6 11L3 8"
                            stroke="#0177FB"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                  <h4 className="font-['Montserrat'] font-medium text-[14px] text-[#415170] truncate">
                    {report.name}
                  </h4>
                </div>
              </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default ReportDropdown;
