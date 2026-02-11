import React, { useRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";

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
interface ReportSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  selectedReportId?: number;
  onReportSelect: (reportId: number, reportName?: string) => void;
  companyId?: string; // Новый пропс для передачи company_id
  className?: string;
  onError?: (error: string) => void; // Новый пропс для передачи ошибок
  onEmptyResults?: () => void; // Новый пропс для уведомления о пустых результатах
  userReports?: ReportItem[]; // Передаем отчеты извне
  isLoadingReports?: boolean; // Состояние загрузки
  reportsError?: string | null; // Ошибка загрузки
  buttonRef?: React.RefObject<HTMLDivElement>; // Реф кнопки для позиционирования
}

const ReportSelector: React.FC<ReportSelectorProps> = ({
  isOpen,
  onClose,
  selectedReportId,
  onReportSelect,
  className = "",
  userReports = [],
  isLoadingReports = false,
  reportsError = null,
  buttonRef,
}) => {
  const popoverRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [position, setPosition] = useState({ top: 70, left: 300 });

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


  // Вычисляем позицию попапа на основе позиции кнопки
  useEffect(() => {
    if (isOpen && buttonRef?.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPosition({
        top: rect.bottom + 4, // 4px отступ под кнопкой
        left: rect.left,
      });
    }
  }, [isOpen, buttonRef]);

  // Закрываем popover при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node) &&
        buttonRef?.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose, buttonRef]);

  // Закрываем popover при нажатии Escape
  useEffect(() => {
    const handleEscapePress = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscapePress);
    }

    return () => {
      document.removeEventListener("keydown", handleEscapePress);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={popoverRef}
      className={`fixed bg-white rounded-[8px] shadow-lg border border-[#EBEDF1] z-50 min-w-[300px] max-w-[400px] overflow-hidden ${className}`}
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
        zIndex: 50,
      }}
    >
      {/* Заголовок popover */}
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
                navigate("/reports");
              }}
              className="bg-[#0177FB] hover:bg-[#0159C7] text-white font-['Montserrat'] font-medium text-[12px] px-[12px] py-[6px] rounded-[6px] transition-colors"
            >
              Перейти к отчетам
            </button>
          </div>
        ) : (
          userReports.map((report) => (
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
          ))
        )}
      </div>
    </div>,
    document.body
  );
};

export default ReportSelector;
