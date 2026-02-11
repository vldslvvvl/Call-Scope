import React, { useState, useEffect, useCallback } from "react";
import { useCompany } from "../CompanyContext";
import { useCompanyHeader } from "../CompanyHeaderContext";
import plusIcon from "../../../assets/icons/plus.svg";
import IntegrationCard, {
  IntegrationData,
} from "../../../components/IntegrationCard";
import AddIntegrationCard from "../../../components/AddIntegrationCard";
import IntegrationModal from "../../../components/IntegrationModal";
import { getFromApi } from "../../../services/apiClient";
import { useAuth } from "../../../utils/AuthContext";
import { logger } from "../../../utils/logger";

// Импорт логотипов интеграций
import bitrixLogo from "../../../assets/integrations/logos/bitrix.svg";
import amoLogo from "../../../assets/integrations/logos/amocrm.svg";
import beelineLogo from "../../../assets/integrations/logos/beeline.svg";
import sipuniLogo from "../../../assets/integrations/logos/sipuni.svg";
import mangoLogo from "../../../assets/integrations/logos/mango.svg";
import zoomLogo from "../../../assets/integrations/logos/zoom.svg";
import onlinepbxLogo from "../../../assets/integrations/logos/onlinepbx.svg";
import telegramLogo from "../../../assets/integrations/logos/telegram.svg";
import apiLogo from "../../../assets/integrations/logos/api.svg";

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

// Интерфейс для ответа API с интеграциями
interface ApiIntegrationsResponse {
  total_count: number;
  count: number;
  items?: ApiIntegration[]; // Новый формат API
  integrations: ApiIntegration[]; // Старый формат API (для обратной совместимости)
}

// Маппинг типов интеграций с их логотипами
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

/**
 * Секция "Интеграции"
 */
const CompanyIntegrations: React.FC = () => {
  const { company, isLoading: isCompanyLoading } = useCompany();
  const { userData } = useAuth();
  const { setHeaderButtons } = useCompanyHeader();
  const [integrations, setIntegrations] = useState<IntegrationData[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Состояние для пагинации
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [limit] = useState(14);

  // Функция для загрузки интеграций
  const loadIntegrations = useCallback(
    async (companyId: number, page: number = 1) => {
      try {
        setIsLoading(true);
        setError(null);

        const offset = (page - 1) * limit;
        const url = `/integrations?company_id=${companyId}&limit=${limit}&offset=${offset}`;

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
        let errorMessage = "Ошибка загрузки интеграций";

        if (err instanceof Error) {
          const originalMessage = (err as any).originalMessage;
          if (originalMessage) {
            errorMessage = originalMessage;
          } else if (err.message.includes("401")) {
            errorMessage = "Необходима авторизация";
          } else if (err.message.includes("403")) {
            errorMessage = "Нет доступа к интеграциям";
          } else if (err.message.includes("404")) {
            errorMessage = "Интеграции не найдены";
          } else {
            errorMessage = err.message;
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

  const handleAddIntegration = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  // Загрузка интеграций при монтировании компонента
  useEffect(() => {
    if (company) {
      loadIntegrations(company.id, currentPage);
    }
  }, [company, currentPage, loadIntegrations]);

  // Установка кнопки в шапку при монтировании и очистка при размонтировании
  useEffect(() => {
    if (userData?.company_role !== "user") {
      setHeaderButtons(
        <button
          onClick={handleAddIntegration}
          className="flex items-center gap-[8px] px-[14px] h-[36px] bg-[#0177FB] hover:bg-[#0159C7] text-white rounded-[8px] font-['Montserrat'] font-medium text-[12px] transition-colors"
        >
          <img src={plusIcon} alt="Добавить" className="w-[20px] h-[20px]" />
          Добавить интеграцию
        </button>
      );
    } else {
      setHeaderButtons(null);
    }

    // Очистка кнопок при размонтировании компонента
    return () => {
      setHeaderButtons(null);
    };
  }, [userData?.company_role, setHeaderButtons, handleAddIntegration]);

  // Обработчик переключения статуса интеграции
  const handleToggleIntegrationActive = (integrationId: string) => {
    setIntegrations((prevIntegrations) =>
      prevIntegrations.map((integration) =>
        integration.id === integrationId
          ? { ...integration, active: !integration.active }
          : integration
      )
    );
  };

  // Показ toast уведомления
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Функции для обработки пагинации
  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handlePreviousPage = useCallback(() => {
    if (currentPage > 1) {
      handlePageChange(currentPage - 1);
    }
  }, [currentPage, handlePageChange]);

  const handleNextPage = useCallback(() => {
    const totalPages = Math.ceil(totalCount / limit);
    if (currentPage < totalPages) {
      handlePageChange(currentPage + 1);
    }
  }, [currentPage, totalCount, limit, handlePageChange]);

  if (isCompanyLoading) {
    return (
      <div className="bg-white rounded-[10px] p-[10px]">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-16 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="bg-white rounded-[10px] p-[10px]">
        <p className="text-[#7685A1] text-[14px]">
          Информация об интеграциях недоступна
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-[10px] p-[10px] mb-[10px]">
        <div className="w-full h-[1px] bg-[#EBEDF1] mb-[16px]"></div>

        {error && (
          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-[8px] p-[12px] mb-[16px]">
            <p className="text-[#DC2626] text-[14px]">{error}</p>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-[40px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0177FB]"></div>
          </div>
        ) : (
          <>
            <div className="grid gap-[10px]" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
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
              {userData?.company_role !== "user" && userData?.is_admin === true && (
                <AddIntegrationCard onClick={handleAddIntegration} />
              )}
            </div>

            {/* Пагинация */}
            {totalCount > limit && (
              <div className="flex items-center justify-between my-[20px]">
                <div className="flex items-center">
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
                        return Array.from({ length: totalPages }, (_, i) => i + 1);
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
              </div>
            )}
          </>
        )}
      </div>

      {/* Модальное окно */}
      {isModalOpen && company && (
        <IntegrationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          selectedCompanyId={company.id.toString()}
          onSuccess={() => loadIntegrations(company.id, currentPage)}
          existingIntegrations={integrations.map(i => ({ service_name: i.name }))}
        />
      )}

      {/* Toast уведомления */}
      {toastMessage && (
        <div className="fixed bottom-[20px] left-[50%] translate-x-[-50%] bg-[#FFFFFF] text-[#415170] px-[24px] py-[12px] rounded-[8px] shadow-lg z-50 transition-all duration-300">
          <p className="text-[12px] font-medium">{toastMessage}</p>
        </div>
      )}
    </>
  );
};

export default CompanyIntegrations;
