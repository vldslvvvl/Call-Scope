import React, { useState, useEffect } from "react";
import { getFromApi, putToApi } from "../services/apiClient";
import { logger } from "../utils/logger";

// Импорт иконок
import closeIcon from "../assets/icons/close.svg";

// Импорт логотипов интеграций
import bitrixLogo from "../assets/integrations/logos/bitrix.svg";
import amoLogo from "../assets/integrations/logos/amocrm.svg";
import beelineLogo from "../assets/integrations/logos/beeline.svg";
import sipuniLogo from "../assets/integrations/logos/sipuni.svg";
import mangoLogo from "../assets/integrations/logos/mango.svg";
import zoomLogo from "../assets/integrations/logos/zoom.svg";
import onlinepbxLogo from "../assets/integrations/logos/onlinepbx.svg";
import telegramLogo from "../assets/integrations/logos/telegram.svg";
import apiLogo from "../assets/integrations/logos/api.svg";

// Типы для интеграций
interface Integration {
  id: number;
  service_name: string;
  account_id: string;
  company_id: number;
  active: boolean;
  name?: string;
  logoSrc?: string;
}

interface IntegrationsResponse {
  total_count: number;
  count: number;
  items?: Integration[]; // Новый формат API
  integrations: Integration[]; // Старый формат API (для обратной совместимости)
}

// Типы для отчета
interface Report {
  id: number;
  created: string;
  name: string;
  description: string;
  priority: number;
  integration_id: number;
  mode_id: number;
  settings: string;
  filters: string;
  crm_data: string;
  final_model: string;
  context: string | null;
  active: boolean;
  mode?: {
    id: number;
    name: string;
  };
}

interface ReportChangeIntegrationProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  reportId: string | number;
}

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
    padding: "10px",
  },
  closeButton: {
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 0,
  },
  integrationItem: {
    backgroundColor: "#F6F6F6",
    borderRadius: "8px",
    padding: "12px",
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
    gap: "10px",
    minHeight: "80px",
    width: "100px",
    flexDirection: "column" as const,
    justifyContent: "center",
    textAlign: "center" as const,
  },
  integrationLogo: {
    height: "32px",
    maxWidth: "80px",
    objectFit: "contain" as const,
  },
  saveButton: {
    width: "100%",
    padding: "12px 16px",
    borderRadius: "8px",
    backgroundColor: "#0177FB",
    color: "#FFFFFF",
    fontWeight: 600,
    fontSize: "14px",
    border: "none",
    cursor: "pointer",
    marginTop: "20px",
  },
  disabledButton: {
    opacity: 0.5,
    cursor: "not-allowed",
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

// Компонент модального окна изменения интеграции
const ReportChangeIntegration: React.FC<ReportChangeIntegrationProps> = ({
  isOpen,
  onClose,
  onSuccess,
  reportId,
}) => {
  // Состояния
  const [report, setReport] = useState<Report | null>(null);
  const [currentIntegration, setCurrentIntegration] = useState<Integration | null>(null);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [selectedIntegration, setSelectedIntegration] =
    useState<Integration | null>(null);
  const [manualIntegrationId, setManualIntegrationId] = useState<string>("");
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [isLoadingCurrentIntegration, setIsLoadingCurrentIntegration] = useState(false);
  const [isLoadingIntegrations, setIsLoadingIntegrations] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Функция для получения логотипа интеграции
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
        return apiLogo;
    }
  };

  // Функция для получения имени интеграции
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

  // Загрузка информации об отчете
  const loadReport = async () => {
    setIsLoadingReport(true);
    setError(null);

    try {
      const data = await getFromApi<Report>(`/reports/${reportId}`);
      setReport(data);
    } catch (err) {
      logger.error("Ошибка загрузки отчета:", err);
      setError("Не удалось загрузить информацию об отчете");
    } finally {
      setIsLoadingReport(false);
    }
  };

  // Загрузка текущей интеграции отчета
  const loadCurrentIntegration = async (integrationId: number) => {
    setIsLoadingCurrentIntegration(true);
    setError(null);

    try {
      const data = await getFromApi<Integration>(`/integrations/${integrationId}`);
      setCurrentIntegration(data);
      
      // Теперь загружаем список всех интеграций компании
      if (data.company_id) {
        loadIntegrations(data.company_id);
      } else {
        setError("Не удалось определить компанию интеграции");
      }
    } catch (err) {
      logger.error("Ошибка загрузки интеграции:", err);
      setError("Не удалось загрузить информацию о текущей интеграции");
    } finally {
      setIsLoadingCurrentIntegration(false);
    }
  };

  // Загрузка списка интеграций
  const loadIntegrations = async (companyId: number) => {
    setIsLoadingIntegrations(true);
    setError(null);

    try {
      const data = await getFromApi<IntegrationsResponse>(
        `/integrations?company_id=${companyId}&limit=100&offset=0`
      );

      // Проверяем новый формат (items) и старый формат (integrations) для обратной совместимости
      const integrationsList = data.items && Array.isArray(data.items)
        ? data.items
        : data.integrations && Array.isArray(data.integrations)
        ? data.integrations
        : [];

      if (integrationsList.length === 0) {
        setError("Некорректный формат данных интеграций");
        setIntegrations([]);
        return;
      }

      // Преобразуем данные в нужный формат
      const mappedIntegrations: Integration[] = integrationsList
        .filter((item) => item && item.id && item.service_name)
        .map((item) => ({
          ...item,
          name: getIntegrationName(item.service_name),
          logoSrc: getIntegrationLogo(item.service_name),
        }));

      setIntegrations(mappedIntegrations);
    } catch (err) {
      logger.error("Ошибка загрузки интеграций:", err);
      setError("Не удалось загрузить список интеграций");
      setIntegrations([]);
    } finally {
      setIsLoadingIntegrations(false);
    }
  };

  // Обработчик выбора интеграции
  const handleIntegrationSelect = (integration: Integration) => {
    // Если кликнули на уже выбранную интеграцию - снимаем выбор
    if (selectedIntegration?.id === integration.id) {
      setSelectedIntegration(null);
    } else {
      setSelectedIntegration(integration);
      setManualIntegrationId(""); // Очищаем инпут при выборе из списка
    }
    setError(null);
  };

  // Обработчик изменения инпута с ID
  const handleManualIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Разрешаем только цифры
    if (value === "" || /^\d+$/.test(value)) {
      setManualIntegrationId(value);
      setSelectedIntegration(null); // Сбрасываем выбор из списка
      setError(null);
    }
  };

  // Обработчик сохранения изменений
  const handleSave = async () => {
    // Определяем, откуда берем ID: из выбранной интеграции или из инпута
    let integrationIdToUse: number | null = null;

    if (selectedIntegration) {
      integrationIdToUse = selectedIntegration.id;
    } else if (manualIntegrationId.trim()) {
      integrationIdToUse = parseInt(manualIntegrationId, 10);
    } else {
      setError("Необходимо выбрать интеграцию из списка или ввести ID интеграции");
      return;
    }

    if (!report || !currentIntegration) {
      setError("Информация об отчете не загружена");
      return;
    }

    // Проверяем, что выбрана другая интеграция
    if (integrationIdToUse === currentIntegration.id) {
      setError("Выбрана та же интеграция. Выберите другую интеграцию для изменения.");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      // Отправляем PUT запрос со ВСЕМИ параметрами отчета
      // Изменяем только integration_id, остальные поля оставляем без изменений
      const reportData = {
        name: report.name,
        description: report.description,
        priority: report.priority,
        integration_id: integrationIdToUse, // ← ИЗМЕНЯЕМОЕ ПОЛЕ
        mode_id: report.mode_id,
        settings: report.settings,
        filters: report.filters,
        crm_data: report.crm_data,
        final_model: report.final_model,
        context: report.context,
        active: report.active,
      };

      await putToApi(`/reports/${reportId}`, reportData);

      // Вызываем callback успешного изменения
      onSuccess();
    } catch (err) {
      logger.error("Ошибка изменения интеграции:", err);

      let errorMessage = "Не удалось изменить интеграцию";
      if (err instanceof Error) {
        if (err.message.includes("401")) {
          errorMessage = "Необходима авторизация";
        } else if (err.message.includes("403")) {
          errorMessage = "Нет доступа к изменению отчета";
        } else if (err.message.includes("404")) {
          errorMessage = "Отчет или интеграция не найдены";
        } else if (err.message.includes("500")) {
          errorMessage = "Внутренняя ошибка сервера";
        } else {
          errorMessage = err.message;
        }
      }

      setError(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  // Загрузка данных при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      loadReport();
    } else {
      // Сброс состояния при закрытии
      setReport(null);
      setCurrentIntegration(null);
      setIntegrations([]);
      setSelectedIntegration(null);
      setManualIntegrationId("");
      setError(null);
    }
  }, [isOpen, reportId]);

  // Загрузка текущей интеграции после загрузки отчета
  useEffect(() => {
    if (report && report.integration_id) {
      loadCurrentIntegration(report.integration_id);
    }
  }, [report]);

  // Если модальное окно закрыто, не рендерим компонент
  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h2 className="font-['Montserrat'] font-semibold text-[14px] leading-[100%] text-[#415170]">
            Изменение интеграции отчета {report?.name || "без названия"}
          </h2>
          <button style={styles.closeButton} onClick={onClose}>
            <img src={closeIcon} alt="Закрыть" className="w-[20px] h-[20px]" />
          </button>
        </div>

        <div style={styles.content}>
          {/* Информация об отчете */}
          {isLoadingReport || isLoadingCurrentIntegration ? (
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
          ) : report ? (
            <>
              {/* Список интеграций */}
              <div className="bg-white rounded-[8px] p-[16px]">
                <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] mb-[10px]">
                  Выберите новую интеграцию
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
                ) : integrations.length === 0 ? (
                  <div className="text-center text-[#BCBCBC] py-[20px]">
                    Доступные интеграции не найдены
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-[10px] max-h-[300px] overflow-y-auto p-[5px]">
                    {integrations.map((integration) => {
                      const isCurrentIntegration = currentIntegration?.id === integration.id;
                      const isDisabled = isCurrentIntegration || manualIntegrationId.trim() !== "";
                      
                      return (
                        <div
                          key={integration.id}
                          style={{
                            ...styles.integrationItem,
                            border:
                              selectedIntegration?.id === integration.id
                                ? "2px solid #0177FB"
                                : isCurrentIntegration
                                ? "2px solid #BCBCBC"
                                : "1px solid #E8E8E8",
                            opacity: isDisabled ? 0.5 : integration.active ? 1 : 0.7,
                            cursor: isDisabled ? "not-allowed" : "pointer",
                          }}
                          onClick={() =>
                            !isDisabled && handleIntegrationSelect(integration)
                          }
                        >
                          <img
                            src={integration.logoSrc}
                            alt={integration.name}
                            style={styles.integrationLogo}
                          />
                          <span className="text-[10px] text-[#7685A1] mt-[8px]">
                            ID: {integration.id}

                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Поле для ручного ввода ID интеграции */}
              <div className="bg-white rounded-[8px] p-[16px] mt-[10px]">
                <h3 className="font-['Montserrat'] font-semibold text-[14px] text-[#415170] mb-[10px]">
                  Либо введите ID интеграции
                </h3>
                <input
                  type="text"
                  value={manualIntegrationId}
                  onChange={handleManualIdChange}
                  placeholder="Введите ID интеграции"
                  disabled={selectedIntegration !== null}
                  className="w-full px-[12px] py-[10px] border border-[#EBEDF1] rounded-[8px] text-[14px] focus:outline-none focus:border-[#0177FB] disabled:bg-[#F6F6F6] disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: selectedIntegration !== null ? "#F6F6F6" : "#FFFFFF",
                    opacity: selectedIntegration !== null ? 0.5 : 1,
                  }}
                />
               
              </div>

              {/* Ошибка */}
              {error && <div style={styles.errorMessage}>{error}</div>}

              {/* Кнопка сохранения */}
              <button
                style={{
                  ...styles.saveButton,
                  ...(isSaving || (!selectedIntegration && !manualIntegrationId.trim())
                    ? styles.disabledButton
                    : {}),
                }}
                disabled={isSaving || (!selectedIntegration && !manualIntegrationId.trim())}
                onClick={handleSave}
              >
                {isSaving ? (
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
                    Сохранение...
                  </div>
                ) : (
                  "Изменить интеграцию"
                )}
              </button>
            </>
          ) : (
            error && <div style={styles.errorMessage}>{error}</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportChangeIntegration;

