import React, { useState, useRef, useEffect } from "react";

// Импорт логотипов интеграций (пока не используются, но могут понадобиться в будущем)
// import bitrixLogo from "../assets/integrations/logos/bitrix.svg";
// import amoLogo from "../assets/integrations/logos/amocrm.svg";
// import beelineLogo from "../assets/integrations/logos/beeline.svg";
// import sipuniLogo from "../assets/integrations/logos/sipuni.svg";
// import mangoLogo from "../assets/integrations/logos/mango.svg";
// import zoomLogo from "../assets/integrations/logos/zoom.svg";
// import telegramLogo from "../assets/integrations/logos/telegram.svg";
// import apiLogo from "../assets/integrations/logos/api.svg";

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
interface MultiReportSelectorProps {
  selectedReportIds: number[];
  onReportSelect: (reportIds: number[]) => void;
  onSelectAllReports?: () => void; // Новый обработчик для "Все отчеты"
  isAllReportsSelected?: boolean; // Флаг для активного состояния "Все отчеты"
  userReports?: ReportItem[];
  isLoadingReports?: boolean;
  reportsError?: string | null;
  className?: string;
}

const MultiReportSelector: React.FC<MultiReportSelectorProps> = ({
  selectedReportIds,
  onReportSelect,
  onSelectAllReports,
  isAllReportsSelected = false,
  userReports = [],
  isLoadingReports = false,
  reportsError = null,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Получаем логотипы отчетов (пока не используются, но могут понадобиться в будущем)
  // const reportLogos: Record<string, string> = {
  //   bitrix24: bitrixLogo,
  //   amocrm: amoLogo,
  //   beeline: beelineLogo,
  //   sipuni: sipuniLogo,
  //   mango: mangoLogo,
  //   zoom: zoomLogo,
  //   telegram: telegramLogo,
  //   custom: apiLogo,
  // };

  // Закрываем дропдаун при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Обработчик изменения выбора отчета
  const handleReportToggle = (reportId: number) => {
    const isSelected = selectedReportIds.includes(reportId);
    let newSelectedIds: number[];

    if (isSelected) {
      // Убираем отчет из выбранных
      newSelectedIds = selectedReportIds.filter(id => id !== reportId);
    } else {
      // Добавляем отчет к выбранным
      newSelectedIds = [...selectedReportIds, reportId];
    }

    onReportSelect(newSelectedIds);
  };

  // Обработчик выбора всех отчетов (пока не используется)
  // const handleSelectAll = () => {
  //   const allReportIds = userReports.map(report => report.id);
  //   onReportSelect(allReportIds);
  // };

  // Обработчик очистки выбора (пока не используется)
  // const handleClearAll = () => {
  //   onReportSelect([]);
  // };

  // Обработчик выбора "Все отчеты" (company_id запрос)
  const handleSelectAllReports = () => {
    onSelectAllReports?.(); // Вызываем специальный обработчик для "Все отчеты"
  };

  // Формируем текст для отображения выбранных отчетов
  const getDisplayText = () => {
    if (selectedReportIds.length === 0) {
      return "Выберите отчеты";
    } else if (selectedReportIds.length === userReports.length) {
      return `Все отчеты (${selectedReportIds.length})`;
    } else if (selectedReportIds.length === 1) {
      const report = userReports.find(r => r.id === selectedReportIds[0]);
      return report ? report.name : `Отчет #${selectedReportIds[0]}`;
    } else {
      return `Выбрано отчетов: ${selectedReportIds.length}`;
    }
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Кнопка выбора отчетов */}
      <div 
        className="px-[14px] flex items-center h-[38px] text-[#415170] rounded-[10px] hover:bg-[#D9E7FF] hover:text-[#0177FB] transition-colors cursor-pointer"
        onClick={handleToggle}
      >
        <span className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] mr-2">
          {getDisplayText()}
        </span>
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[18px] h-[18px] text-[#415170] transition-transform duration-200"
          style={{
            transform: isOpen ? 'rotate(-90deg)' : 'rotate(90deg)'
          }}
        >
          <path
            d="M6.75 4.5L11.25 9L6.75 13.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      
      {/* Дропдаун выбора отчетов */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 bg-white rounded-[8px] shadow-lg border border-[#EBEDF1] z-50 min-w-[200px] max-w-[270px] overflow-hidden">
          {/* Список отчетов */}
          <div className="max-h-[300px] overflow-y-auto py-[10px]">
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
                    setIsOpen(false);
                    window.location.href = "/reports";
                  }}
                  className="bg-[#0177FB] hover:bg-[#0159C7] text-white font-['Montserrat'] font-medium text-[12px] px-[12px] py-[6px] rounded-[6px] transition-colors"
                >
                  Перейти к отчетам
                </button>
              </div>
            ) : (
              <>
                {/* Опция "Все отчеты" - первый элемент с активным состоянием */}
                <div
                  onClick={handleSelectAllReports}
                  className=" px-[6px] cursor-pointer hover:bg-[#F8FBFF] transition-colors"
                >
                  <div className="flex items-center gap-[12px]">
                    {/* Кастомный чекбокс */}
                    <div className="w-[16px] h-[16px] flex items-center justify-center flex-shrink-0">
                      <div className={`w-[14px] h-[14px] border rounded-[3px] flex items-center justify-center bg-white ${
                        isAllReportsSelected 
                          ? 'border-[#0177FB]' 
                          : 'border-[#D1D5DB]'
                      }`}>
                        {isAllReportsSelected && (
                          <svg
                            width="10"
                            height="10"
                            viewBox="0 0 10 10"
                            fill="none"
                          >
                            <path
                              d="M8 2.5L3.5 7L2 5.5"
                              stroke="#0177FB"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>
                    </div>

                    {/* Объединенный элемент: текст + галочка с синим фоном для активного состояния */}
                    <div className={`flex-1 min-w-0 px-[8px] py-[4px] rounded-[6px] transition-colors flex items-center justify-between ${
                      isAllReportsSelected ? 'bg-[#0177FB]' : ''
                    }`}>
                      <p className={`font-['Montserrat'] font-regular text-[12px] truncate ${
                        isAllReportsSelected ? 'text-white' : 'text-[#415170]'
                      }`}>
                        Все
                      </p>
                      
                      {/* Галочка только для активного состояния "Все отчеты" */}
                      {isAllReportsSelected && (
                        <div className="w-[16px] h-[16px] flex items-center justify-center flex-shrink-0 ml-[8px]">
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                          >
                            <path
                              d="M13 4L6 11L3 8"
                              stroke="white"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Отступ перед разделителем */}
                <div className="h-[6px]"></div>

                {/* Линия-разделитель после кнопки "Все" */}
                <div className="h-[1px] bg-[#EBEDF1]"></div>

                {/* Отступ после разделителя */}
                <div className="h-[6px]"></div>

                {/* Список конкретных отчетов */}
                {userReports.map((report, index) => {
                  const isSelected = selectedReportIds.includes(report.id);
                  
                  return (
                    <div key={report.id}>
                      <div
                        onClick={() => handleReportToggle(report.id)}
                        className="px-[8px] cursor-pointer hover:bg-[#F8FBFF] transition-colors"
                      >
                        <div className="flex items-center gap-[12px]">
                          {/* Кастомный чекбокс */}
                          <div className="w-[16px] h-[16px] flex items-center justify-center flex-shrink-0">
                            <div className={`w-[14px] h-[14px] border rounded-[3px] flex items-center justify-center bg-white ${
                              isSelected 
                                ? 'border-[#0177FB]' 
                                : 'border-[#D1D5DB]'
                            }`}>
                              {isSelected && (
                                <svg
                                  width="10"
                                  height="10"
                                  viewBox="0 0 10 10"
                                  fill="none"
                                >
                                  <path
                                    d="M8 2.5L3.5 7L2 5.5"
                                    stroke="#0177FB"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              )}
                            </div>
                          </div>

                          {/* Объединенный элемент: текст + галочка с синим фоном для активного состояния */}
                          <div className={`flex-1 min-w-0 px-[8px] py-[4px] rounded-[6px] transition-colors flex items-center justify-between ${
                            isSelected ? 'bg-[#0177FB]' : ''
                          }`}>
                            <p className={`font-['Montserrat'] font-regular text-[12px] truncate ${
                              isSelected ? 'text-white' : 'text-[#415170]'
                            }`}>
                              {report.name}
                            </p>
                            
                            {/* Галочка только для выбранных отчетов */}
                            {isSelected && (
                              <div className="w-[16px] h-[16px] flex items-center justify-center flex-shrink-0 ml-[8px]">
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 16 16"
                                  fill="none"
                                >
                                  <path
                                    d="M13 4L6 11L3 8"
                                    stroke="white"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Отступ между элементами (кроме последнего) */}
                      {index < userReports.length - 1 && (
                        <div className="h-[6px]"></div>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiReportSelector;