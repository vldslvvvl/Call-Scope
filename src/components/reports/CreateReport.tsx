import React, { useState, useEffect, useRef } from "react";
import { getAuthHeader } from "../../services/demo/authService";
import { useAuth } from "../../utils/AuthContext";
import { logger } from "../../utils/logger";
import { createReport } from "../../services/demo/reportsService";
import { getDemoData, initDemoData } from "../../services/demo/storageUtils";
import { mockReportTemplates } from "../../services/demo/mockData";

// Импорт иконок и изображений
import plusPrimeIcon from "../../assets/icons/plus-prime.svg";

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

// Типы для отчетов и интеграций
interface Integration {
  id: number;
  service_name: string;
  account_id: string;
  user: {
    tg_id: number;
  };
  data: string;
  company_id: number;
  active: boolean;
  // Дополнительные поля для отображения
  name?: string;
  logoSrc?: string;
}

interface IntegrationsResponse {
  total_count: number;
  count: number;
  items?: Integration[]; // Новый формат API
  integrations: Integration[]; // Старый формат API (для обратной совместимости)
}

interface ReportTemplate {
  id: number;
  name: string;
  date?: string; // Делаем опциональным, так как API может не возвращать дату
}

interface CreateReportProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void | Promise<void>;
  searchedUserId?: string | null;
  companyId?: string | null; // ID выбранной компании от родительского компонента
}

// Иконки для пагинации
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
      className={`h-[26px] min-w-[26px] flex items-center justify-center rounded-md mx-[3px] ${bgColor} ${disabledClass} font-medium text-[14px] text-[#415170]`}
      disabled={disabled}
    >
      {children === ">" ? arrowIcon : children === "<" ? arrowIconLeft : children}
    </button>
  );
};

// Стили для модального окна
const styles = {
  overlay: {
    position: "fixed" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modal: {
    width: "620px",
    maxHeight: "600px",
    backgroundColor: "#F6F6F6",
    borderRadius: "16px",
    boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.15)",
    display: "flex",
    flexDirection: "column" as const,
    overflow: "hidden",
  },
  header: {
    backgroundColor: "#F3F7FF",
    padding: "10px 10px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  content: {
    maxHeight: "80vh",
    overflowY: "scroll" as const,
  },
  closeButton: {
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 0,
  },
  sectionTitle: {
    marginBottom: "10px",
    fontWeight: 600,
    fontSize: "14px",
    color: "#415170",
  },
  input: {
    height: "38px",
    width: "100%",
    padding: "10px 10px",
    borderRadius: "8px",
    border: "none",
    backgroundColor: "#F6F6F6",
    fontSize: "14px",
    marginTop: "10px",
  },
  textarea: {
    width: "100%",
    padding: "12px 16px",
    borderRadius: "8px",
    border: "none",
    backgroundColor: "#FFFFFF",
    fontSize: "14px",
    marginBottom: "20px",
    minHeight: "100px",
    resize: "vertical" as const,
  },
  createButton: {
    width: "100%",
    padding: "12px 16px",
    borderRadius: "8px",
    backgroundColor: "#0177FB",
    color: "#FFFFFF",
    fontWeight: 600,
    fontSize: "14px",
    border: "none",
    cursor: "pointer",
  },
  disabledButton: {
    opacity: 0.5,
    cursor: "not-allowed",
  },
  templateItem: {
    padding: "16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    cursor: "pointer",
    borderBottom: "1px solid #FFFFFF",
    backgroundColor: "#F6F6F6",
  },
  optionButton: {
    borderRadius: "8px",
    padding: "16px",
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
    width: "100%",
    border: "none",
    height: "70px",
  },
  integrationItem: {
    backgroundColor: "#F6F6F6",
    borderRadius: "8px",
    padding: "16px",
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
    gap: "10px",
    height: "90px",
  },
  integrationLogo: {
    objectFit: "contain" as const,
    width: "80px",
    maxWidth: "80px",
    height: "40px",
    maxHeight: "40px",
  },
  errorMessage: {
    color: "#FF4B55",
    fontSize: "14px",
    margin: "10px",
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

// Компонент модального окна создания отчета
const CreateReport: React.FC<CreateReportProps> = ({
  isOpen,
  onClose,
  onSuccess,
  searchedUserId: _searchedUserId,
  companyId,
}) => {
  // Состояния
  const [step, setStep] = useState<number>(1);
  const [reportType, setReportType] = useState<"new" | "template" | null>(null);
  const [selectedTemplate, setSelectedTemplate] =
    useState<ReportTemplate | null>(null);
  const [reportName, setReportName] = useState<string>("");
  const [reportDescription, setReportDescription] = useState<string>("");
  const [selectedIntegration, setSelectedIntegration] =
    useState<Integration | null>(null);

  // Состояния для интеграций
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [isLoadingIntegrations, setIsLoadingIntegrations] =
    useState<boolean>(false);
  const [integrationError, setIntegrationError] = useState<string | null>(null);

  // Состояния для пагинации интеграций
  const [integrationsPagination, setIntegrationsPagination] = useState({
    offset: 0,
    limit: 10,
    total_count: 0,
    hasMore: false,
  });

  // Состояния для шаблонов
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState<boolean>(false);
  const [templateError, setTemplateError] = useState<string | null>(null);
  
  // Состояния для пагинации шаблонов
  const [templatesCurrentPage, setTemplatesCurrentPage] = useState(1);
  const [templatesTotalCount, setTemplatesTotalCount] = useState(0);
  const [templatesLimit] = useState(10);

  // Убираем состояния для компаний, так как теперь получаем company_id от родителя
  // const [companies, setCompanies] = useState<Company[]>([]);
  // const [companiesLoading, setCompaniesLoading] = useState<boolean>(false);
  // const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");

  // Состояние для запроса создания отчета
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Реф для отслеживания активных запросов
  const activeRequestRef = useRef<AbortController | null>(null);

  useAuth(); // контекст авторизации (userData в демо не используется для запроса интеграций)

  // Обработчики изменения полей формы
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setReportName(e.target.value);
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setReportDescription(e.target.value);
  };

  // Обработчик выбора типа отчета
  const handleReportTypeSelect = (type: "new" | "template") => {
    setReportType(type);
    setStep(2);

    // Интеграции будут загружены автоматически при выборе компании через useEffect
  };

  // Обработчик выбора шаблона
  const handleTemplateSelect = (template: ReportTemplate) => {
    setSelectedTemplate(template);
    setReportType("template");
    setStep(2);
    // Интеграции будут загружены автоматически при выборе компании через useEffect
  };

  // Обработчик выбора интеграции
  const handleIntegrationSelect = (integration: Integration) => {
    setSelectedIntegration(integration);
  };

  // Обработчик загрузки дополнительных интеграций
  const handleLoadMoreIntegrations = () => {
    if (integrationsPagination.hasMore && !isLoadingIntegrations) {
      fetchIntegrations(true);
    }
  };

  // Убираем обработчики компаний, так как теперь получаем company_id от родителя
  // const handleCompanyChange = (value: string) => { ... }
  // const handleCompanyInputChange = (e: React.ChangeEvent<HTMLInputElement>) => { ... }

  // Функция загрузки интеграций
  const fetchIntegrations = async (loadMore: boolean = false) => {
    // Отменяем предыдущий запрос, если он активен
    if (activeRequestRef.current) {
      activeRequestRef.current.abort();
    }

    // Если нет company_id от родителя, показываем уведомление
    if (!companyId) {
      setIntegrationError("Для выбора интеграций выберите компанию");
      setIntegrations([]);
      return;
    }

    // В демо-режиме используем моковые интеграции всех типов

    // Устанавливаем новый контроллер отмены
    activeRequestRef.current = new AbortController();

    setIsLoadingIntegrations(true);
    setIntegrationError(null);

    try {
      // Получаем заголовок авторизации
      const authHeader = getAuthHeader();
      if (!authHeader) {
        throw new Error("Пользователь не авторизован");
      }

      // Определяем offset для запроса
      const currentOffset = loadMore
        ? integrationsPagination.offset + integrationsPagination.limit
        : 0;

      // Получаем интеграции через демо-сервис
      initDemoData();
      const integrations = getDemoData<any[]>('demo_integrations') || [];
      const paginatedIntegrations = integrations.slice(currentOffset, currentOffset + integrationsPagination.limit);
      
      // Получаем данные
      const data: IntegrationsResponse = {
        total_count: integrations.length,
        count: paginatedIntegrations.length,
        items: paginatedIntegrations,
        integrations: paginatedIntegrations,
      };

      // Проверяем новый формат (items) и старый формат (integrations) для обратной совместимости
      const integrationsList = data.items && Array.isArray(data.items)
        ? data.items
        : data.integrations && Array.isArray(data.integrations)
        ? data.integrations
        : [];

      if (integrationsList.length === 0) {
        if (!loadMore) {
          setIntegrationError(
            "Интеграции не найдены. Сначала создайте интеграцию."
          );
          setIntegrations([]);
        }
        return;
      }

      // Преобразуем данные в нужный формат
      const mappedIntegrations: Integration[] = integrationsList
        .filter((item) => item && item.id && item.service_name)
        .map((item) => {
          const logoSrc = getIntegrationLogo(item.service_name);
          const name = getIntegrationName(item.service_name);

          return {
            ...item,
            name,
            logoSrc,
          };
        });

      // Обновляем состояние интеграций
      if (loadMore) {
        setIntegrations((prev) => [...prev, ...mappedIntegrations]);
      } else {
        setIntegrations(mappedIntegrations);
      }

      // Обновляем состояние пагинации
      setIntegrationsPagination((prev) => ({
        ...prev,
        offset: currentOffset,
        total_count: data.total_count,
        hasMore: currentOffset + data.count < data.total_count,
      }));

      setIntegrationError(null);
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        return;
      }

      logger.error("Ошибка при получении интеграций:", err);

      // Определяем понятное сообщение для пользователя
      let errorMessage = "Произошла ошибка при получении интеграций";

      if (err instanceof Error) {
        // Проверяем наличие известных сообщений об ошибках
        if (err.message.includes("Ошибка авторизации")) {
          errorMessage = err.message;
        } else if (err.message.includes("ошибка на сервере")) {
          errorMessage = err.message;
        } else if (
          err.message.includes("Failed to fetch") ||
          err.message.includes("NetworkError")
        ) {
          errorMessage =
            "Ошибка соединения с сервером. Проверьте подключение к интернету";
        } else {
          errorMessage = err.message;
        }
      }

      setIntegrationError(errorMessage);
      if (!loadMore) {
        setIntegrations([]);
      }
    } finally {
      if (activeRequestRef.current?.signal.aborted === false) {
        setIsLoadingIntegrations(false);
        activeRequestRef.current = null;
      }
    }
  };

  // Функция загрузки шаблонов (в демо-режиме — моковые шаблоны из mockData)
  const fetchTemplates = async (page: number = 1) => {
    setIsLoadingTemplates(true);
    setTemplateError(null);

    try {
      const authHeader = getAuthHeader();
      if (!authHeader) {
        throw new Error("Пользователь не авторизован");
      }

      // В демо-режиме используем моковые шаблоны
      const allTemplates = mockReportTemplates.map((t) => ({
        id: t.id,
        name: t.name,
      }));
      const totalCount = allTemplates.length;
      const offset = (page - 1) * templatesLimit;
      const paginated = allTemplates.slice(offset, offset + templatesLimit);

      setTemplates(paginated);
      setTemplatesTotalCount(totalCount);
      setTemplatesCurrentPage(page);
      setTemplateError(null);
    } catch (err) {
      logger.error("Ошибка при получении шаблонов:", err);

      // Определяем понятное сообщение для пользователя
      let errorMessage = "Произошла ошибка при получении шаблонов";

      if (err instanceof Error) {
        if (err.message.includes("Ошибка авторизации")) {
          errorMessage = err.message;
        } else if (err.message.includes("ошибка на сервере")) {
          errorMessage = err.message;
        } else if (
          err.message.includes("Failed to fetch") ||
          err.message.includes("NetworkError")
        ) {
          errorMessage =
            "Ошибка соединения с сервером. Проверьте подключение к интернету";
        } else {
          errorMessage = err.message;
        }
      }

      setTemplateError(errorMessage);
      setTemplates([]);
      setTemplatesTotalCount(0);
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  // Получение данных для отправки на сервер (без telegram_id)
  const getReportDataForServer = () => {
    const baseData = {
      name: reportName.trim(),
      description: reportDescription.trim(),
    };

    if (reportType === "template" && selectedTemplate) {
      // При выборе шаблона отправляем mode_template_id и integration_id
      return {
        ...baseData,
        mode_template_id: selectedTemplate.id,
        integration_id: selectedIntegration
          ? Number(selectedIntegration.id)
          : 0,
      };
    } else {
      // При создании нового отчета отправляем integration_id
      return {
        ...baseData,
        integration_id: selectedIntegration
          ? Number(selectedIntegration.id)
          : 0,
      };
    }
  };

  // Функция создания отчета
  const handleCreateReport = async () => {
    // Валидация данных перед отправкой
    if (!reportName.trim()) {
      setCreateError("Необходимо указать название отчета");
      return;
    }

    // Если создаем обычный отчет, нужна интеграция
    if (reportType === "new" && !selectedIntegration) {
      setCreateError("Необходимо выбрать интеграцию");
      return;
    }

    // Если создаем отчет по шаблону, нужен выбранный шаблон и интеграция
    if (reportType === "template" && !selectedTemplate) {
      setCreateError("Необходимо выбрать шаблон");
      return;
    }

    if (reportType === "template" && !selectedIntegration) {
      setCreateError("Необходимо выбрать интеграцию");
      return;
    }

    // Начинаем процесс создания
    setIsCreating(true);
    setCreateError(null);

    try {
      // Получаем заголовок авторизации
      const authHeader = getAuthHeader();
      if (!authHeader) {
        throw new Error("Пользователь не авторизован");
      }

      // Формируем данные для запроса (без telegram_id)
      const reportData = getReportDataForServer();

      // Создаем отчет через демо-сервис
      await createReport(reportData);

      // Вызываем callback успешного создания (он сам закроет модальное окно и обновит список)
      if (onSuccess) {
        await onSuccess();
      } else {
        // Если onSuccess не передан, закрываем модальное окно вручную
        onClose();
      }
    } catch (err) {
      logger.error("Ошибка при создании отчета:", err);

      // Определяем понятное сообщение для пользователя
      let errorMessage = "Произошла ошибка при создании отчета";

      if (err instanceof Error) {
        // Проверяем наличие известных сообщений об ошибках
        if (err.message.includes("Ошибка авторизации")) {
          errorMessage = err.message;
        } else if (err.message.includes("ошибка на сервере")) {
          errorMessage = err.message;
        } else if (
          err.message.includes("Failed to fetch") ||
          err.message.includes("NetworkError")
        ) {
          errorMessage =
            "Ошибка соединения с сервером. Проверьте подключение к интернету";
        } else {
          errorMessage = err.message;
        }
      }

      // При ошибке показываем ошибку и НЕ закрываем модальное окно
      setCreateError(errorMessage);
      // Модальное окно остается открытым, чтобы пользователь мог исправить ошибку
    } finally {
      setIsCreating(false);
    }
  };

  // Функции для пагинации шаблонов
  const handleTemplatesPageChange = (page: number) => {
    fetchTemplates(page);
  };

  const handleTemplatesPreviousPage = () => {
    if (templatesCurrentPage > 1) {
      handleTemplatesPageChange(templatesCurrentPage - 1);
    }
  };

  const handleTemplatesNextPage = () => {
    const totalPages = Math.ceil(templatesTotalCount / templatesLimit);
    if (templatesCurrentPage < totalPages) {
      handleTemplatesPageChange(templatesCurrentPage + 1);
    }
  };

  // Эффект для сброса состояния при закрытии модального окна
  useEffect(() => {
    if (!isOpen) {
      // Сбрасываем все состояния на значения по умолчанию
      setStep(1);
      setReportType(null);
      setSelectedTemplate(null);
      setReportName("");
      setReportDescription("");
      setSelectedIntegration(null);
      setCreateError(null);
      setTemplateError(null);
      setTemplates([]);
      setTemplatesCurrentPage(1);
      setTemplatesTotalCount(0);
      setIntegrations([]);
      setIntegrationsPagination({
        offset: 0,
        limit: 10,
        total_count: 0,
        hasMore: false,
      });
      // Убираем сброс состояний компаний
      // setSelectedCompanyId("");
      // setCompanies([]);
    } else {
      // При открытии модального окна загружаем только шаблоны
      fetchTemplates(1);
      // Убираем загрузку компаний
      // loadCompanies();
    }
  }, [isOpen]);

  // Убираем useEffect для автовыбора компании
  // useEffect(() => {
  //   if (companies.length === 1 && !selectedCompanyId) {
  //     setSelectedCompanyId(companies[0].id.toString());
  //   }
  // }, [companies, selectedCompanyId]);

  // Автоматически загружаем интеграции при изменении companyId или reportType
  useEffect(() => {
    if (companyId && (reportType === "new" || reportType === "template")) {
      fetchIntegrations();
    }
  }, [companyId, reportType]);

  // Вспомогательная функция для получения имени интеграции
  const getIntegrationName = (serviceName: string): string => {
    switch (serviceName) {
      case "bitrix24":
        return "Bitrix24";
      case "amocrm":
        return "amoCRM";
      case "beeline":
        return "Beeline";
      case "sipuni":
        return "SIPUNI";
      case "mango":
        return "Mango";
      case "zoom":
        return "Zoom";
      case "onlinepbx":
        return "OnlinePBX";
      case "telegram":
        return "Telegram";
      case "custom":
        return "Custom API";
      default:
        return serviceName;
    }
  };

  // Вспомогательная функция для получения логотипа интеграции
  const getIntegrationLogo = (serviceName: string): string => {
    switch (serviceName) {
      case "bitrix24":
        return bitrixLogo;
      case "amocrm":
        return amoLogo;
      case "beeline":
        return beelineLogo;
      case "sipuni":
        return sipuniLogo;
      case "mango":
        return mangoLogo;
      case "zoom":
        return zoomLogo;
      case "onlinepbx":
        return onlinepbxLogo;
      case "telegram":
        return telegramLogo;
      case "custom":
        return apiLogo;
      default:
        return "";
    }
  };

  // Заголовок модального окна в зависимости от выбранного шаблона
  const getModalTitle = () => {
    if (step === 2 && reportType === "template" && selectedTemplate) {
      return `Создание отчета по шаблону "${selectedTemplate.name}"`;
    }
    return "Создание отчета";
  };

  const closeIcon = () => {
    return (
      <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M15.9561 16.1963L5.34952 5.58969M15.9561 5.58887L5.34952 16.1955" stroke="#7685A1" stroke-width="2" stroke-linecap="round"/>
      </svg>
    );
  };

  // Обязательные поля: название отчёта и выбор интеграции (остальные необязательны)
  const isFormValid =
    reportName.trim().length > 0 && selectedIntegration !== null;

  // Если модальное окно закрыто, не рендерим компонент
  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h2 className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170]">
            {getModalTitle()}
          </h2>
          <button style={styles.closeButton} onClick={onClose}>
            {closeIcon()}
          </button>
        </div>

        <div style={styles.content}>
          {/* Шаг 1: Выбор типа отчета */}
          {step === 1 && (
            <>
              <div className="bg-white rounded-[8px] m-[10px] hover:bg-[#EFF6FF]">
                <button
                  className="flex items-center gap-[21px] w-full"
                  style={styles.optionButton}
                  onClick={() => handleReportTypeSelect("new")}
                >
                  <img
                    src={plusPrimeIcon}
                    alt="Создать"
                    className="w-[24px] h-[24px]"
                  />
                  <span className="font-['Montserrat'] font-medium text-[14px] text-[#0177FB]">
                  Создать с нуля
                  </span>
                </button>
              </div>

              <div className="bg-white rounded-[8px] py-[10px] pl-[10px] pr-[5px]">
                <div className="flex items-center mb-[10px] ml-[10px] mr-[10px] gap-[8px]">
                  <p className="font-['Montserrat'] font-medium text-[14px] text-[#7685A1] leadint-[100%]">
                    Шаблоны
                  </p>
                  <div className="w-full h-[1px] bg-[#EBEDF1]"></div>
                </div>

                {isLoadingTemplates ? (
                  <div style={styles.loadingSpinner}>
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
                ) : templateError ? (
                  <div style={styles.errorMessage}>{templateError}</div>
                ) : templates.length > 0 ? (
                  <>
                    <style>
                      {`
                        .templates-scrollbar::-webkit-scrollbar {
                          width: 5px;
                          border-radius: 9999px;
                        }
                        .templates-scrollbar::-webkit-scrollbar-track {
                          background: #F6F6F6;
                          border-radius: 9999px;
                          width: 5px;
                        }
                        .templates-scrollbar::-webkit-scrollbar-thumb {
                          background-color: #0177FB;
                          border-radius: 9999px;
                          width: 5px;
                        }
                      `}
                    </style>
                    <div 
                      className="max-h-[300px] overflow-y-auto templates-scrollbar rounded-[8px]"
                      style={{
                        scrollbarWidth: "thin",
                        scrollbarColor: "#0177FB #EFF6FF",
                      }}
                    >
                      <div className="">
                        <div className = "rounded-[8px] mr-[15px] overflow-hidden">
                        {templates.map((template) => (
                          <div
                            key={template.id}
                            style={{
                              ...styles.templateItem,
                              border:
                                selectedTemplate?.id === template.id
                                  ? "1px solid #0177FB"
                                  : "1px solid #FFFFFF",
                            }}
                            onClick={() => handleTemplateSelect(template)}
                          >
                            <div className="flex items-center gap-[10px] ">
                              <span className="text-[#7685A1]">{template.id}</span>
                              <span className="font-medium text-[14px] text-[#464646]">
                                {template.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-[10px]">
                              <svg
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  d="M9 18L15 12L9 6"
                                  stroke={
                                    selectedTemplate?.id === template.id
                                      ? "#0177FB"
                                      : "#BCBCBC"
                                  }
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </div>
                          </div>
                        ))}
                        </div>
                      </div>
                    </div>
                    
                    {/* Пагинация шаблонов */}
                    {templatesTotalCount > templatesLimit && (
                      <div className="flex items-center justify-start my-[10px]">
                        <PaginationButton
                          disabled={templatesCurrentPage <= 1}
                          onClick={handleTemplatesPreviousPage}
                        >
                          &lt;
                        </PaginationButton>

                        {(() => {
                          const totalPages = Math.ceil(templatesTotalCount / templatesLimit);

                          const generatePageNumbers = () => {
                            if (totalPages <= 7) {
                              return Array.from(
                                { length: totalPages },
                                (_, i) => i + 1
                              );
                            }

                            const pages: (number | string)[] = [];

                            if (templatesCurrentPage <= 4) {
                              pages.push(1, 2, 3, 4, 5, "...", totalPages);
                            } else if (templatesCurrentPage >= totalPages - 3) {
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
                                templatesCurrentPage - 1,
                                templatesCurrentPage,
                                templatesCurrentPage + 1,
                                "...",
                                totalPages
                              );
                            }

                            return pages;
                          };

                          return generatePageNumbers().map((page, index) => (
                            <PaginationButton
                              key={index}
                              active={page === templatesCurrentPage}
                              disabled={page === "..."}
                              onClick={() =>
                                typeof page === "number" && handleTemplatesPageChange(page)
                              }
                            >
                              {page}
                            </PaginationButton>
                          ));
                        })()}

                        <PaginationButton
                          disabled={templatesCurrentPage >= Math.ceil(templatesTotalCount / templatesLimit)}
                          onClick={handleTemplatesNextPage}
                        >
                          &gt;
                        </PaginationButton>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center text-[#BCBCBC] py-[20px]">
                    Шаблоны не найдены
                  </div>
                )}
              </div>
            </>
          )}

          {/* Шаг 2: Заполнение данных отчета */}
          {step === 2 && (
            <div className="flex flex-col h-full">
              <div className="flex-1 overflow-y-auto">
                {/* Поле для названия */}
                <div className="m-[10px] bg-white rounded-[8px] p-[10px]">
                  <p className="font-['Montserrat'] font-semibold text-[14px] text-[#67758F] ml-[6px]">
                    Название отчета
                  </p>
                  <input
                    type="text"
                    style={styles.input}
                    placeholder="Придумайте название отчета"
                    value={reportName}
                    onChange={handleNameChange}
                  />
                </div>

                {/* Поле для описания */}
                <div className="m-[10px] bg-white rounded-[8px] p-[10px]">
                  <p className="font-['Montserrat'] font-semibold text-[14px] text-[#67758F] ml-[6px]">
                    Описание/заметка
                  </p>
                  <input
                    style={styles.input}
                    placeholder="Придумайте название отчета"
                    value={reportDescription}
                    onChange={handleDescriptionChange}
                  />
                </div>

                {/* Убираем блок выбора компании, так как теперь получаем company_id от родителя */}
                {/* <div className="m-[10px] bg-white rounded-[8px] p-[10px]">...</div> */}

                {/* Выбор интеграции (для обычного отчета и шаблонов) */}
                {(reportType === "new" || reportType === "template") && (
                  <div className="m-[10px] bg-white rounded-[8px] p-[10px]">
                    <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] ml-[10px] mb-[10px]">
                      Выбор интеграции
                    </h3>

                    {isLoadingIntegrations ? (
                      <div style={styles.loadingSpinner}>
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
                    ) : integrationError ? (
                      <div style={styles.errorMessage}>{integrationError}</div>
                    ) : !companyId ? (
                      <div className="text-center text-[#BCBCBC] py-[20px]">
                        Для выбора интеграций выберите компанию
                      </div>
                    ) : integrations.length === 0 && !isLoadingIntegrations ? (
                      <div className="text-center text-[#BCBCBC] py-[20px]">
                        Интеграции не найдены
                      </div>
                    ) : (
                      <div>
                        <div className="max-h-[200px] overflow-y-auto pr-[4px] templates-scrollbar">
                          <div className="flex flex-wrap gap-[10px]">
                            {integrations.map((integration) => (
                              <div
                                key={integration.id}
                                style={{
                                  ...styles.integrationItem,
                                  border:
                                    selectedIntegration?.id === integration.id
                                      ? "1px solid #0177FB"
                                      : "1px solid #F6F6F6",
                                  flexDirection: "column",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  textAlign: "center",
                                  width: "135px",
                                  minWidth: "135px",
                                  maxWidth: "135px",
                                }}
                                onClick={() => handleIntegrationSelect(integration)}
                              >
                                <img
                                  src={integration.logoSrc}
                                  alt={integration.name}
                                  style={styles.integrationLogo}
                                />
                                <span className="text-[10px] text-[#7685A1] mt-[2px]">
                                  ID: {integration.id}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Кнопка загрузки дополнительных интеграций */}
                        {integrationsPagination.hasMore && (
                          <div className="mt-[15px] text-center">
                            <button
                              onClick={handleLoadMoreIntegrations}
                              disabled={isLoadingIntegrations}
                              className="px-[20px] py-[8px] bg-[#0177FB] text-white text-[12px] rounded-[6px] hover:bg-[#0056CC] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isLoadingIntegrations
                                ? "Загрузка..."
                                : "Загрузить еще"}
                            </button>
                            <div className="text-[10px] text-[#7685A1] mt-[5px]">
                              Показано {integrations.length} из{" "}
                              {integrationsPagination.total_count}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Ошибка создания отчета */}
                {createError && (
                  <div style={styles.errorMessage} className="mb-[15px] mx-[10px]">
                    {createError}
                  </div>
                )}
              </div>

              {/* Кнопка создания - заблокирована, пока не заполнены обязательные поля */}
              <div className="p-[10px] bg-[#F6F6F6] border-t border-[#EBEDF1] sticky bottom-0">
                <button
                  style={{
                    ...styles.createButton,
                    ...(isCreating || !isFormValid ? styles.disabledButton : {}),
                  }}
                  disabled={isCreating || !isFormValid}
                  onClick={handleCreateReport}
                >
                  {isCreating ? (
                    <div className="flex items-center justify-center">
                      <svg
                        className="animate-spin h-5 w-5 text-white mr-2"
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
                      Создание...
                    </div>
                  ) : (
                    "Создать отчет"
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateReport;