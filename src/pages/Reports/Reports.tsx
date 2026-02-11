import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../utils/AuthContext";
import { useAdminCompany } from "../../utils/AdminCompanyContext";
import Sidebar from "../../components/Sidebar";
import ReportsList from "../../components/reports/ReportsList";
import CreateReport from "../../components/reports/CreateReport";
import { CompanySection } from "../../components/company";
import { logger } from "../../utils/logger";
// Toast уведомления показываются в ReportsList.tsx
// import Toast from "../../components/Toast";

// Встроенные стили для гарантии отображения
const styles = {
  container: {
    display: "flex",
    height: "100vh",
    width: "100%",
    overflow: "hidden",
    backgroundColor: "#f9f9f9",
  },
  content: {
    flex: 1,
    overflow: "hidden", // Убираем автоскролл, скроллируется только список отчетов
    backgroundColor: "#f9f9f9",
    paddingLeft: "0",
    display: "flex",
    flexDirection: "column" as const,
  },
  reportsContainer: {
    height: "100%",
    display: "flex",
    flexDirection: "column" as const,
    padding: "10px 10px 0 10px",
    overflow: "hidden",
    minHeight: 0, // Важно для работы flex с overflow
  },
  header: {
    backgroundColor: "#FFFFFF",
    borderRadius: "10px",
    padding: "0 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "10px",
    height: "46px",
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: "20px",
  },
  createButton: {
    backgroundColor: "#0177FB",
    color: "white",
    padding: "9px 14px",
    borderRadius: "8px",
    fontSize: "12px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
};

const SalesReport: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Получаем данные пользователя из контекста авторизации
  const { userData, isLoadingUserData } = useAuth();

  // Получаем контекст админской компании (для суперадминов)
  const { selectedCompanyId: adminCompanyId, selectedCompanyData: adminCompanyData, isAdminMode } = useAdminCompany();

  // Для обычных пользователей selectedCompanyId устанавливается автоматически из userData
  // Для админов компании - через дропдаун выбора компании (локальный state)
  // Для суперадминов - через глобальный контекст (AdminCompanyContext)
  const [localSelectedCompanyId, setLocalSelectedCompanyId] = useState<
    string | undefined
  >(undefined);
  const [localSelectedCompanyName, setLocalSelectedCompanyName] = useState<string>("");

  // Вычисляем эффективный companyId: для суперадминов из контекста, для остальных из локального state
  const selectedCompanyId = isAdminMode ? adminCompanyId || undefined : localSelectedCompanyId;
  const selectedCompanyName = isAdminMode ? adminCompanyData?.name || "" : localSelectedCompanyName;
  const [error, setError] = useState<string | null>(null);
  const [shouldShowAdminPanel, setShouldShowAdminPanel] =
    useState<boolean>(true);
  const [isInitialLoading, setIsInitialLoading] = useState(true); // Состояние начальной загрузки
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false); // Состояние модального окна создания отчета
  const [refreshTrigger, setRefreshTrigger] = useState(0); // Триггер для обновления списка отчетов
  
  // Состояния для toast уведомлений (не используются, toast показывается в ReportsList)
  // const [toastMessage, setToastMessage] = useState<string>("");
  // const [toastVisible, setToastVisible] = useState(false);

  // Извлекаем активное меню из пути URL
  const getActiveMenuFromPath = () => {
    const path = location.pathname.substring(1); // Убираем ведущий слеш
    return path || "reports";
  };

  const [, setActiveMenu] = useState<string>(getActiveMenuFromPath);

  // Обновляем activeMenu при изменении пути
  useEffect(() => {
    setActiveMenu(getActiveMenuFromPath());
  }, [location.pathname]);

  // Инициализация выбранной компании на основе userData и localStorage
  // Для суперадминов компания управляется через AdminCompanyContext
  useEffect(() => {

    // Определяем, нужно ли показывать админ панель (только для админов компании, не суперадминов)
    // Суперадмины используют селектор в сайдбаре
    if (userData) {
      const shouldShow = userData.company_role === "admin" && userData.is_admin !== true;
      setShouldShowAdminPanel(shouldShow);
    }

    // Для суперадминов компания управляется через контекст - пропускаем локальную инициализацию
    if (isAdminMode) {
      if (userData !== undefined && !isLoadingUserData) {
        setIsInitialLoading(false);
      }
      return;
    }

    // Инициализируем выбранную компанию только один раз при загрузке userData
    if (userData && !localSelectedCompanyId) {
      const isCompanyAdmin = userData.company_role === "admin";

      // Проверяем, был ли переход на страницу отчета (не перезагрузка)
      const isNavigatingFromReport = sessionStorage.getItem("navigatingToReport");

      if (isNavigatingFromReport === "true") {
        // Пользователь перешел через навигацию - восстанавливаем выбранную компанию
        sessionStorage.removeItem("navigatingToReport"); // Очищаем флаг

        const savedCompanyData = localStorage.getItem("selectedCompanyData");
        let shouldUseSavedCompany = false;

        if (savedCompanyData) {
          try {
            const companyData = JSON.parse(savedCompanyData);
            if (companyData.id && companyData.id.trim()) {
              // Проверяем, что сохраненная компания принадлежит текущему пользователю
              // или пользователь админ компании и может видеть все компании
              if (isCompanyAdmin || companyData.id === userData.company_id?.toString()) {
                setLocalSelectedCompanyId(companyData.id);
                setLocalSelectedCompanyName(companyData.name || "");
                shouldUseSavedCompany = true;
              } else {
                localStorage.removeItem("selectedCompanyData");
              }
            }
          } catch (error) {
            logger.error("[SalesReport] Ошибка парсинга сохраненных данных компании:", error);
            localStorage.removeItem("selectedCompanyData");
          }
        }

        // Если не удалось восстановить сохраненную компанию, используем компанию пользователя по умолчанию
        if (!shouldUseSavedCompany && userData.company_id) {
          const companyId = userData.company_id.toString();
          const companyName = userData.company_name || "";
          setLocalSelectedCompanyId(companyId);
          setLocalSelectedCompanyName(companyName);
        }
      } else {
        // Перезагрузка страницы или первый вход

        // ДЛЯ ВСЕХ ПОЛЬЗОВАТЕЛЕЙ автоматически выбираем их company_id
        if (userData.company_id) {
          const companyId = userData.company_id.toString();
          const companyName = userData.company_name || "";
          setLocalSelectedCompanyId(companyId);
          setLocalSelectedCompanyName(companyName);
        }

        // Очищаем старые сохраненные данные при перезагрузке
        localStorage.removeItem("selectedCompanyData");
      }
    }

    // Завершаем начальную загрузку когда userData загружен и не идет загрузка
    if (userData !== undefined && !isLoadingUserData) {
      setIsInitialLoading(false);
    }
  }, [userData, isLoadingUserData, localSelectedCompanyId, isAdminMode]);

  // Обработчик изменения активной вкладки
  const handleMenuChange = (menu: string) => {
    navigate(`/${menu}`);
  };

  // Обработчик изменения выбранной компании (для админов компании, не суперадминов)
  const handleCompanyChange = useCallback(
    (value: string, companyData?: { name?: string }) => {
      setLocalSelectedCompanyId(value);

      // Сохраняем данные компании в localStorage
      if (value && value.trim() && companyData) {
        const companyDataToSave = {
          id: value,
          name: companyData.name || ""
        };
        localStorage.setItem("selectedCompanyData", JSON.stringify(companyDataToSave));
        setLocalSelectedCompanyName(companyData.name || "");
      } else {
        localStorage.removeItem("selectedCompanyData");
        setLocalSelectedCompanyName("");
      }

      if (error) {
        setError(null);
      }
    },
    [error]
  );

  // Обработчик успешного создания отчета
  const handleReportCreated = async () => {
    // Закрываем модальное окно сразу после успешного создания
    setIsCreateModalOpen(false);
    // Триггерим обновление списка отчетов в ReportsList
    // Toast уведомление показывается в ReportsList.tsx при обновлении
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div
      className="flex h-screen w-full overflow-hidden bg-[#f9f9f9]"
      style={styles.container}
    >
      <Sidebar
        onMenuChange={handleMenuChange}
        activeMenu="reports"
        selectedReportId={undefined}
      />
      <div className="flex-1 overflow-hidden bg-[#f9f9f9] flex flex-col" style={styles.content}>
        <div
          style={styles.reportsContainer}
          className="h-full flex flex-col min-h-0"
        >
          {/* Шапка */}
          <div
            style={styles.header}
            className="bg-white rounded-[10px] px-[16px] flex items-center justify-between mb-[10px] h-[44px]"
          >
            <div
              style={styles.headerLeft}
              className="flex items-center gap-[20px]"
            >
              <span className="font-['Montserrat'] font-semibold text-[16px] leading-[100%] text-[#415170]">
                Отчеты
              </span>
            </div>
            {/* Показываем кнопку создания только если выбрана компания, у пользователя есть права и завершена начальная загрузка */}
            {/* {!isInitialLoading &&
              selectedCompanyId &&
              selectedCompanyId.trim() &&
              userData?.company_role !== "user" && (
                <button
                  style={styles.createButton}
                  className="bg-[#0177FB] text-white py-[9px] px-[14px] rounded-[8px] text-[12px] flex items-center gap-[8px]"
                  onClick={handleCreateReport}
                >
                  <img
                    src={plusIcon}
                    alt="Создать"
                    className="w-[20px] h-[20px]"
                  />
                  Создать новый отчет
                </button>
              )} */}
          </div>

          {/* Показываем лоадер во время начальной загрузки */}
          {isInitialLoading ? (
            <div className="flex justify-center items-center mt-[40px] mb-[40px]">
              <svg
                className="animate-spin h-12 w-12 text-[#0177FB]"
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
          ) : (
            <>
              {/* Панель выбора компании - скрываем для суперадминов (у них селектор в сайдбаре) */}
              {!isAdminMode && (
                <CompanySection
                  selectedCompanyId={localSelectedCompanyId || ""}
                  onCompanyChange={handleCompanyChange}
                  showAdminPanel={shouldShowAdminPanel}
                  error={error}
                />
              )}

              {/* Отображение ошибок загрузки отчетов отдельно от админ панели */}
              {error && (
                <div className="text-[#FF4B55] text-[14px] mt-[10px] p-[10px] bg-[#FFF0F0] rounded-[6px] mb-[10px]">
                  {error}
                </div>
              )}

              {/* Список отчетов - занимает оставшееся пространство и скроллится */}
              <div className="flex-1 min-h-0 flex flex-col">
                <ReportsList
                  canCreateReport={!!selectedCompanyId}
                  onReportCreated={handleReportCreated}
                  navigationType="view"
                  companyId={selectedCompanyId}
                  companyName={selectedCompanyName}
                  refreshTrigger={refreshTrigger}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Модальное окно создания отчета */}
      <CreateReport
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleReportCreated}
        searchedUserId={null}
        companyId={selectedCompanyId}
      />

      {/* Toast уведомление показывается в ReportsList.tsx */}
      {/* <Toast
        message={toastMessage}
        visible={toastVisible}
        onClose={() => setToastVisible(false)}
      /> */}
    </div>
  );
};

export default SalesReport;
