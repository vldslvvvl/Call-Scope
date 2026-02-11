import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import plusIcon from "../../assets/icons/plus.svg";
import IntegrationCard, {
  IntegrationData,
} from "../../components/IntegrationCard";
import AddIntegrationCard from "../../components/AddIntegrationCard";
import IntegrationModal from "../../components/IntegrationModal";
import { useAuth } from "../../utils/AuthContext";
import Sidebar from "../../components/Sidebar";
import { CompanySection } from "../../components/company";
import { getFromApi } from "../../services/apiClient";
import { logger } from "../../utils/logger";

// Импорт логотипов интеграций
import bitrixLogo from "../../assets/integrations/logos/bitrix.svg";
import amoLogo from "../../assets/integrations/logos/amocrm.svg";
import beelineLogo from "../../assets/integrations/logos/beeline.svg";
import sipuniLogo from "../../assets/integrations/logos/sipuni.svg";
import mangoLogo from "../../assets/integrations/logos/mango.svg";
import zoomLogo from "../../assets/integrations/logos/zoom.svg";
import onlinepbxLogo from "../../assets/integrations/logos/onlinepbx.svg";
import telegramLogo from "../../assets/integrations/logos/telegram.svg";
import apiLogo from "../../assets/integrations/logos/api.svg";

// Интерфейс для данных об интеграции с сервера
interface ApiIntegration {
  id: string | number;
  service_name:
    | "bitrix24"
    | "amocrm"
    | "beeline"
    | "sipuni"
    | "mango"
    | "zoom"
    | "onlinepbx"
    | "telegram"
    | "custom";
  user?: {
    tg_id: string | number;
  };
  account_id?: string;
  data?: string;
  company_id?: number;
  active?: boolean;
}

// Интерфейс для ответа API с интеграциями (будет использоваться позже)
interface ApiIntegrationsResponse {
  total_count: number;
  count: number;
  items?: ApiIntegration[]; // Новый формат API
  integrations: ApiIntegration[]; // Старый формат API (для обратной совместимости)
}

// Маппинг типов интеграций с их логотипами (будет использоваться позже)
const integrationLogos: Record<string, string> = {
  bitrix24: bitrixLogo,
  amocrm: amoLogo,
  beeline: beelineLogo,
  sipuni: sipuniLogo,
  mango: mangoLogo,
  zoom: zoomLogo,
  onlinepbx: onlinepbxLogo,
  telegram: telegramLogo,
  custom: apiLogo,
};

// Встроенные стили для гарантии отображения
const styles = {
  container: {
    height: "100%",
    display: "flex",
    overflow: "hidden",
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
  input: {
    width: "215px",
    height: "38px",
    padding: "0 12px",
    border: "none",
    borderRadius: "6px",
    fontSize: "14px",
    backgroundColor: "#F6F6F6",
  },
  button: {
    backgroundColor: "#0177FB",
    color: "white",
    padding: "0 12px",
    height: "38px",
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "opacity 0.2s",
  },
  disabledButton: {
    opacity: 0.5,
    cursor: "not-allowed",
  },
  adminButton: {
    backgroundColor: "#0177FB",
    color: "white",
    padding: "9px 14px",
    borderRadius: "8px",
    fontSize: "12px",
    display: "flex",
    alignItems: "center",
    width: "154px",
    height: "35px",
    justifyContent: "center",
  },
  addButton: {
    backgroundColor: "#0177FB",
    color: "white",
    padding: "9px 14px",
    borderRadius: "8px",
    fontSize: "12px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  integrationsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, 220px)",
    gap: "10px",
    marginTop: "20px",
    justifyContent: "start",
  },
  content: {
    flex: 1,
    overflow: "auto",
    backgroundColor: "#f9f9f9",
    paddingLeft: "0",
  },
  scrollContainer: {
    flex: 1,
    overflowY: "auto" as const,
    marginBottom: "10px",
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

// Компонент кнопки пагинации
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
      className={`h-[26px] min-w-[26px] flex items-center justify-center rounded-md mx-1 ${bgColor} ${disabledClass} font-medium text-[14px]`}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

const Integrations: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Получаем данные пользователя из контекста авторизации
  const { userData, isLoadingUserData } = useAuth();

  // Базовое состояние
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => {
    // Инициализируем selectedCompanyId сразу из userData, если он доступен
    if (userData?.company_id) {
      return userData.company_id.toString();
    }
    return "";
  });
  const [integrations, setIntegrations] = useState<IntegrationData[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true); // Состояние начальной загрузки
  const [error, setError] = useState<string | null>(null);
  const [shouldShowAdminPanel, setShouldShowAdminPanel] =
    useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Состояние для пагинации
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [limit] = useState(14);

  // Ref для предотвращения повторной загрузки
  const hasLoadedIntegrationsRef = useRef(false);

  // Извлекаем активное меню из пути URL
  const getActiveMenuFromPath = () => {
    const path = location.pathname.substring(1);
    return path || "integrations";
  };

  const [, setActiveMenu] = useState<string>(getActiveMenuFromPath);

  // Обновляем activeMenu при изменении пути
  useEffect(() => {
    setActiveMenu(getActiveMenuFromPath());
  }, [location.pathname]);

  // Обработчик изменения активной вкладки
  const handleMenuChange = (menu: string) => {
    navigate(`/${menu}`);
  };

  // Функция для загрузки интеграций
  const loadIntegrations = useCallback(
    async (companyId: string, page: number = 1) => {
      try {
        setIsLoading(true);
        setError(null);

        // Определяем лимит в зависимости от выбора компании
        // Если выбрана конкретная компания - limit=14 (оставляем место для карточки добавления)
        // Если выбрано "Все компании" - limit=15 (не показываем карточку добавления)
        const currentLimit = companyId.trim() ? limit : 15;

        // Вычисляем offset на основе текущей страницы
        const offset = (page - 1) * currentLimit;

        // Формируем URL в зависимости от того, выбрана ли конкретная компания
        let url = `/integrations?limit=${currentLimit}&offset=${offset}`;
        if (companyId.trim()) {
          url += `&company_id=${companyId}`;
        }

        const response = await getFromApi<ApiIntegrationsResponse>(url);

        // Проверяем новый формат (items) и старый формат (integrations) для обратной совместимости
        const integrationsList = (response as any).items && Array.isArray((response as any).items)
          ? (response as any).items
          : response.integrations && Array.isArray(response.integrations)
          ? response.integrations
          : [];

        // Преобразуем данные API в формат, ожидаемый компонентом
        const transformedIntegrations: IntegrationData[] =
          integrationsList.map((apiIntegration: any) => ({
            id: apiIntegration.id.toString(),
            name: apiIntegration.service_name,
            logoSrc: integrationLogos[apiIntegration.service_name] || apiLogo,
            link: `ID: ${apiIntegration.id}`,
            tg_id: apiIntegration.user?.tg_id?.toString(),
            account_id: apiIntegration.account_id,
            active: apiIntegration.active,
          }));

        setIntegrations(transformedIntegrations);
        setTotalCount(response.total_count);
      } catch (err) {
        logger.error("Ошибка загрузки интеграций:", err);

        // Извлекаем понятное сообщение об ошибке
        let errorMessage = "Ошибка загрузки интеграций";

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
              errorMessage = "Нет доступа к интеграциям";
            } else if (err.message.includes("404")) {
              errorMessage = "Интеграции не найдены";
            } else if (err.message.includes("500")) {
              errorMessage = "Внутренняя ошибка сервера";
            } else {
              errorMessage = err.message;
            }
          }
        }

        setError(errorMessage);
        setIntegrations([]);
        setTotalCount(0);
      } finally {
        setIsLoading(false);
      }
    },
    [limit]
  );

  // Автоматическая загрузка интеграций при монтировании компонента
  useEffect(() => {
    // Определяем, нужно ли показывать админ панель на основе роли пользователя или is_admin
    if (userData) {
      const shouldShow = userData.company_role === "admin" || userData.is_admin === true;
      setShouldShowAdminPanel(shouldShow);
    }

    // Предотвращаем повторную загрузку
    if (hasLoadedIntegrationsRef.current) {
      setIsInitialLoading(false); // Завершаем начальную загрузку
      return;
    }

    // Загружаем интеграции только когда userData полностью загружен
    if (userData && userData.company_id && !selectedCompanyId) {
      const companyId = userData.company_id.toString();
      hasLoadedIntegrationsRef.current = true; // Помечаем, что загрузили
      setSelectedCompanyId(companyId);
      loadIntegrations(companyId).finally(() => {
        setIsInitialLoading(false); // Завершаем начальную загрузку после загрузки интеграций
      });
    } else if (userData && userData.company_id && selectedCompanyId) {
      // Если selectedCompanyId уже установлен (из инициализации), просто загружаем интеграции
      if (!hasLoadedIntegrationsRef.current) {
        hasLoadedIntegrationsRef.current = true;
        loadIntegrations(selectedCompanyId).finally(() => {
          setIsInitialLoading(false);
        });
      } else if (!isLoadingUserData) {
        setIsInitialLoading(false);
      }
    } else if (userData && !userData.company_id) {
      setError("Не удалось определить компанию пользователя");
      setIsInitialLoading(false); // Завершаем начальную загрузку даже при ошибке
    }
  }, [userData, selectedCompanyId, isLoadingUserData, loadIntegrations]); // Зависим от всего объекта userData, а не только от company_id

  // Обработчик изменения компании (пока не используется, но оставляем для совместимости)
  const handleCompanyChange = useCallback(
    async (value: string) => {
      setSelectedCompanyId(value);
      setCurrentPage(1); // Сбрасываем на первую страницу при смене компании

      if (error) {
        setError(null);
      }

      if (value.trim()) {
        await loadIntegrations(value, 1); // Загружаем интеграции для конкретной компании
      } else {
        await loadIntegrations("", 1); // Загружаем все доступные интеграции
      }
    },
    [error, loadIntegrations]
  );

  const handleAddIntegration = () => {
    setIsModalOpen(true);
  };

  // Обработчик переключения статуса интеграции
  const handleToggleIntegrationActive = (integrationId: string) => {
    setIntegrations((prevIntegrations) =>
      prevIntegrations.map((integration) =>
        integration.id === integrationId
          ? { ...integration, active: !integration.active }
          : integration
      )
    );
    // TODO: Здесь позже добавим API запрос для обновления статуса на сервере
  };

  // Показ toast уведомления
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Функции для обработки пагинации
  const handlePageChange = useCallback(
    async (page: number) => {
      setCurrentPage(page);

      // Загружаем данные для новой страницы
      await loadIntegrations(selectedCompanyId, page);
    },
    [selectedCompanyId, loadIntegrations]
  );

  const handlePreviousPage = useCallback(() => {
    if (currentPage > 1) {
      handlePageChange(currentPage - 1);
    }
  }, [currentPage, handlePageChange]);

  const handleNextPage = useCallback(() => {
    const currentLimit = selectedCompanyId.trim() ? limit : 15;
    const totalPages = Math.ceil(totalCount / currentLimit);
    if (currentPage < totalPages) {
      handlePageChange(currentPage + 1);
    }
  }, [currentPage, totalCount, limit, selectedCompanyId, handlePageChange]);

  return (
    <div
      className="flex h-screen w-full overflow-hidden bg-[#f9f9f9]"
      style={styles.container}
    >
      <Sidebar
        onMenuChange={handleMenuChange}
        activeMenu="integrations"
        selectedReportId={undefined}
      />
      <div className="flex-1 overflow-auto bg-[#f9f9f9]" style={styles.content}>
        <div
          style={styles.container}
          className="h-full flex flex-col pt-[10px] px-[10px]"
        >
          {/* Шапка */}
          <div
            style={styles.header}
            className="bg-white rounded-[10px] px-[16px] flex items-center justify-between mb-[10px] h-[46px]"
          >
            <div
              style={styles.headerLeft}
              className="flex items-center gap-[20px]"
            >
              <span className="font-['Montserrat'] font-medium text-[12px] leading-[100%] text-[#415170]">
                Интеграции
              </span>
            </div>
            {/* Показываем кнопку добавления только если выбрана конкретная компания, у пользователя есть права и завершена начальная загрузка */}
            {!isInitialLoading &&
              selectedCompanyId.trim() &&
              userData?.company_role !== "user" && (
                <button
                  style={styles.addButton}
                  className="bg-[#0177FB] text-white py-[9px] px-[14px] rounded-[8px] text-[12px] flex items-center gap-[8px]"
                  onClick={handleAddIntegration}
                >
                  <img
                    src={plusIcon}
                    alt="Добавить"
                    className="w-[20px] h-[20px]"
                  />
                  Добавить интеграцию
                </button>
              )}
          </div>

          {/* Показываем лоадер во время начальной загрузки */}
          {isInitialLoading ? (
            <div
              style={styles.loadingSpinner}
              className="flex justify-center items-center mt-[40px] mb-[40px]"
            >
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
              {/* Панель выбора компании */}
              <CompanySection
                selectedCompanyId={selectedCompanyId}
                onCompanyChange={handleCompanyChange}
                showAdminPanel={shouldShowAdminPanel}
                error={null}
              />

              {/* Отображение ошибок загрузки интеграций отдельно от админ панели */}
              {error && (
                <div
                  style={styles.errorMessage}
                  className="text-[#FF4B55] text-[14px] mt-[10px] p-[10px] bg-[#FFF0F0] rounded-[6px] mb-[10px]"
                >
                  {error}
                </div>
              )}

              {/* Список интеграций */}
              <div
                style={styles.scrollContainer}
                className="flex-1 overflow-y-auto mb-[10px]"
              >
                <div
                  style={styles.integrationsGrid}
                  className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-[10px]"
                >
                  {isLoading ? (
                    <div
                      style={styles.loadingSpinner}
                      className="col-span-full flex justify-center items-center mt-[20px]"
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
                  ) : (
                    <>
                      {integrations.map((integration) => (
                        <IntegrationCard
                          key={integration.id}
                          integration={integration}
                          onToggleActive={handleToggleIntegrationActive}
                          onActionClick={(action) => {
                            if (action === "delete") {
                              showToast("Интеграция удалена");
                            }
                          }}
                          onShowToast={showToast}
                          userRole={userData?.company_role}
                        />
                      ))}
                      {/* Показываем карточку добавления только если выбрана конкретная компания и у пользователя есть права */}
                      {selectedCompanyId.trim() &&
                        userData?.company_role !== "user" && (
                          <AddIntegrationCard onClick={handleAddIntegration} />
                        )}
                    </>
                  )}
                </div>

                {/* Пагинация */}
                {!isLoading &&
                  totalCount > (selectedCompanyId.trim() ? limit : 15) && (
                    <div className="flex items-center justify-between my-[20px] mx-[10px]">
                      <div className="flex items-center">
                        <PaginationButton
                          disabled={currentPage <= 1}
                          onClick={handlePreviousPage}
                        >
                          &lt;
                        </PaginationButton>

                        {(() => {
                          const currentLimit = selectedCompanyId.trim()
                            ? limit
                            : 15;
                          const totalPages = Math.ceil(
                            totalCount / currentLimit
                          );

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
                                typeof page === "number" &&
                                handlePageChange(page)
                              }
                            >
                              {page}
                            </PaginationButton>
                          ));
                        })()}

                        <PaginationButton
                          disabled={
                            currentPage >=
                            Math.ceil(
                              totalCount /
                                (selectedCompanyId.trim() ? limit : 15)
                            )
                          }
                          onClick={handleNextPage}
                        >
                          &gt;
                        </PaginationButton>
                      </div>
                    </div>
                  )}
              </div>
            </>
          )}

          {/* Модальное окно */}
          {isModalOpen && (
            <IntegrationModal
              isOpen={isModalOpen}
              onClose={() => setIsModalOpen(false)}
              selectedCompanyId={selectedCompanyId}
              onSuccess={() => loadIntegrations(selectedCompanyId)}
              existingIntegrations={integrations.map(i => ({ service_name: i.name }))}
            />
          )}
        </div>
      </div>

      {/* Toast уведомления */}
      {toastMessage && (
        <div className="fixed bottom-[20px] left-[50%] translate-x-[-50%] bg-[#FFFFFF] text-[#415170] px-[24px] py-[12px] rounded-[8px] shadow-lg z-50 transition-all duration-300 transform translate-x-0 opacity-100">
          <p className="text-[12px] font-medium">{toastMessage}</p>
        </div>
      )}
    </div>
  );
};

export default Integrations;
