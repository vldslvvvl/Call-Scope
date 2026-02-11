import React, { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import plusPrimeIcon from "../../assets/icons/plus-prime.svg";
import CreateReport from "./CreateReport";
import { useAuth } from "../../utils/AuthContext";
import { getFromApi, patchToApi, postToApi } from "../../services/demo/apiClient";
import Switch from "../ui/Switch";
import ActionDropdown from "../integration/ActionDropdown";
import Toast from "../ui/Toast";
import ReportChangeIntegration from "../ReportChangeIntegration";
import { ConfirmationModal } from "../modals";
import { logger } from "../../utils/logger";

// Импорт логотипов интеграций
import bitrixLogo from "../../assets/integrations/logos/bitrix.svg";
import amoLogo from "../../assets/integrations/logos/amocrm.svg";
import beelineLogo from "../../assets/integrations/logos/beeline.svg";
import sipuniLogo from "../../assets/integrations/logos/sipuni.svg";
import apiLogo from "../../assets/integrations/logos/api.svg";
import zoomLogo from "../../assets/integrations/logos/zoom.svg";
import mangoLogo from "../../assets/integrations/logos/mango.svg";
import telegramLogo from "../../assets/integrations/logos/telegram.svg";

// Импорт иконок для действий
import editIcon from "../../assets/icons/edit.svg";
import duplicateIcon from "../../assets/icons/dublicate.svg";
import integrationIcon from "../../assets/icons/menu/integrations.svg";
import archiveIcon from "../../assets/icons/modals/archive.svg";

// Интерфейс для отчета из API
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

// Интерфейс для ответа API с отчетами
interface ApiReportsResponse {
  total_count: number;
  count: number;
  items?: ApiReport[]; // Новый формат API
  reports: ApiReport[]; // Старый формат API (для обратной совместимости)
}

// Интерфейс для отчета (локальный формат)
interface Report {
  id: string | number;
  name: string;
  description?: string;
  integration_id?: number;
  active: boolean;
  integration?: {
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
  created?: string;
  priority?: number;
}

interface ReportsListProps {
  // Создание отчетов
  canCreateReport: boolean;
  onReportCreated: () => void;

  // Навигация
  navigationType: "settings" | "view"; // settings - переход на настройки, view - переход на просмотр

  // Опциональные пропсы для фильтрации (если нужны)
  companyId?: string;
  companyName?: string;
  
  // Пропс для принудительного обновления списка (изменяется при создании отчета извне)
  refreshTrigger?: number;
}

// Компонент кнопки пагинации
const arrowIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const arrowIconLeft = (
  <svg width="18" height="18" viewBox="0 0 23 22" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M14.9043 5L8.9043 11L14.9043 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
</svg>

);
const PaginationButton = ({
  children,
  active = false,
  disabled = false,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) => {
  const bgColor = active
    ? "bg-[#0177FB] text-white"
    : "bg-[#EFF6FF] text-[#415170]";
  const disabledClass = disabled
    ? "opacity-50 cursor-not-allowed"
    : "cursor-pointer";

  return (
    <button
      onClick={onClick}
      className={`h-[26px] min-w-[26px] flex items-center justify-center rounded-md mx-[3px] ${bgColor} ${disabledClass} font-medium text-[14px] text-[#415170]`}
      disabled={disabled}
    >
      {children === ">" ? arrowIcon : children === "<" ? arrowIconLeft : children}
    </button>
  );
};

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

// Встроенные стили для гарантии отображения
const styles = {
  reportList: {
    display: "flex",
    flexDirection: "column" as const,
    borderRadius: "8px",
  },
  reportItem: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    cursor: "pointer",
    transition: "box-shadow 0.2s ease-in-out",
  },
  reportItemHover: {
    boxShadow: "0px 0px 4px 0px #0177FB33",
  },
  logoContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "50px",
    height: "22px",
    backgroundColor: "#F6F6F6",
    borderRadius: "8px",
    flexShrink: 0,
  },
  logo: {
    height: "20px",
    maxWidth: "32px",
    objectFit: "contain" as const,
  },
  scrollContainer: {
    flex: 1,
    display: "flex",
    flexDirection: "column" as const,
    borderRadius: "8px",
    minHeight: 0, // Важно для работы flex с overflow
  },
  reportsScrollArea: {
    flex: 1,
    overflowY: "auto" as const,
    minHeight: 0, // Важно для работы flex с overflow
    borderRadius: "8px",
  },
  paginationContainer: {
    padding: "10px",
    marginTop: "auto", // Прижимает пагинацию вниз, когда контента мало
    backgroundColor: "#ffffff",
    borderTop: "1px solid #EBEDF1",
    borderRadius: "0 0 8px 8px",
    flexShrink: 0, // Предотвращаем сжатие пагинации
    position: "sticky" as const,
    bottom: 0,
    zIndex: 20, // Выше чем hover строк (z-10), dropdown рендерится через Portal
  },
  errorMessage: {
    width: "fit-content",
    color: "#FF4B55",
    fontSize: "14px",
    marginTop: "10px",
    padding: "10px",
    backgroundColor: "#FFF0F0",
    borderRadius: "6px",
  },
  loadingSpinner: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginTop: "20px",
  },
};

const ReportsList: React.FC<ReportsListProps> = ({
  canCreateReport,
  onReportCreated,
  navigationType,
  companyId,
  companyName,
  refreshTrigger,
}) => {
  const navigate = useNavigate();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { userData } = useAuth();

  // Ref для предотвращения повторной загрузки
  const hasLoadedReportsRef = useRef(false);

  // Состояния для отчетов
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [limit] = useState(20);

  // Состояния для toast уведомлений
  const [toastMessage, setToastMessage] = useState<string>("");
  const [toastVisible, setToastVisible] = useState(false);

  // Состояние для модального окна изменения интеграции
  const [isChangeIntegrationModalOpen, setIsChangeIntegrationModalOpen] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<string | number | null>(null);
  
  // Состояние для модального окна архивирования
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [reportToArchiveId, setReportToArchiveId] = useState<string | number | null>(null);

  // Ref для скроллируемой области
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Функция для загрузки отчетов с сервера
  const loadReports = useCallback(
    async (page: number = 1) => {
      try {
        setIsLoading(true);
        setError(null);

        // Формируем URL для запроса отчетов
        let url = `/reports?limit=${limit}&offset=${(page - 1) * limit}`;
        if (companyId && companyId.trim()) {
          url += `&company_id=${companyId}`;
        }
        // Если companyId пустой или undefined, запрос идет без параметра company_id (все компании)

        const response = await getFromApi<ApiReportsResponse>(url);

        // Проверяем новый формат (items) и старый формат (reports) для обратной совместимости
        const reportsList = (response as any).items && Array.isArray((response as any).items)
          ? (response as any).items
          : response.reports && Array.isArray(response.reports)
          ? response.reports
          : [];

        // Преобразуем данные API в формат, ожидаемый компонентом
        const transformedReports: Report[] = reportsList.map(
          (apiReport: any) => ({
            id: apiReport.id,
            name: apiReport.name,
            description: apiReport.description,
            integration_id: apiReport.integration.id,
            active: apiReport.active,
            integration: apiReport.integration,
            created: apiReport.created,
            priority: apiReport.priority,
            type: apiReport.integration.service_name,
          })
        );

        setReports(transformedReports);
        setTotalCount(response.total_count);
        setCurrentPage(page);
        setError(null);
      } catch (err) {
        logger.error("Ошибка загрузки отчетов:", err);

        // Извлекаем понятное сообщение об ошибке
        let errorMessage = "Ошибка загрузки отчетов";
        if (err instanceof Error) {
          // Используем оригинальное сообщение от API, если оно есть
          const originalMessage = (err as any).originalMessage;
          if (originalMessage) {
            errorMessage = originalMessage;
          } else {
            // Fallback на общие коды ошибок
            if (err.message.includes("401")) {
              errorMessage = "Необходима авторизация";
            } else if (err.message.includes("403")) {
              errorMessage = "Нет доступа к отчетам";
            } else if (err.message.includes("404")) {
              errorMessage = "Отчеты не найдены";
            } else if (err.message.includes("500")) {
              errorMessage = "Внутренняя ошибка сервера";
            } else {
              errorMessage = err.message;
            }
          }
        }

        setError(errorMessage);
        setReports([]);
        setTotalCount(0);
      } finally {
        setIsLoading(false);
      }
    },
    [companyId, limit]
  );

  // Обработчик создания нового отчета
  const handleCreateReport = useCallback(() => {
    setIsCreateModalOpen(true);
  }, []);

  // Обработчик успешного создания отчета
  const handleReportCreated = async () => {
    // Показываем toast уведомление об успешном создании ПЕРЕД закрытием модального окна
    setToastMessage("Отчет успешно создан");
    setToastVisible(true);

    // Закрываем модальное окно
    setIsCreateModalOpen(false);

    // Сбрасываем флаг загрузки
    hasLoadedReportsRef.current = false;

    // Перезагружаем отчеты с первой страницы, чтобы новый отчет был виден
    // loadReports сам обновит currentPage
    try {
      await loadReports(1);
    } catch (err) {
      logger.error("[ReportsList] Ошибка при перезагрузке отчетов:", err);
    }

    // Вызываем callback от родительского компонента
    onReportCreated();
  };

  // Функции для обработки пагинации
  const handlePageChange = (page: number) => {
    loadReports(page);
  };

  const handlePreviousPage = useCallback(() => {
    if (currentPage > 1) {
      handlePageChange(currentPage - 1);
    }
  }, [currentPage]);

  const handleNextPage = useCallback(() => {
    const totalPages = Math.ceil(totalCount / limit);
    if (currentPage < totalPages) {
      handlePageChange(currentPage + 1);
    }
  }, [currentPage, totalCount, limit]);

  // Обработчик клика по отчету
  const handleReportClick = useCallback(
    (reportId: string | number) => {
      // Устанавливаем флаг, что пользователь переходит на страницу отчета (не перезагружает)
      sessionStorage.setItem("navigatingToReport", "true");

      // Сохраняем данные компании в localStorage перед переходом
      if (companyId && companyId.trim()) {
        const companyDataToSave = {
          id: companyId,
          name: companyName || ""
        };
        localStorage.setItem("selectedCompanyData", JSON.stringify(companyDataToSave));
      }

      // В зависимости от типа навигации переходим на разные страницы
      if (navigationType === "settings") {
        // Переход на страницу отчета в режиме редактирования
        navigate(`/reports/${reportId}?mode=edit`);
      } else {
        // Переход на страницу отчета в режиме просмотра
        navigate(`/reports/${reportId}`);
      }
    },
    [navigate, navigationType, companyId, companyName]
  );

  // Обработчик переключения активности отчета
  const handleToggleActive = useCallback(
    async (reportId: string | number, currentActive: boolean) => {
      try {
        setError(null);

        // Обновляем состояние отчета оптимистично (сразу в UI)
        setReports((prevReports) =>
          prevReports.map((report) =>
            report.id === reportId
              ? { ...report, active: !currentActive }
              : report
          )
        );

        // Отправляем PATCH запрос на сервер
        await patchToApi(`/reports/${reportId}`, { active: !currentActive });

        // Показываем toast уведомление
        const message = !currentActive
          ? "Отчет успешно активирован"
          : "Отчет успешно деактивирован";
        setToastMessage(message);
        setToastVisible(true);
      } catch (err) {
        logger.error("Ошибка изменения статуса отчета:", err);

        // Откатываем изменения при ошибке
        setReports((prevReports) =>
          prevReports.map((report) =>
            report.id === reportId
              ? { ...report, active: currentActive }
              : report
          )
        );

        // Извлекаем понятное сообщение об ошибке
        let errorMessage = "Ошибка изменения статуса отчета";
        if (err instanceof Error) {
          if (err.message.includes("401")) {
            errorMessage = "Необходима авторизация";
          } else if (err.message.includes("403")) {
            errorMessage = "Нет доступа к изменению отчета";
          } else if (err.message.includes("404")) {
            errorMessage = "Отчет не найден";
          } else if (err.message.includes("500")) {
            errorMessage = "Внутренняя ошибка сервера";
          } else {
            errorMessage = err.message;
          }
        }

        setError(errorMessage);
      }
    },
    []
  );

  // Обработчик подтверждения архивирования
  const handleArchiveConfirm = useCallback(async () => {
    if (!reportToArchiveId) return;

    try {
      setIsLoading(true);
      setError(null);

      // Архивируем отчет через API
      await patchToApi(`/reports/${reportToArchiveId}`, { is_archived: true });

      // Показываем уведомление
      setToastMessage("Отчет успешно архивирован");
      setToastVisible(true);

      // Перезагружаем список отчетов
      loadReports(currentPage);

      // Вызываем callback от родительского компонента
      onReportCreated();
    } catch (err) {
      logger.error("Ошибка архивирования отчета:", err);

      // Извлекаем понятное сообщение об ошибке
      let errorMessage = "Ошибка архивирования отчета";
      if (err instanceof Error) {
        if (err.message.includes("401")) {
          errorMessage = "Необходима авторизация";
        } else if (err.message.includes("403")) {
          errorMessage = "Нет доступа к архивированию отчета";
        } else if (err.message.includes("404")) {
          errorMessage = "Отчет не найден";
        } else if (err.message.includes("500")) {
          errorMessage = "Внутренняя ошибка сервера";
        } else {
          errorMessage = err.message;
        }
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
      setShowArchiveModal(false);
      setReportToArchiveId(null);
    }
  }, [reportToArchiveId, currentPage, loadReports, onReportCreated]);

  // Обработчик действий с отчетом
  const handleReportAction = useCallback(
    async (action: string, reportId: string | number) => {
      if (action === "edit") {
        // Переход на страницу отчета в режиме редактирования
        navigate(`/reports/${reportId}?mode=edit`);
      } else if (action === "change_integration") {
        // Открываем модальное окно изменения интеграции
        setSelectedReportId(reportId);
        setIsChangeIntegrationModalOpen(true);
      } else if (action === "duplicate") {
        try {
          // Дублируем отчет через API
          await postToApi(`/reports/${reportId}/duplicate`, {});

          // Показываем уведомление
          setToastMessage("Отчет успешно дублирован");
          setToastVisible(true);

          // Перезагружаем список отчетов
          loadReports(currentPage);

          // Вызываем callback от родительского компонента
          onReportCreated();
        } catch (err) {
          logger.error("Ошибка дублирования отчета:", err);

          // Извлекаем понятное сообщение об ошибке
          let errorMessage = "Ошибка дублирования отчета";
          if (err instanceof Error) {
            if (err.message.includes("401")) {
              errorMessage = "Необходима авторизация";
            } else if (err.message.includes("403")) {
              errorMessage = "Нет доступа к дублированию отчета";
            } else if (err.message.includes("404")) {
              errorMessage = "Отчет не найден";
            } else if (err.message.includes("500")) {
              errorMessage = "Внутренняя ошибка сервера";
            } else {
              errorMessage = err.message;
            }
          }

          // Показываем ошибку в toast вместо замены всего списка
          setToastMessage(errorMessage);
          setToastVisible(true);
        }
      } else if (action === "archive") {
        // Открываем модальное окно подтверждения архивирования
        setReportToArchiveId(reportId);
        setShowArchiveModal(true);
      }
    },
    [currentPage, loadReports, onReportCreated, navigate]
  );

  // Автоматическая загрузка отчетов при монтировании компонента или изменении companyId
  useEffect(() => {
    // Загружаем отчеты только если companyId определен (не undefined)
    // Это предотвращает первый запрос без company_id
    if (companyId !== undefined) {
      loadReports(1);
    }
  }, [companyId]); // Зависим только от companyId

  // Эффект для обновления списка при изменении refreshTrigger (когда отчет создан извне)
  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger > 0 && companyId !== undefined) {
      // Показываем toast уведомление
      setToastMessage("Отчет успешно создан");
      setToastVisible(true);
      // Перезагружаем отчеты с первой страницы
      hasLoadedReportsRef.current = false;
      loadReports(1).catch((err) => {
        logger.error("[ReportsList] Ошибка при обновлении списка:", err);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTrigger, companyId]); // loadReports стабилен в рамках одного companyId

  return (
    <>
      <div
        style={styles.scrollContainer}
        className="flex-1 flex flex-col rounded-[8px]"
      >
        {/* Скроллируемая область со списком отчетов */}
        <div 
          ref={scrollAreaRef}
          style={styles.reportsScrollArea}
          className="overflow-y-auto rounded-[8px]"
        >
          {isLoading ? (
            <div
              style={styles.loadingSpinner}
              className="flex justify-center items-center mt-[20px]"
            >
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
            <div
              style={styles.errorMessage}
              className="text-[#FF4B55] text-[14px] mt-[10px] p-[10px] bg-[#FFF0F0] rounded-[6px]"
            >
              {error}
            </div>
          ) : (
            <div
              style={styles.reportList}
              className="flex flex-col rounded-[8px]"
            >
              {/* Кнопка создания нового отчета - показываем только если можно создавать и у пользователя есть права */}
              {canCreateReport &&
                userData?.company_role !== "user" &&
                companyId && (
                  <div
                    className="flex items-center justify-between px-[10px] py-[14px] cursor-pointer bg-white hover:bg-[#F6F6F6] border-b border-[#EBF2FF]"
                    onClick={handleCreateReport}
                  >
                    <div className="flex items-center gap-[21px]">
                      <img
                        src={plusPrimeIcon}
                        alt="Создать"
                        className="w-[20px] h-[20px]"
                      />
                      <span className="font-medium text-[14px] text-[#0177FB]">
                        Создать новый отчет
                      </span>
                    </div>
                  </div>
                )}

              {reports.map((report, index) => (
                <div
                  key={report.id}
                  style={{ ...styles.reportItem, backgroundColor: report.active ? "#FFFFFF" : "#FFFFFF70"}}
                  className="pl-[10px] h-[50px] flex items-center border-b border-[#EBF2FF] bg-white hover:shadow-[0px_0px_4px_0px_#0177FB33] hover:relative hover:z-10" 
                >
                  <div
                    className="flex items-center gap-[10px] flex-grow cursor-pointer"
                    onClick={() => handleReportClick(report.id)}
                  >
                    <div className="text-[#7685A1] w-[30px] h-[20px] text-center size-[14px]">
                      {(currentPage - 1) * limit + index + 1}
                    </div>
                    <div className="w-[1px] h-[22px] bg-[#EBF2FF]"></div>
                    <div className="flex gap-[10px]" style={{ opacity: report.active ? 1 : 0.7 }}>
                      <div className="font-medium text-[14px] text-[#464646]">
                        {report.name}
                      </div>
                      <div className="text-[12px] text-[#BCBCBC] mt-[4px]">
                        {report.description}
                      </div>
                    </div>
                  </div>
                  <div 
                    style={{ ...styles.logoContainer, opacity: report.active ? 1 : 0.7 }} 
                    className="ml-[10px]"
                  >
                    <img
                      src={
                        reportLogos[
                          report.integration?.service_name || "bitrix24"
                        ]
                      }
                      alt={report.integration?.service_name || "unknown"}
                      style={styles.logo}
                    />
                  </div>
                  <div
                    className="h-full ml-[12px]"
                    style={{ opacity: report.active ? 1 : 0.7 }}
                  >
                    <Switch
                      isOn={report.active}
                      onToggle={() =>
                        handleToggleActive(report.id, report.active)
                      }
                    />
                  </div>
                  <div className="w-[55px] h-[50px] flex items-center justify-center">
                    <ActionDropdown
                      entityType="report"
                      entityId={report.id}
                      onActionClick={(action) =>
                        handleReportAction(action, report.id)
                      }
                      hideDefaultDelete={true}
                      customActions={[
                        {
                          key: "edit",
                          label: "Редактировать",
                          icon: editIcon,
                          className: "text-[#415170]",
                        },
                        {
                          key: "duplicate",
                          label: "Дублировать",
                          icon: duplicateIcon,
                          className: "text-[#415170]",
                        },
                        ...(userData?.is_admin
                          ? [
                              {
                                key: "change_integration",
                                label: "Изменить интеграцию",
                                icon: integrationIcon,
                                className: "text-[#415170]",
                              },
                            ]
                          : []),
                        {
                          key: "archive",
                          label: "Архивировать",
                          icon: archiveIcon,
                          className: "text-[#FF4B55]",
                        },
                      ]}
                    />
                  </div>
                </div>
              ))}

              {reports.length === 0 && !isLoading && (
                <div className="text-center py-[20px] text-[#BCBCBC]">
                  Отчеты не найдены
                </div>
              )}

              {/* Пагинация внутри скроллируемой области */}
              {!isLoading && totalCount > limit && (
                <div style={styles.paginationContainer} className="flex items-center justify-start">
                  <PaginationButton
                    disabled={currentPage <= 1}
                    onClick={handlePreviousPage}
                  >
                    &lt;
                  </PaginationButton>

                  {(() => {
                    const totalPages = Math.ceil(totalCount / limit);

                    const generatePageNumbers = () => {
                      if (totalPages <= 7) {
                        return Array.from(
                          { length: totalPages },
                          (_, i) => i + 1
                        );
                      }

                      const pages: (number | string)[] = [];

                      if (currentPage <= 4) {
                        pages.push(1, 2, 3, 4, 5, "...", totalPages);
                      } else if (currentPage >= totalPages - 3) {
                        pages.push(
                          1,
                          "...",
                          totalPages - 4,
                          totalPages - 3,
                          totalPages - 2,
                          totalPages - 1,
                          totalPages
                        );
                      } else {
                        pages.push(
                          1,
                          "...",
                          currentPage - 1,
                          currentPage,
                          currentPage + 1,
                          "...",
                          totalPages
                        );
                      }

                      return pages;
                    };

                    return generatePageNumbers().map((page, index) => (
                      <PaginationButton
                        key={index}
                        active={page === currentPage}
                        disabled={page === "..."}
                        onClick={() =>
                          typeof page === "number" && handlePageChange(page)
                        }
                      >
                        {page}
                      </PaginationButton>
                    ));
                  })()}

                  <PaginationButton
                    disabled={currentPage >= Math.ceil(totalCount / limit)}
                    onClick={handleNextPage}
                  >
                    &gt;
                  </PaginationButton>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Модальное окно создания отчета */}
      <CreateReport
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleReportCreated}
        searchedUserId={null}
        companyId={companyId}
      />

      {/* Toast уведомление */}
      <Toast
        message={toastMessage}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      />

      {/* Модальное окно изменения интеграции */}
      {isChangeIntegrationModalOpen && selectedReportId && (
        <ReportChangeIntegration
          isOpen={isChangeIntegrationModalOpen}
          onClose={() => {
            setIsChangeIntegrationModalOpen(false);
            setSelectedReportId(null);
          }}
          reportId={selectedReportId}
          onSuccess={() => {
            // Показываем уведомление об успешном изменении
            setToastMessage("Интеграция успешно изменена");
            setToastVisible(true);
            // Перезагружаем список отчетов
            loadReports(currentPage);
            // Закрываем модальное окно
            setIsChangeIntegrationModalOpen(false);
            setSelectedReportId(null);
          }}
        />
      )}

      {/* Модальное окно подтверждения архивирования */}
      <ConfirmationModal
        isOpen={showArchiveModal}
        onClose={() => {
          setShowArchiveModal(false);
          setReportToArchiveId(null);
        }}
        onConfirm={handleArchiveConfirm}
        title="Архивирование отчета"
        message="Вы точно хотите архивировать отчет?"
        confirmText="Архивировать"
        cancelText="Отмена"
        type="warning"
      />
    </>
  );
};

export default ReportsList;
