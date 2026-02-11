import React, { useEffect, useState, useCallback } from "react";
import { getFromApi } from "../../../services/apiClient";
import { useAuth } from "../../../utils/AuthContext";
import { CompanySection } from "../../company";
import { Report } from "./types";
import { logger } from "../../../utils/logger";

// Импорт логотипов интеграций
import bitrixLogo from "../../../assets/integrations/logos/bitrix.svg";
import amoLogo from "../../../assets/integrations/logos/amocrm.svg";
import beelineLogo from "../../../assets/integrations/logos/beeline.svg";
import sipuniLogo from "../../../assets/integrations/logos/sipuni.svg";
import apiLogo from "../../../assets/integrations/logos/api.svg";
import zoomLogo from "../../../assets/integrations/logos/zoom.svg";
import mangoLogo from "../../../assets/integrations/logos/mango.svg";
import telegramLogo from "../../../assets/integrations/logos/telegram.svg";

interface ApiReport {
  id: number;
  created: string;
  name: string;
  description: string;
  priority: number;
  active: boolean;
  integration: {
    id: number;
    service_name:
      | "bitrix24"
      | "amocrm"
      | "beeline"
      | "sipuni"
      | "custom"
      | "zoom"
      | "mango"
      | "telegram";
  };
}

interface Step2ReportSelectionProps {
  selectedReport: Report | null;
  onReportSelect: (report: Report | null) => void;
}

// Маппинг типов отчетов с их логотипами
const reportLogos: Record<string, string> = {
  bitrix24: bitrixLogo,
  amocrm: amoLogo,
  beeline: beelineLogo,
  sipuni: sipuniLogo,
  custom: apiLogo,
  zoom: zoomLogo,
  mango: mangoLogo,
  telegram: telegramLogo,
};

const Step2ReportSelection: React.FC<Step2ReportSelectionProps> = ({
  selectedReport,
  onReportSelect,
}) => {
  const { userData, isLoadingUserData } = useAuth();

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isInitialized, setIsInitialized] = useState(false);
  const limit = 10;

  // Определяем, нужно ли показывать панель выбора компании (только для админов)
  const shouldShowAdminPanel = userData?.is_admin === true;

  // Инициализация компании при загрузке userData
  useEffect(() => {
    if (userData && !isLoadingUserData && !isInitialized) {
      // Для обычных пользователей автоматически выбираем их компанию
      // Для админов тоже изначально выбираем их компанию
      if (userData.company_id) {
        const companyId = userData.company_id.toString();
        setSelectedCompanyId(companyId);
      }
      setIsInitialized(true);
    }
  }, [userData, isLoadingUserData, isInitialized]);

  // Загрузка отчетов
  const loadReports = useCallback(
    async (page: number = 1) => {
      // Не загружаем, если нет выбранной компании
      if (!selectedCompanyId || !selectedCompanyId.trim()) {
        setReports([]);
        setTotalCount(0);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const offset = (page - 1) * limit;
        const url = `/reports?limit=${limit}&offset=${offset}&company_id=${selectedCompanyId}`;

        const response = await getFromApi<{
          total_count: number;
          count: number;
          items?: ApiReport[];
          reports?: ApiReport[];
        }>(url);

        const reportsList = response.items || response.reports || [];

        const transformedReports: Report[] = reportsList.map((apiReport) => ({
          id: apiReport.id,
          name: apiReport.name,
          description: apiReport.description,
          integration: apiReport.integration,
          active: apiReport.active,
        }));

        setReports(transformedReports);
        setTotalCount(response.total_count);
        setCurrentPage(page);
      } catch (err) {
        logger.error("[Step2ReportSelection] Ошибка загрузки отчетов:", err);
        setError(
          err instanceof Error ? err.message : "Не удалось загрузить отчеты"
        );
        setReports([]);
        setTotalCount(0);
      } finally {
        setLoading(false);
      }
    },
    [selectedCompanyId, limit]
  );

  // Загрузка отчетов при изменении компании
  useEffect(() => {
    if (selectedCompanyId && selectedCompanyId.trim()) {
      loadReports(1);
    } else {
      setReports([]);
      setTotalCount(0);
    }
  }, [selectedCompanyId, loadReports]);

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      loadReports(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    const totalPages = Math.ceil(totalCount / limit);
    if (currentPage < totalPages) {
      loadReports(currentPage + 1);
    }
  };

  const handlePageChange = (page: number) => {
    loadReports(page);
  };

  // Обработчик изменения компании
  const handleCompanyChange = useCallback((value: string) => {
    setSelectedCompanyId(value);
    // Сбрасываем выбранный отчет при смене компании
    onReportSelect(null);
    // Сбрасываем страницу
    setCurrentPage(1);
  }, [onReportSelect]);

  return (
    <div className="flex flex-col gap-[16px]">
      {/* Панель выбора компании */}
      <CompanySection
        selectedCompanyId={selectedCompanyId}
        onCompanyChange={handleCompanyChange}
        showAdminPanel={shouldShowAdminPanel}
        showOnlyDropdown={true}
        error={null}
      />

      {/* Список отчетов */}
      {selectedCompanyId && selectedCompanyId.trim() ? (
        <div className="bg-[#F6F6F6] p-[10px] rounded-[8px] animate-fadeIn">
          {/* Заголовок и пагинация */}
          <div className="flex items-center justify-between mb-[10px]">
            <p className="font-['Montserrat'] text-[14px] font-medium text-[#415170]">
              Выбор отчета
            </p>

            {/* Пагинация */}
            {totalCount > limit && !loading && (
              <div className="flex items-center gap-[4px]">
                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage <= 1}
                  className={`h-[20px] w-[20px] flex items-center justify-center rounded-md ${
                    currentPage <= 1
                      ? "opacity-50 cursor-not-allowed bg-white text-[#415170]"
                      : "cursor-pointer bg-white text-[#415170] hover:bg-[#D6E8FF]"
                  }`}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 23 22"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M14.9043 5L8.9043 11L14.9043 17"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>

                {(() => {
                  const totalPages = Math.ceil(totalCount / limit);

                  const generatePageNumbers = () => {
                    if (totalPages <= 5) {
                      return Array.from({ length: totalPages }, (_, i) => i + 1);
                    }

                    const pages: (number | string)[] = [];

                    if (currentPage <= 3) {
                      pages.push(1, 2, 3, "...", totalPages);
                    } else if (currentPage >= totalPages - 2) {
                      pages.push(
                        1,
                        "...",
                        totalPages - 2,
                        totalPages - 1,
                        totalPages
                      );
                    } else {
                      pages.push(1, "...", currentPage, "...", totalPages);
                    }

                    return pages;
                  };

                  return generatePageNumbers().map((page, index) => (
                    <button
                      key={index}
                      onClick={() =>
                        typeof page === "number" && handlePageChange(page)
                      }
                      disabled={page === "..."}
                      className={`h-[20px] min-w-[20px] flex items-center justify-center rounded-md px-[4px] font-medium text-[11px] ${
                        page === currentPage
                          ? "bg-[#0177FB] text-white"
                          : page === "..."
                          ? "bg-white text-[#415170] opacity-50 cursor-not-allowed"
                          : "bg-white text-[#415170] cursor-pointer hover:bg-[#D6E8FF]"
                      }`}
                    >
                      {page}
                    </button>
                  ));
                })()}

                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= Math.ceil(totalCount / limit)}
                  className={`h-[20px] w-[20px] flex items-center justify-center rounded-md ${
                    currentPage >= Math.ceil(totalCount / limit)
                      ? "opacity-50 cursor-not-allowed bg-white text-[#415170]"
                      : "cursor-pointer bg-white text-[#415170] hover:bg-[#D6E8FF]"
                  }`}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M9 18L15 12L9 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>

          {/* Список отчетов */}
          <div className="flex flex-col max-h-[400px] overflow-y-auto custom-scroll bg-white rounded-[8px]">
            {loading ? (
              <div className="flex items-center justify-center py-[40px] animate-fadeIn">
                <svg
                  className="animate-spin h-8 w-8 text-[#0177FB]"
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
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center py-[40px] animate-fadeIn">
                <p className="font-['Montserrat'] text-[12px] text-[#FF3B30]">
                  {error}
                </p>
              </div>
            ) : reports.length === 0 ? (
              <div className="flex items-center justify-center py-[40px] animate-fadeIn">
                <p className="font-['Montserrat'] text-[12px] text-[#94A3B8]">
                  Нет доступных отчетов
                </p>
              </div>
            ) : (
              <div className="animate-fadeIn">
                {reports.map((report, index) => {
                  const isSelected = selectedReport?.id === report.id;

                  return (
                    <button
                      key={report.id}
                      type="button"
                      onClick={() => onReportSelect(isSelected ? null : report)}
                      className={`w-full flex items-center gap-[12px] px-[10px] h-[50px] cursor:pointer bg-white transition-all last:mb-0 ${
                        isSelected
                          ? "border border-[transparent]"
                          : "border border-[transparent] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {/* Чекбокс */}
                      <div className="flex-shrink-0">
                        <div
                          className={`w-[14px] h-[14px] rounded-[4px] border flex items-center bg-white justify-center transition-all ${
                            isSelected ? "border-[#0177FB]" : "border-[#CACACA]"
                          }`}
                        >
                          {isSelected && (
                            <div className="w-[10px] h-[10px] rounded-[2px] bg-[#0177FB] animate-fadeIn" />
                          )}
                        </div>
                      </div>

                      <div className="w-[1px] h-[22px] bg-[#EBF2FF] flex-shrink-0"></div>


                      {/* Номер */}
                      <div className="text-[#7685A1] w-[30px] text-center text-[14px] flex-shrink-0">
                        {(currentPage - 1) * limit + index + 1}
                      </div>

                      {/* Разделитель */}
                      <div className="w-[1px] h-[22px] bg-[#EBF2FF] flex-shrink-0"></div>

                      {/* Название и описание */}
                      <div className="flex gap-[10px] flex-1 min-w-0 text-left">
                        <div className="font-medium text-[14px] text-[#464646] truncate">
                          {report.name}
                        </div>
                        {report.description && (
                          <div className="text-[12px] text-[#BCBCBC] mt-[4px] truncate">
                            {report.description}
                          </div>
                        )}
                      </div>

                      {/* Логотип интеграции */}
                      <div className="flex items-center justify-center w-[50px] h-[22px] bg-[#F6F6F6] rounded-[8px] flex-shrink-0">
                        <img
                          src={
                            reportLogos[
                              report.integration?.service_name || "bitrix24"
                            ]
                          }
                          alt={report.integration?.service_name || "unknown"}
                          className="h-[20px] max-w-[32px] object-contain"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center py-[40px] bg-[#F6F6F6] rounded-[8px]">
          <p className="font-['Montserrat'] text-[12px] text-[#94A3B8]">
            Выберите компанию для отображения отчетов
          </p>
        </div>
      )}
    </div>
  );
};

export default Step2ReportSelection;
